"""
关卡 1 · 参考答案

注意：不要背代码。重点看三件事：
  1. 错误处理怎么组织（错误消息要能定位到行）
  2. Decimal 怎么全程不碰 float
  3. 边界（空列表、单元素）在哪里被处理
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

TWO_PLACES = Decimal("0.01")


def q2(value: Decimal) -> Decimal:
    """统一保留两位小数。"""
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


@dataclass(frozen=True, slots=True)
class Transaction:
    txn_id: str
    amount: Decimal
    merchant: str
    category: str


# ============================================================
# 1. 解析：脏数据在边界上就被拦住
# ============================================================
def parse(raw: list[str]) -> tuple[list[Transaction], list[str]]:
    ok: list[Transaction] = []
    errors: list[str] = []

    for lineno, line in enumerate(raw, start=1):
        if not line.strip():
            errors.append(f"第 {lineno} 行：空行")
            continue

        parts = line.split("|")
        if len(parts) != 4:
            errors.append(f"第 {lineno} 行：字段数应为 4，实际 {len(parts)} → {line!r}")
            continue

        txn_id, amount_s, merchant, category = parts
        txn_id, merchant, category = txn_id.strip(), merchant.strip(), category.strip()

        if not txn_id:
            errors.append(f"第 {lineno} 行：交易号为空 → {line!r}")
            continue
        if not merchant:
            errors.append(f"第 {lineno} 行：商户为空 → {line!r}")
            continue
        if not category:
            errors.append(f"第 {lineno} 行：类别为空 → {line!r}")
            continue

        try:
            amount = q2(Decimal(amount_s.strip()))
        except InvalidOperation:
            errors.append(f"第 {lineno} 行：金额无法解析 {amount_s!r} → {line!r}")
            continue

        if amount < 0:
            errors.append(f"第 {lineno} 行：金额为负 {amount} → {line!r}")
            continue

        ok.append(Transaction(txn_id=txn_id, amount=amount, merchant=merchant, category=category))

    return ok, errors


# ============================================================
# 2. 分组汇总
# ============================================================
def summarize(txns: list[Transaction]) -> dict[str, dict[str, object]]:
    buckets: dict[str, list[Decimal]] = defaultdict(list)
    for t in txns:
        buckets[t.category].append(t.amount)

    summary: dict[str, dict[str, object]] = {}
    for category in sorted(buckets):
        amounts = buckets[category]
        total = q2(sum(amounts, Decimal("0")))
        avg = q2(total / len(amounts))
        summary[category] = {"count": len(amounts), "total": total, "avg": avg}
    return summary


# ============================================================
# 3. 异常值
# ============================================================
def find_outliers(txns: list[Transaction], factor: float = 3.0) -> list[Transaction]:
    if not txns:
        return []  # 关键：空列表直接返回，不做除法

    mean = sum((t.amount for t in txns), Decimal("0")) / len(txns)
    threshold = mean * Decimal(str(factor))
    outliers = [t for t in txns if t.amount > threshold]
    return sorted(outliers, key=lambda t: t.amount, reverse=True)


# ============================================================
# 4. 报告渲染
# ============================================================
def render_report(
    summary: dict[str, dict[str, object]],
    outliers: list[Transaction],
    errors: list[str],
) -> str:
    lines: list[str] = []
    lines.append("=" * 56)
    lines.append("信用卡交易流水分析报告".center(48))
    lines.append("=" * 56)

    lines.append("\n【分类汇总】")
    lines.append(f"{'类别':<12}{'笔数':>6}{'合计金额':>18}{'平均金额':>16}")
    lines.append("-" * 52)
    grand_total = Decimal("0")
    grand_count = 0
    for category, info in summary.items():
        total = info["total"]
        assert isinstance(total, Decimal)
        grand_total += total
        count = int(info["count"])  # type: ignore[arg-type]
        grand_count += count
        lines.append(
            f"{category:<12}{count:>6}{total:>18,.2f}{info['avg']:>16,.2f}"  # type: ignore[arg-type]
        )
    lines.append("-" * 52)
    lines.append(f"{'合计':<12}{grand_count:>6}{grand_total:>18,.2f}")

    lines.append("\n【异常大额交易】")
    if not outliers:
        lines.append("  无")
    else:
        for t in outliers:
            lines.append(f"  {t.txn_id}  {t.merchant:<14}{t.amount:>12,.2f}  ({t.category})")

    lines.append("\n【数据质量问题】")
    if not errors:
        lines.append("  无")
    else:
        for e in errors:
            lines.append(f"  ✗ {e}")

    lines.append("\n" + "=" * 56)
    return "\n".join(lines)


if __name__ == "__main__":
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
    txns, errs = parse(RAW)
    print(render_report(summarize(txns), find_outliers(txns), errs))
