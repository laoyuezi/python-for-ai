"""关卡 2 的测试：覆盖 A–E 五种模型输出情况。"""

from __future__ import annotations

from decimal import Decimal

import pytest
from level2 import Ticket, TicketParseError, build_fix_prompt, parse_ticket, to_tool_schema

A = '{"ticket_id":"W20261227001","category":"账单争议","priority":"high","amount":1288.5,"need_human":true,"tags":["重复扣款","已联系客服"]}'
B = '```json\n{"ticket_id":"W20261227002","category":"额度调整","priority":"medium","amount":null,"need_human":false,"tags":[]}\n```'
C = '{"ticket_id":"W20261227003","priority":"high","amount":500}'
D = '{"ticket_id":"W20261227004","category":"未知类别","priority":"urgent","amount":"一千","need_human":"yes","tags":"重复扣款"}'
E = "客户说他被重复扣款了，建议转人工处理。"
F = '好的，结果如下：{"ticket_id":"W20261227005","category":"挂失补卡","priority":"low","tags":[" 补卡 ","补卡",""]}'


def test_A_正常解析() -> None:
    t = parse_ticket(A)
    assert t.ticket_id == "W20261227001"
    assert t.category == "账单争议"
    assert t.priority == "high"
    assert t.amount == Decimal("1288.5")
    assert t.need_human is True
    assert t.tags == ["重复扣款", "已联系客服"]


def test_B_markdown包裹且amount为null() -> None:
    t = parse_ticket(B)
    assert t.amount is None
    assert t.need_human is False


def test_C_缺字段报错且指出字段名() -> None:
    with pytest.raises(TicketParseError) as exc:
        parse_ticket(C)
    assert "category" in str(exc.value)


def test_D_非法值报错() -> None:
    with pytest.raises(TicketParseError) as exc:
        parse_ticket(D)
    msg = str(exc.value)
    assert "category" in msg or "priority" in msg or "amount" in msg


def test_E_非JSON报错() -> None:
    with pytest.raises(TicketParseError, match="找不到 JSON"):
        parse_ticket(E)


def test_F_夹杂解释文字也能提取() -> None:
    t = parse_ticket(F)
    assert t.ticket_id == "W20261227005"
    assert t.tags == ["补卡"]


def test_high优先级必须转人工() -> None:
    # priority=high 但 need_human=false → 应该被业务规则拦住
    bad = '{"ticket_id":"W20261227006","category":"其他","priority":"high","need_human":false}'
    with pytest.raises(TicketParseError) as exc:
        parse_ticket(bad)
    assert "人工" in str(exc.value)


def test_工单号前缀校验() -> None:
    bad = '{"ticket_id":"X20261227006","category":"其他","priority":"low"}'
    with pytest.raises(TicketParseError) as exc:
        parse_ticket(bad)
    assert "W" in str(exc.value)


@pytest.mark.parametrize(
    "tags,expected",
    [
        (["a", "a", "b"], ["a", "b"]),
        (["  a  ", "", "   "], ["a"]),
        ([], []),
    ],
)
def test_tags清洗(tags: list[str], expected: list[str]) -> None:
    t = Ticket(ticket_id="W20261227999", category="其他", priority="low", tags=tags)
    assert t.tags == expected


def test_金额不能为负() -> None:
    bad = '{"ticket_id":"W20261227007","category":"其他","priority":"low","amount":-1}'
    with pytest.raises(TicketParseError):
        parse_ticket(bad)


def test_修复提示包含原输出和问题() -> None:
    try:
        parse_ticket(C)
    except TicketParseError as e:
        prompt = build_fix_prompt(C, e)
        assert "只输出一个 JSON" in prompt
        assert "W20261227003" in prompt
        assert "category" in prompt
    else:
        pytest.fail("应该抛错")


def test_tool_schema结构() -> None:
    schema = to_tool_schema()
    assert schema["type"] == "function"
    fn = schema["function"]
    assert fn["name"] == "create_ticket"
    props = fn["parameters"]["properties"]
    assert set(["ticket_id", "category", "priority", "amount", "need_human", "tags"]) <= set(props)
    required = set(fn["parameters"].get("required", []))
    assert {"ticket_id", "category", "priority"} <= required


def test_带重试的抽取能自我修复() -> None:
    from level2 import extract_with_retry

    calls = {"n": 0}

    def fake_model(prompt: str) -> str:
        calls["n"] += 1
        if calls["n"] == 1:
            return C  # 第一次故意给坏的
        return A  # 第二次给对的

    t = extract_with_retry(fake_model, "用户说账单有重复扣款", max_attempts=2)
    assert t.ticket_id == "W20261227001"
    assert calls["n"] == 2
