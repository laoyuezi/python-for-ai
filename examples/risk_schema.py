"""
L2 类型层的核心资产：LLM 输出结构与校验逻辑。

这个文件被 02 示例脚本和 pytest 测试同时引用，
目的是让你看到一件事：
    「模型返回的结构定义」和「业务逻辑」应该分离，
    就像 Java 里 DTO 和 Service 分离一样。
"""

from __future__ import annotations

import json
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError, field_validator


# ============================================================
# 1. 定义「期望模型返回什么」—— 这就是 AI 开发里最核心的一件事
# ============================================================
class TransactionRisk(BaseModel):
    """信用卡交易风险判断结果。

    用 Pydantic 定义的好处：
      1. 模型返回的 JSON 可以直接 validate 成对象，不用手写 if 判断
      2. model_json_schema() 能直接生成 Function Calling 的参数定义
      3. 校验失败时能拿到精确的错误信息，喂回给模型让它重试
    """

    transaction_id: str = Field(description="交易流水号，以 T 开头")
    risk_level: Literal["low", "medium", "high"] = Field(description="风险等级")
    score: float = Field(ge=0, le=1, description="风险分，0 到 1")
    reasons: list[str] = Field(default_factory=list, description="判断依据，逐条列出")
    need_manual_review: bool = Field(default=False, description="是否需要人工复核")

    @field_validator("transaction_id")
    @classmethod
    def _check_id_prefix(cls, v: str) -> str:
        if not v.startswith("T"):
            raise ValueError("交易流水号必须以 T 开头")
        return v

    @field_validator("reasons")
    @classmethod
    def _dedupe_reasons(cls, v: list[str]) -> list[str]:
        # 去掉空白项并保序去重，避免模型返回重复理由
        seen: set[str] = set()
        out: list[str] = []
        for r in v:
            r = r.strip()
            if r and r not in seen:
                seen.add(r)
                out.append(r)
        return out


# ============================================================
# 2. 把「模型返回的原始文本」变成「可信对象」
# ============================================================
class LLMOutputError(Exception):
    """模型输出无法解析或校验失败时抛出。"""

    def __init__(self, message: str, raw: str) -> None:
        super().__init__(message)
        self.raw = raw


def parse_llm_output(raw: str) -> TransactionRisk:
    """解析模型返回的 JSON 文本。

    真实项目里这个函数就是「信任边界」：
    过了这道门的数据，后面的业务代码可以放心用。
    """
    # 模型经常把 JSON 包在 ```json ``` 里，先剥掉
    text = raw.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()

    try:
        data: Any = json.loads(text)
    except json.JSONDecodeError as e:
        raise LLMOutputError(f"不是合法 JSON: {e}", raw) from e

    try:
        return TransactionRisk.model_validate(data)
    except ValidationError as e:
        raise LLMOutputError(f"结构校验失败: {e.error_count()} 处错误", raw) from e


def build_retry_prompt(err: LLMOutputError) -> str:
    """把校验错误转成给模型的重试提示 —— 这是 Agent 自我修复的关键一步。"""
    detail = ""
    if isinstance(err.__cause__, ValidationError):
        # errors() 返回结构化错误，挑出字段和原因拼成自然语言
        lines = [
            f"- 字段 {'.'.join(str(x) for x in item['loc'])}: {item['msg']}"
            for item in err.__cause__.errors()
        ]
        detail = "\n".join(lines)
    return (
        "你上一次的输出不符合要求的 JSON 结构，请修正后重新输出，"
        "只输出 JSON，不要任何解释文字。\n"
        f"错误明细：\n{detail or err}"
    )


def tool_schema() -> dict[str, Any]:
    """生成 Function Calling 用的工具参数定义。

    注意：这份 schema 是 Pydantic 自动生成的，
    不是手写的。这就是为什么要学好 L2 类型层。
    """
    return {
        "type": "function",
        "function": {
            "name": "judge_transaction_risk",
            "description": "根据交易信息判断信用卡交易风险等级",
            "parameters": TransactionRisk.model_json_schema(),
        },
    }
