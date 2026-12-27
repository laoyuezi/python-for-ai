"""关卡 1 的测试。写法参照 examples/test_risk_schema.py。"""

from __future__ import annotations

from decimal import Decimal

import pytest
from level1 import Transaction, find_outliers, parse, summarize

RAW = [
    "T001|1288.50|京东|shopping",
    "T002|58.00|瑞幸咖啡|dining",
    "T003|8999.00|某数码店|shopping",
    "T004|320.00|中石化|fuel",
    "T005|15600.00|境外商户|overseas",
    "T006|45.50|美团|dining",
    "T007|2100.00|携程|travel",
    "T008|abc|坏数据|shopping",
    "T009|750.00|",
    "T010|3200.00|苹果官网|shopping|extra",
]


def test_解析数量正确() -> None:
    txns, errors = parse(RAW)
    assert len(txns) == 7
    assert len(errors) == 3


def test_错误消息能定位到行号() -> None:
    _, errors = parse(RAW)
    joined = " | ".join(errors)
    assert "第 8 行" in joined  # 金额非法
    assert "第 9 行" in joined  # 商户为空
    assert "第 10 行" in joined  # 字段超长


def test_金额是Decimal不是float() -> None:
    txns, _ = parse(RAW)
    assert all(isinstance(t.amount, Decimal) for t in txns)
    assert txns[0].amount == Decimal("1288.50")


def test_空输入不崩() -> None:
    txns, errors = parse([])
    assert txns == []
    assert errors == []
    assert summarize(txns) == {}
    assert find_outliers(txns) == []


def test_坏金额被跳过而不是抛异常() -> None:
    txns, errors = parse(["T001|not-a-number|商户|x"])
    assert txns == []
    assert len(errors) == 1


def test_负金额被拒绝() -> None:
    txns, errors = parse(["T001|-100|商户|x"])
    assert txns == []
    assert "金额为负" in errors[0]


def test_汇总金额正确() -> None:
    txns, _ = parse(RAW)
    summary = summarize(txns)
    # shopping: 1288.50 + 8999.00 = 10287.50
    shopping = summary["shopping"]
    assert shopping["count"] == 2
    assert shopping["total"] == Decimal("10287.50")


def test_均值保留两位() -> None:
    txns, _ = parse(RAW)
    summary = summarize(txns)
    for info in summary.values():
        avg = info["avg"]
        assert isinstance(avg, Decimal)
        assert -avg.as_tuple().exponent <= 2


@pytest.mark.parametrize("factor,expected_min", [(3.0, 1), (100.0, 0)])
def test_异常值阈值(factor: float, expected_min: int) -> None:
    txns, _ = parse(RAW)
    outliers = find_outliers(txns, factor=factor)
    assert len(outliers) >= expected_min


def test_异常值按金额降序() -> None:
    txns = [
        Transaction("T1", Decimal("100"), "a", "x"),
        Transaction("T2", Decimal("5000"), "b", "x"),
        Transaction("T3", Decimal("900"), "c", "x"),
    ]
    outliers = find_outliers(txns, factor=1.5)
    amounts = [o.amount for o in outliers]
    assert amounts == sorted(amounts, reverse=True)
