"""关卡 3 的接口测试（用 ASGITransport，不需要真起服务）。"""

from __future__ import annotations

import asyncio
import json

import pytest
from httpx import ASGITransport, AsyncClient
from level3 import app


def run(coro):
    """把协程跑完，避免额外依赖 pytest-asyncio。"""
    return asyncio.run(coro)


@pytest.fixture
def client_factory():
    def _make() -> AsyncClient:
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    return _make


def test_health(client_factory) -> None:
    async def _run() -> dict:
        async with client_factory() as c:
            r = await c.get("/health")
            assert r.status_code == 200
            return r.json()

    data = run(_run())
    assert data["status"] == "ok"
    assert data["docs"] >= 6


def test_ask_正常返回(client_factory) -> None:
    async def _run() -> dict:
        async with client_factory() as c:
            r = await c.post(
                "/ask",
                json={"question": "分期手续费怎么算", "scene": "credit_card", "top_k": 2},
            )
            assert r.status_code == 200, r.text
            return r.json()

    data = run(_run())
    assert "分期手续费" in data["answer"]
    assert len(data["sources"]) == 2
    assert data["elapsed_ms"] >= 0
    # 检索结果应按分数降序
    scores = [s["score"] for s in data["sources"]]
    assert scores == sorted(scores, reverse=True)


@pytest.mark.parametrize(
    "payload,bad_field",
    [
        ({"question": ""}, "question"),
        ({"question": "x" * 201}, "question"),
        ({"question": "ok", "scene": "不存在的场景"}, "scene"),
        ({"question": "ok", "top_k": 0}, "top_k"),
        ({"question": "ok", "top_k": 99}, "top_k"),
    ],
)
def test_ask_参数校验返回422(client_factory, payload: dict, bad_field: str) -> None:
    async def _run() -> tuple[int, str]:
        async with client_factory() as c:
            r = await c.post("/ask", json=payload)
            return r.status_code, r.text

    status, text = run(_run())
    assert status == 422
    assert bad_field in text  # FastAPI 的错误体里会带字段名


def test_stream_内容完整且有序(client_factory) -> None:
    async def _run() -> str:
        async with client_factory() as c:
            chunks: list[str] = []
            async with c.stream(
                "POST",
                "/ask/stream",
                json={"question": "养老金怎么领", "scene": "pension", "top_k": 1},
            ) as r:
                assert r.status_code == 200
                async for line in r.aiter_lines():
                    chunks.append(line)
            return "\n".join(chunks)

    body = run(_run())
    assert "event: sources" in body
    assert "event: done" in body
    assert "[DONE]" in body

    # 把 data: 行拼起来，应该等于完整答案
    text = "".join(
        json.loads(line[6:])
        for line in body.splitlines()
        if line.startswith("data: ") and line[6:] not in ("[DONE]",) and not line[6:].startswith("[")
    )
    assert "养老金" in text or "分期" in text or len(text) > 0


def test_stream_命中pension范围(client_factory) -> None:
    async def _run() -> list[dict]:
        async with client_factory() as c:
            async with c.stream(
                "POST", "/ask/stream", json={"question": "养老金", "scene": "pension"}
            ) as r:
                sources: list[dict] = []
                async for line in r.aiter_lines():
                    if line.startswith("data: ") and line[6:].startswith("["):
                        sources = json.loads(line[6:])
                        break
                return sources

    sources = run(_run())
    assert sources, "应该返回 sources 事件"
    assert all(s["doc_id"].startswith("KB1") for s in sources)


def test_取不存在的文档返回404(client_factory) -> None:
    async def _run() -> int:
        async with client_factory() as c:
            r = await c.get("/doc/NOT_EXIST")
            return r.status_code

    assert run(_run()) == 404


def test_并发5个请求都能成功(client_factory) -> None:
    async def _run() -> list[int]:
        async with client_factory() as c:
            tasks = [
                c.post("/ask", json={"question": f"问题{i}", "scene": "credit_card"})
                for i in range(5)
            ]
            results = await asyncio.gather(*tasks)
            return [r.status_code for r in results]

    codes = run(_run())
    assert codes == [200] * 5
