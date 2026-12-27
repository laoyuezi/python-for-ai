"""
关卡 2 · 参考答案：结构化输出 + 修复提示

这一关是整个学习包里最能直接用在生产环境的模式。
"""

from __future__ import annotations

import json
import re
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator


# ============================================================
# 1. 异常：携带原始文本，方便日志和重试
# ============================================================
class TicketParseError(Exception):
    def __init__(self, message: str, raw: str) -> None:
        super().__init__(message)
        self.raw = raw


# ============================================================
# 2. 模型
# ============================================================
class Ticket(BaseModel):
    ticket_id: str = Field(min_length=12, max_length=20, description="工单号，W 开头")
    category: Literal["账单争议", "额度调整", "挂失补卡", "其他"] = Field(description="工单类别")
    priority: Literal["low", "medium", "high"] = Field(description="优先级")
    amount: Decimal | None = Field(default=None, ge=0, description="涉及金额，可为空")
    need_human: bool = Field(default=False, description="是否需要人工介入")
    tags: list[str] = Field(default_factory=list, description="标签")

    @field_validator("ticket_id")
    @classmethod
    def _check_prefix(cls, v: str) -> str:
        if not v.startswith("W"):
            raise ValueError("工单号必须以 W 开头")
        return v

    @field_validator("tags")
    @classmethod
    def _clean_tags(cls, v: list[str]) -> list[str]:
        seen: set[str] = set()
        out: list[str] = []
        for tag in v:
            tag = tag.strip()
            if tag and tag not in seen:
                seen.add(tag)
                out.append(tag)
        return out

    @model_validator(mode="after")
    def _high_needs_human(self) -> "Ticket":
        if self.priority == "high" and not self.need_human:
            raise ValueError("high 优先级必须转人工，need_human 应为 true")
        return self


# ============================================================
# 3. 解析：三道防线
# ============================================================
_FENCE_START = re.compile(r"^```[a-zA-Z]*\s*\n")
_JSON_OBJECT = re.compile(r"\{.*\}", re.DOTALL)


def _strip_fence(text: str) -> str:
    """防线 1：剥掉 markdown 代码块。"""
    t = text.strip()
    t = _FENCE_START.sub("", t)
    if t.endswith("```"):
        t = t[: -3]
    return t.strip()


def _extract_json(text: str) -> str:
    """防线 2：从夹杂解释文字的输出里抠出 JSON 对象。"""
    m = _JSON_OBJECT.search(text)
    if not m:
        raise TicketParseError("输出中找不到 JSON 对象", text)
    return m.group(0)


def _format_errors(err: ValidationError) -> str:
    """把 Pydantic 的错误转成给人（和给模型）看的话。"""
    parts: list[str] = []
    for item in err.errors():
        loc = ".".join(str(x) for x in item["loc"]) or "<根>"
        parts.append(f"{loc}: {item['msg']}")
    return "；".join(parts)


def parse_ticket(raw: str) -> Ticket:
    """防线 3：Pydantic 校验。三道防线任一道失败都抛 TicketParseError。"""
    text = _strip_fence(raw)
    json_text = _extract_json(text)

    try:
        data: Any = json.loads(json_text)
    except json.JSONDecodeError as e:
        raise TicketParseError(f"JSON 解析失败：{e}", raw) from e

    try:
        return Ticket.model_validate(data)
    except ValidationError as e:
        raise TicketParseError(f"字段校验失败：{_format_errors(e)}", raw) from e


# ============================================================
# 4. 修复提示：把错误翻译回自然语言，让模型自己改
# ============================================================
def build_fix_prompt(raw: str, err: TicketParseError) -> str:
    snippet = raw if len(raw) <= 500 else raw[:500] + "…"
    return (
        "你上一次的输出不符合要求，请修正后重新输出。\n"
        "规则：只输出一个 JSON 对象，不要解释文字，不要 markdown 代码块。\n\n"
        f"【你的输出】\n{snippet}\n\n"
        f"【问题】\n{err}\n\n"
        f"【目标结构】\n{json.dumps(Ticket.model_json_schema(), ensure_ascii=False)}"
    )


# ============================================================
# 5. Function Calling 定义
# ============================================================
def to_tool_schema() -> dict[str, Any]:
    return {
        "type": "function",
        "function": {
            "name": "create_ticket",
            "description": "从客服对话中抽取结构化工单信息",
            "parameters": Ticket.model_json_schema(),
        },
    }


# ============================================================
# 6. 完整管线：带重试的抽取（面试可讲）
# ============================================================
def extract_with_retry(
    model_call: Any,
    user_text: str,
    max_attempts: int = 2,
) -> Ticket:
    """model_call(prompt: str) -> str，返回模型原始文本。

    这是真实项目里的标准写法：
    解析失败不是终点，而是「把错误反馈给模型再要一次」的触发点。
    """
    prompt = f"请从以下客服对话中抽取工单信息，只输出 JSON：\n{user_text}"
    last_err: TicketParseError | None = None

    for attempt in range(1, max_attempts + 1):
        raw = model_call(prompt)
        try:
            return parse_ticket(raw)
        except TicketParseError as e:
            last_err = e
            if attempt < max_attempts:
                prompt = build_fix_prompt(raw, e)

    assert last_err is not None
    raise last_err


if __name__ == "__main__":
    samples = {
        "A 正常": '{"ticket_id":"W20261227001","category":"账单争议","priority":"high","amount":1288.5,"need_human":true,"tags":["重复扣款","已联系客服"]}',
        "B markdown": '```json\n{"ticket_id":"W20261227002","category":"额度调整","priority":"medium","amount":null,"need_human":false,"tags":[]}\n```',
        "C 缺字段": '{"ticket_id":"W20261227003","priority":"high","amount":500}',
        "D 类型错": '{"ticket_id":"W20261227004","category":"未知类别","priority":"urgent","amount":"一千","need_human":"yes","tags":"重复扣款"}',
        "E 不是JSON": "客户说他被重复扣款了，建议转人工处理。",
    }
    for name, raw in samples.items():
        try:
            t = parse_ticket(raw)
            print(f"[OK]   {name}: {t.category} / {t.priority} / amount={t.amount}")
        except TicketParseError as e:
            print(f"[FAIL] {name}: {e}")
