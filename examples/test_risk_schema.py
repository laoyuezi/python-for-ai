"""
示例：pytest 单测（对应 Java 的 JUnit）

运行：
    pytest -v
    pytest examples/test_risk_schema.py -v
    pytest -k "缺字段" -v
"""

from __future__ import annotations

import json

import pytest
from risk_schema import (
    LLMOutputError,
    TransactionRisk,
    build_retry_prompt,
    parse_llm_output,
    tool_schema,
)

# ============================================================
# fixture：等价于 Java 的 @BeforeEach，但可以跨测试复用
# ============================================================


@pytest.fixture
def valid_payload() -> dict:
    """一份合法的模型输出，多个用例共用。"""
    return {
        "transaction_id": "T003",
        "risk_level": "high",
        "score": 0.81,
        "reasons": ["大额", "新商户"],
        "need_manual_review": True,
    }


# ============================================================
# 正常路径
# ============================================================


def test_正常解析(valid_payload: dict) -> None:
    risk = parse_llm_output(json.dumps(valid_payload, ensure_ascii=False))

    assert isinstance(risk, TransactionRisk)
    assert risk.transaction_id == "T003"
    assert risk.risk_level == "high"
    assert risk.need_manual_review is True
    # 浮点比较用 approx，不要写 ==
    assert risk.score == pytest.approx(0.81)


def test_能剥离markdown代码块(valid_payload: dict) -> None:
    raw = "```json\n" + json.dumps(valid_payload, ensure_ascii=False) + "\n```"
    assert parse_llm_output(raw).transaction_id == "T003"


# ============================================================
# 异常路径：pytest.raises 断言「应该抛错」
# ============================================================


def test_缺字段应该报错() -> None:
    raw = json.dumps({"transaction_id": "T003", "risk_level": "high"})
    with pytest.raises(LLMOutputError) as exc_info:
        parse_llm_output(raw)
    assert "结构校验失败" in str(exc_info.value)


def test_非JSON应该报错() -> None:
    with pytest.raises(LLMOutputError, match="不是合法 JSON"):
        parse_llm_output("我觉得风险很高")


# ============================================================
# parametrize：一组用例跑多个输入，等价于 @ParameterizedTest
# ============================================================


@pytest.mark.parametrize(
    "field,value,reason",
    [
        ("score", 3.5, "分数越界"),
        ("score", -0.1, "分数为负"),
        ("risk_level", "unknown", "非法枚举值"),
        ("transaction_id", "X001", "前缀不对"),
    ],
)
def test_非法值都应该被拦住(valid_payload: dict, field: str, value: object, reason: str) -> None:
    payload = {**valid_payload, field: value}
    with pytest.raises(LLMOutputError, match="结构校验失败"):
        parse_llm_output(json.dumps(payload, ensure_ascii=False))


# ============================================================
# validator 行为
# ============================================================


def test_reasons会去重且保序(valid_payload: dict) -> None:
    payload = {**valid_payload, "reasons": ["大额", "新商户", "大额", "  ", "新商户"]}
    risk = parse_llm_output(json.dumps(payload, ensure_ascii=False))
    assert risk.reasons == ["大额", "新商户"]


def test_重试提示包含字段名() -> None:
    try:
        parse_llm_output(json.dumps({"transaction_id": "T003"}))
    except LLMOutputError as e:
        prompt = build_retry_prompt(e)
        assert "只输出 JSON" in prompt
        assert "score" in prompt  # 缺失字段名要出现在提示里，模型才知道怎么改
    else:
        pytest.fail("应该抛异常但没有")


# ============================================================
# 生成的 schema 结构
# ============================================================


def test_tool_schema结构正确() -> None:
    schema = tool_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "judge_transaction_risk"
    params = schema["function"]["parameters"]
    # Pydantic 自动生成的 JSON Schema 里应该有这些字段
    assert "transaction_id" in params["properties"]
    assert "risk_level" in params["properties"]
    # Literal 会被转成 enum
    assert params["properties"]["risk_level"]["enum"] == ["low", "medium", "high"]
