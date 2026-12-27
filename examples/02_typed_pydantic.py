"""
示例 02 · L2 类型层（最重要的一课）
主题：用类型注解 + Pydantic 约束「不确定的模型输出」

为什么这课最重要：
    AI 应用开发和传统后端最大的区别，是你的核心输入（模型输出）
    天生不可信 —— 可能缺字段、多字段、类型错、包在 markdown 里。
    你的工作就是「把不可信变成可信」。
    在 Python 里，这件事的统一答案就是 类型注解 + Pydantic。

运行：python examples/02_typed_pydantic.py
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from decimal import Decimal

from risk_schema import (
    LLMOutputError,
    TransactionRisk,
    build_retry_prompt,
    parse_llm_output,
    tool_schema,
)


def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


# ============================================================
# 1. dataclass：内部数据结构，等价于 Java 的 record / Lombok @Data
#    用途：进程内部传值，不需要校验，追求轻量
# ============================================================
section("1. dataclass —— 内部数据用")


@dataclass(frozen=True)  # frozen=True 即不可变，对应 Java record
class Money:
    amount: Decimal  # 金额必须用 Decimal，不能用 float（见踩坑 16）
    currency: str = "CNY"

    def __str__(self) -> str:
        return f"{self.amount} {self.currency}"


@dataclass
class RiskReport:
    """注意可变字段必须用 field(default_factory=...)，不能写 = []"""

    transaction_id: str
    tags: list[str] = field(default_factory=list)

    def add_tag(self, tag: str) -> None:
        self.tags.append(tag)


m = Money(Decimal("1288.50"))
print("Money:", m)
print("相等判断：", Money(Decimal("1")) == Money(Decimal("1")))  # dataclass 自动生成 __eq__

report = RiskReport("T003")
report.add_tag("大额")
report2 = RiskReport("T004")
print("report.tags =", report.tags, "| report2.tags =", report2.tags)  # 各管各的

# ============================================================
# 2. Pydantic：跨边界数据用（API 出入参 / 模型输出 / 配置）
#    定义在 risk_schema.py 里，这里直接使用
# ============================================================
section("2. Pydantic 模型 —— 干净的正常情况")

good_output = json.dumps(
    {
        "transaction_id": "T003",
        "risk_level": "high",
        "score": 0.81,
        "reasons": ["金额远超该卡均值", "商户为新注册", "金额远超该卡均值"],  # 故意重复
        "need_manual_review": True,
    },
    ensure_ascii=False,
)

risk = parse_llm_output(good_output)
print("解析成功：", risk)
print("类型安全：", type(risk).__name__, "| transaction_id 是 str 吗：", isinstance(risk.transaction_id, str))
print("去重生效（说明 validator 跑了）：", risk.reasons)

# ============================================================
# 3. 模型不听话的三种典型情况，以及怎么优雅地失败
# ============================================================

# 情况 A：包在 markdown 代码块里（超高频）
section("3-A. 包了 markdown 代码块")

wrapped = "```json\n" + good_output + "\n```"
print("仍能解析：", parse_llm_output(wrapped).risk_level)

# 情况 B：缺必填字段
section("3-B. 缺字段")

broken_missing = json.dumps({"transaction_id": "T003", "risk_level": "high"}, ensure_ascii=False)
try:
    parse_llm_output(broken_missing)
except LLMOutputError as e:
    print("捕获到错误：", e)
    print("--- 自动生成的重试提示（可以直接发给模型）---")
    print(build_retry_prompt(e))

# 情况 C：字段值越界
section("3-C. 值越界")

broken_range = json.dumps(
    {"transaction_id": "T003", "risk_level": "high", "score": 3.5},  # score 必须 0~1
    ensure_ascii=False,
)
try:
    parse_llm_output(broken_range)
except LLMOutputError as e:
    print("捕获到错误：", e)
    print(build_retry_prompt(e))

# 情况 D：不是 JSON
section("3-D. 纯废话")

try:
    parse_llm_output("我认为这笔交易风险比较高，建议人工复核。")
except LLMOutputError as e:
    print("捕获到错误：", e)

# ============================================================
# 4. 杀手级用法：schema 自动生成 Function Calling 定义
#    这就是为什么 L2 类型层对 AI 开发最关键
# ============================================================
section("4. 自动生成工具定义（Function Calling 的 parameters）")

schema = tool_schema()
print(json.dumps(schema, ensure_ascii=False, indent=2)[:1200], "...\n")

# ============================================================
# 5. 反面教材：不用 Pydantic 会写成什么样
# ============================================================
section("5. 反面教材 —— 手写校验")


def manual_parse(raw: str) -> dict:
    """如果不用 Pydantic，你得写这么多，而且永远漏边界。"""
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError("不是 JSON") from None
    if not isinstance(data, dict):
        raise ValueError("顶层不是对象")
    if "transaction_id" not in data:
        raise ValueError("缺 transaction_id")
    if not isinstance(data["transaction_id"], str):
        raise ValueError("transaction_id 不是字符串")
    if not data["transaction_id"].startswith("T"):
        raise ValueError("transaction_id 前缀错")
    if "risk_level" not in data:
        raise ValueError("缺 risk_level")
    if data["risk_level"] not in ("low", "medium", "high"):
        raise ValueError("risk_level 不是合法枚举")
    if "score" not in data:
        raise ValueError("缺 score")
    if not isinstance(data["score"], (int, float)):
        raise ValueError("score 不是数字")
    if not 0 <= data["score"] <= 1:
        raise ValueError("score 越界")
    # ……还没完，reasons、need_manual_review 还没校验
    return data


print("手写校验需要约 40 行，Pydantic 版本是 1 行（model_validate）。")
print("而且每加一个字段，手写版本就要加 6 行。")

print("\n✅ 示例 02 结束。")
print("👉 现在去看 examples/test_risk_schema.py，学怎么给这些逻辑写测试。")
