"""
关卡 3 · 参考答案：制度问答服务

启动：
    uvicorn --app-dir exercises/solutions level3:app --reload --port 8000

测试：
    curl -N -X POST http://127.0.0.1:8000/ask/stream -H "Content-Type: application/json" -d "{\"question\":\"分期手续费\",\"scene\":\"credit_card\"}"
"""

from __future__ import annotations

import asyncio
import json
import logging
import time
from collections.abc import AsyncIterator
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("kb_service")

app = FastAPI(title="制度问答服务", version="1.0.0")

# 全局并发闸门：最多 2 个模型调用同时进行，防止把上游打爆
LLM_SEMAPHORE = asyncio.Semaphore(2)


# ============================================================
# 1. 数据模型
# ============================================================
Scene = Literal["credit_card", "pension", "general"]


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=200, description="用户问题")
    scene: Scene = Field(default="general", description="业务场景")
    top_k: int = Field(default=3, ge=1, le=5, description="检索条数")


class SourceDoc(BaseModel):
    doc_id: str
    title: str
    score: float


class AskResponse(BaseModel):
    answer: str
    sources: list[SourceDoc]
    elapsed_ms: int


# ============================================================
# 2. 检索器
# ============================================================
class Retriever:
    _KB: list[dict[str, object]] = [
        {"doc_id": "KB001", "title": "信用卡分期手续费计算规则", "scene": "credit_card", "score": 0.95},
        {"doc_id": "KB002", "title": "账单分期与消费分期的区别", "scene": "credit_card", "score": 0.91},
        {"doc_id": "KB003", "title": "分期提前结清的违约金条款", "scene": "credit_card", "score": 0.86},
        {"doc_id": "KB004", "title": "信用卡积分兑换规则", "scene": "credit_card", "score": 0.72},
        {"doc_id": "KB101", "title": "个人养老金账户开立流程", "scene": "pension", "score": 0.93},
        {"doc_id": "KB102", "title": "养老金领取条件与税费说明", "scene": "pension", "score": 0.88},
        {"doc_id": "KB999", "title": "通用业务办理说明", "scene": "general", "score": 0.70},
    ]

    async def search(self, question: str, scene: Scene, top_k: int) -> list[SourceDoc]:
        # 模拟向量检索的 IO 延迟
        await asyncio.sleep(0.03)

        # 真实场景：这里换成 embedding + 向量库查询
        candidates = [d for d in self._KB if scene == "general" or d["scene"] == scene]
        candidates.sort(key=lambda d: float(d["score"]), reverse=True)  # type: ignore[arg-type]

        return [
            SourceDoc(
                doc_id=str(d["doc_id"]),
                title=str(d["title"]),
                score=float(d["score"]),  # type: ignore[arg-type]
            )
            for d in candidates[:top_k]
        ]

    @property
    def doc_count(self) -> int:
        return len(self._KB)


retriever = Retriever()


# ============================================================
# 3. 模拟 LLM
# ============================================================
def _compose_answer(question: str, sources: list[SourceDoc]) -> str:
    if not sources:
        return f"抱歉，知识库中暂未找到与「{question}」相关的制度说明，建议转人工客服。"
    titles = "、".join(s.title for s in sources)
    return (
        f"根据《{titles}》，关于「{question}」："
        "分期手续费按期数分档收取，3 期费率 0.75%/期、6 期 0.7%/期、12 期 0.66%/期，"
        "具体以账单展示为准。提前结清需按剩余本金支付违约金。"
    )


async def llm_stream(answer: str) -> AsyncIterator[str]:
    """模拟流式生成。真实场景换成 openai 或 dashscope 的 stream 接口。"""
    async with LLM_SEMAPHORE:
        for ch in answer:
            await asyncio.sleep(0.01)
            yield ch


# ============================================================
# 4. 路由
# ============================================================
@app.get("/health")
async def health() -> dict[str, object]:
    return {"status": "ok", "docs": retriever.doc_count}


@app.post("/ask", response_model=AskResponse)
async def ask(req: AskRequest) -> AskResponse:
    t0 = time.perf_counter()
    sources = await retriever.search(req.question, req.scene, req.top_k)
    answer = _compose_answer(req.question, sources)
    # 非流式也要走一次「生成」流程，模拟耗时
    async for _ in llm_stream(""):
        pass
    elapsed = int((time.perf_counter() - t0) * 1000)

    logger.info(
        json.dumps(
            {
                "event": "ask",
                "scene": req.scene,
                "elapsed_ms": elapsed,
                "hit_docs": len(sources),
            },
            ensure_ascii=False,
        )
    )
    return AskResponse(answer=answer, sources=sources, elapsed_ms=elapsed)


@app.post("/ask/stream")
async def ask_stream(req: AskRequest) -> StreamingResponse:
    async def event_gen() -> AsyncIterator[str]:
        t0 = time.perf_counter()
        try:
            sources = await retriever.search(req.question, req.scene, req.top_k)
            yield (
                "event: sources\n"
                f"data: {json.dumps([s.model_dump() for s in sources], ensure_ascii=False)}\n\n"
            )

            answer = _compose_answer(req.question, sources)
            async for ch in llm_stream(answer):
                yield f"data: {json.dumps(ch, ensure_ascii=False)}\n\n"

            yield "event: done\ndata: [DONE]\n\n"

            logger.info(
                json.dumps(
                    {
                        "event": "ask_stream",
                        "scene": req.scene,
                        "elapsed_ms": int((time.perf_counter() - t0) * 1000),
                        "hit_docs": len(sources),
                    },
                    ensure_ascii=False,
                )
            )
        except Exception as e:  # 流式里必须自己兜，否则客户端拿不到错误
            logger.exception("stream failed")
            yield f"event: error\ndata: {json.dumps({'msg': str(e)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/doc/{doc_id}", response_model=SourceDoc)
async def get_doc(doc_id: str) -> SourceDoc:
    for d in Retriever._KB:
        if d["doc_id"] == doc_id:
            return SourceDoc(
                doc_id=str(d["doc_id"]), title=str(d["title"]), score=float(d["score"])  # type: ignore[arg-type]
            )
    raise HTTPException(status_code=404, detail=f"文档 {doc_id} 不存在")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
