"""
示例 06 · L4 框架适配层（下）：FastAPI 服务骨架

为什么是你该选的服务端框架：
    1. 原生 Pydantic 集成 —— 你刚学的类型层直接变成请求校验
    2. 原生 async —— 完美匹配流式输出
    3. 自动生成 Swagger（/docs），不用手写接口文档
    4. 心理负担最小：一个文件就是一个服务

Java 对照：
    FastAPI ≈ Spring Boot（但要轻 90%）
    Depends ≈ @Autowired
    BaseModel ≈ DTO + Bean Validation
    StreamingResponse ≈ SseEmitter

运行：
    uvicorn examples.06_fastapi_service:app --reload --port 8000

    ⚠️ 文件名以数字开头不能直接 import，用下面这个方式跑：
    cd D:\\Doubao\\dobaoChat\\python-for-ai
    uvicorn --app-dir examples 06_fastapi_service:app --reload --port 8000

然后打开：
    接口文档  http://127.0.0.1:8000/docs
    健康检查  http://127.0.0.1:8000/health
    流式测试  curl -N -X POST http://127.0.0.1:8000/chat/stream ^
              -H "Content-Type: application/json" ^
              -d "{\"question\":\"什么是信用卡分期\"}"
"""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI(
    title="AI 服务最小骨架",
    description="一个能跑、能测、能扩展的最小 AI 后端",
    version="0.1.0",
)


# ============================================================
# 1. 请求 / 响应模型（等价于 DTO + 参数校验）
# ============================================================
class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500, description="用户问题")
    scene: Literal["credit_card", "pension", "general"] = Field(
        default="general", description="业务场景，影响检索范围"
    )
    top_k: int = Field(default=3, ge=1, le=10, description="检索条数")


class ChatResponse(BaseModel):
    answer: str
    scene: str
    tokens: int


class SourceDoc(BaseModel):
    doc_id: str
    title: str
    score: float


# ============================================================
# 2. 依赖注入（等价于 Spring 的 @Autowired）
#    真实项目里这里会注入：数据库连接、向量库客户端、配置
# ============================================================
async def get_current_user(x_token: Annotated[str | None, Header()] = None) -> str:
    """校验 token。真实项目接 JWT。"""
    if x_token != "demo-token":
        raise HTTPException(status_code=401, detail="token 无效，请用 demo-token")
    return "user_001"


async def get_retriever() -> "FakeRetriever":
    """模拟检索器。换成真实向量库时只改这里。"""
    return FakeRetriever()


class FakeRetriever:
    """模拟 RAG 检索，返回假的知识库片段。"""

    _DATA = {
        "credit_card": [
            ("KB001", "信用卡分期手续费计算规则", 0.92),
            ("KB002", "账单分期与消费分期的区别", 0.88),
            ("KB003", "分期提前结清的违约金条款", 0.81),
        ],
        "pension": [
            ("KB101", "养老金账户开立流程", 0.90),
            ("KB102", "养老金领取条件说明", 0.85),
        ],
        "general": [("KB999", "通用业务说明", 0.70)],
    }

    async def search(self, question: str, scene: str, top_k: int) -> list[SourceDoc]:
        await asyncio.sleep(0.02)  # 模拟向量检索延迟
        docs = self._DATA.get(scene, self._DATA["general"])[:top_k]
        return [SourceDoc(doc_id=d, title=t, score=s) for d, t, s in docs]


# ============================================================
# 3. 模拟 LLM（换成真实 SDK 时，只替换这一个函数）
# ============================================================
async def fake_llm_stream(question: str, docs: list[SourceDoc]) -> AsyncIterator[str]:
    context = "、".join(d.title for d in docs) or "无相关资料"
    text = (
        f"根据《{context}》，关于「{question}」的说明如下："
        "分期手续费按期数分档收取，具体费率以账单展示为准。"
        "如需提前结清，需按剩余本金的约定比例支付违约金。"
    )
    for ch in text:
        await asyncio.sleep(0.015)
        yield ch


# ============================================================
# 4. 路由
# ============================================================
@app.get("/health")
async def health() -> dict[str, str]:
    """健康检查，K8s 探针也用它。"""
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse, summary="非流式问答")
async def chat(
    req: ChatRequest,
    user: Annotated[str, Depends(get_current_user)],
    retriever: Annotated[FakeRetriever, Depends(get_retriever)],
) -> ChatResponse:
    """一次性返回完整答案。适合后台任务、批量处理。"""
    docs = await retriever.search(req.question, req.scene, req.top_k)
    chunks = [ch async for ch in fake_llm_stream(req.question, docs)]
    answer = "".join(chunks)
    return ChatResponse(answer=answer, scene=req.scene, tokens=len(chunks))


@app.post("/chat/stream", summary="流式问答（SSE）")
async def chat_stream(
    req: ChatRequest,
    user: Annotated[str, Depends(get_current_user)],
    retriever: Annotated[FakeRetriever, Depends(get_retriever)],
) -> StreamingResponse:
    """SSE 流式返回。前端用 EventSource 或 fetch + ReadableStream 接收。

    SSE 协议格式：
        data: <内容>\n\n
    最后必须发一个结束标记，前端才知道流结束了。
    """

    async def event_generator() -> AsyncIterator[str]:
        try:
            # 先推一条「开始」事件，前端可以立刻显示 loading 结束
            yield f"event: start\ndata: {json.dumps({'scene': req.scene}, ensure_ascii=False)}\n\n"

            docs = await retriever.search(req.question, req.scene, req.top_k)
            yield (
                "event: sources\n"
                f"data: {json.dumps([d.model_dump() for d in docs], ensure_ascii=False)}\n\n"
            )

            async for ch in fake_llm_stream(req.question, docs):
                # 用 json.dumps 包一层，防止内容里有换行破坏 SSE 格式
                yield f"data: {json.dumps(ch, ensure_ascii=False)}\n\n"

            yield "event: done\ndata: [DONE]\n\n"

        except Exception as e:  # 流式响应里抛异常，客户端拿不到 500，只能走事件
            yield f"event: error\ndata: {json.dumps({'msg': str(e)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # 关键：告诉 nginx 不要缓冲
        },
    )


@app.post("/chat/sync-blocking-demo", summary="反面教材：阻塞会拖死并发")
async def blocking_demo(req: ChatRequest) -> dict[str, str]:
    """这个接口故意写错，用来体会「async 里阻塞」的后果。

    同时发 3 个请求，总耗时会是 3 秒而不是 1 秒。
    把 time.sleep 换成 await asyncio.sleep 后才是 1 秒。
    """
    import time

    time.sleep(1)  # ❌ 阻塞事件循环
    return {"warning": "这行 time.sleep 阻塞了所有并发请求"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
