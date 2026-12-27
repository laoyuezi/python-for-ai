"""
示例 07 · 手写最小 Agent 循环（本篇是整包的收尾，也是最重要的一课）

为什么必须先手写一遍：
    你用 LangChain / Spring AI 时看到的 Agent，剥掉框架外壳就是这个循环：
        调模型 → 模型要求调工具 → 你执行工具 → 结果回填 → 再调模型 → 直到它给出答案

    不理解这个循环，你调框架就只能靠试，出了问题不会查。

业务场景：信用卡客服 Agent，能查额度、查账单。

运行：python examples/07_min_agent_loop.py
"""

from __future__ import annotations

import json
from collections.abc import Callable
from typing import Any

# ============================================================
# 1. 工具层：普通 Python 函数 + 一份 schema 描述
#    工具就是「Agent 能动手做的事」，本质是被约束过的函数调用
# ============================================================


def get_credit_limit(card_no: str) -> dict[str, Any]:
    """查信用卡额度。真实场景这里是 DAO 调用。"""
    db = {
        "6225": {"limit": 50000, "used": 12300, "available": 37700},
        "6226": {"limit": 20000, "used": 20000, "available": 0},
    }
    if card_no not in db:
        raise ValueError(f"卡号 {card_no} 不存在")
    return {"card_no": card_no, **db[card_no]}


def get_bill_summary(card_no: str, period: str = "current") -> dict[str, Any]:
    """查账单汇总。"""
    db = {
        "6225": {"current": {"amount": 12300.00, "due_date": "2027-01-10", "min_pay": 1230.00}},
        "6226": {"current": {"amount": 20000.00, "due_date": "2027-01-10", "min_pay": 2000.00}},
    }
    if card_no not in db:
        raise ValueError(f"卡号 {card_no} 无账单")
    return {"card_no": card_no, "period": period, **db[card_no].get(period, {})}


# 注册表：名字 -> 可调用对象。这就是「工具发现」最朴素的形式
TOOLS: dict[str, Callable[..., dict[str, Any]]] = {
    "get_credit_limit": get_credit_limit,
    "get_bill_summary": get_bill_summary,
}

# 工具描述：这份 schema 就是发给模型的东西，必须是 JSON Schema
# 真实项目里你可以用 Pydantic 的 model_json_schema() 自动生成（见示例 02）
TOOL_SCHEMAS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "get_credit_limit",
            "description": "查询指定信用卡的额度、已用额度、可用额度",
            "parameters": {
                "type": "object",
                "properties": {
                    "card_no": {"type": "string", "description": "信用卡卡号后四位或全号"},
                },
                "required": ["card_no"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_bill_summary",
            "description": "查询指定信用卡的当期账单金额、到期还款日、最低还款额",
            "parameters": {
                "type": "object",
                "properties": {
                    "card_no": {"type": "string", "description": "信用卡卡号"},
                    "period": {
                        "type": "string",
                        "enum": ["current", "last"],
                        "description": "账单周期，默认当期",
                    },
                },
                "required": ["card_no"],
            },
        },
    },
]


# ============================================================
# 2. 假的 LLM：用规则模拟模型决策
#    换成真实模型时，你只需要把 fake_llm 换成 openai.chat.completions.create
#    其余代码 100% 不用改 —— 这就是手写一遍的价值
# ============================================================


def _tool_call(name: str, args: dict[str, Any], call_id: str) -> dict[str, Any]:
    return {
        "role": "assistant",
        "content": None,
        "tool_calls": [
            {
                "id": call_id,
                "type": "function",
                "function": {"name": name, "arguments": json.dumps(args, ensure_ascii=False)},
            }
        ],
    }


def fake_llm(messages: list[dict[str, Any]]) -> dict[str, Any]:
    """根据对话历史决定：继续调工具，还是给最终答案。"""
    called = {m.get("name") for m in messages if m.get("role") == "tool"}
    question: str = next(m["content"] for m in messages if m["role"] == "user")

    # 第 1 步：只要没查额度，就先查额度
    if "get_credit_limit" not in called:
        return _tool_call("get_credit_limit", {"card_no": "6225"}, "call_1")

    # 第 2 步：用户问到账单，就查账单
    if ("账单" in question or "还款" in question) and "get_bill_summary" not in called:
        return _tool_call("get_bill_summary", {"card_no": "6225", "period": "current"}, "call_2")

    # 第 3 步：信息齐了，合成答案
    facts: dict[str, Any] = {}
    for m in messages:
        if m.get("role") == "tool" and m.get("name"):
            try:
                facts[m["name"]] = json.loads(m["content"])
            except json.JSONDecodeError:
                pass

    parts: list[str] = []
    if "get_credit_limit" in facts:
        f = facts["get_credit_limit"]
        if "error" in f:
            # 工具失败时不能崩，也不能编数字 —— 如实告知并给下一步
            parts.append("抱歉，额度查询暂时失败（系统繁忙），请稍后重试或转人工客服。")
        else:
            parts.append(
                f"您的额度为 {f['limit']:,} 元，已用 {f['used']:,} 元，可用 {f['available']:,} 元。"
            )
    if "get_bill_summary" in facts:
        f = facts["get_bill_summary"]
        if "error" in f:
            parts.append("账单查询暂时失败，建议稍后再试。")
        else:
            parts.append(
                f"当期账单 {f['amount']:,.2f} 元，到期还款日 {f['due_date']}，"
                f"最低还款额 {f['min_pay']:,.2f} 元。"
            )
    if parts:
        parts.append("建议按时还款，避免产生利息与违约金。")

    return {"role": "assistant", "content": "".join(parts), "tool_calls": []}


# ============================================================
# 3. Agent 主循环：核心就这 30 行
# ============================================================


def run_agent(user_input: str, max_steps: int = 6, verbose: bool = True) -> str:
    """执行 Agent。

    关键设计点（面试必问，你以后自己写也必须有）：
      max_steps        防止死循环
      工具异常转字符串  不能让一个工具报错就整轮崩
      未知工具保护     模型可能编一个不存在的工具名
      消息全量记录     这是可观测性和问题复盘的基础
    """
    messages: list[dict[str, Any]] = [
        {
            "role": "system",
            "content": (
                "你是信用卡客服助手。回答用户问题前，先用工具查询必要信息，"
                "不要编造数字。如果工具报错，如实告知用户。"
            ),
        },
        {"role": "user", "content": user_input},
    ]

    for step in range(1, max_steps + 1):
        if verbose:
            print(f"\n--- 第 {step} 步：调用模型 ---")

        assistant_msg = fake_llm(messages)
        messages.append(assistant_msg)

        tool_calls = assistant_msg.get("tool_calls") or []

        # 没有工具调用 = 模型认为信息够了，返回最终答案
        if not tool_calls:
            if verbose:
                print("模型给出最终答案，循环结束")
            return assistant_msg.get("content") or ""

        # 有工具调用 = 执行它们，把结果附回对话
        for call in tool_calls:
            name: str = call["function"]["name"]
            raw_args: str = call["function"]["arguments"]

            if verbose:
                print(f"  模型要求调用：{name}({raw_args})")

            # 参数可能不是合法 JSON —— 模型也会手滑
            try:
                args = json.loads(raw_args)
            except json.JSONDecodeError as e:
                result: dict[str, Any] = {"error": f"参数不是合法 JSON: {e}"}
            else:
                func = TOOLS.get(name)
                if func is None:
                    result = {"error": f"工具 {name} 不存在，可用工具：{list(TOOLS)}"}
                else:
                    try:
                        result = func(**args)
                    except TypeError as e:
                        result = {"error": f"参数不匹配: {e}"}
                    except Exception as e:  # 工具内部错误
                        result = {"error": f"工具执行失败: {type(e).__name__}: {e}"}

            if verbose:
                print(f"  执行结果：{json.dumps(result, ensure_ascii=False)}")

            # 关键：tool 消息必须带 tool_call_id，模型才能对应上
            messages.append(
                {
                    "role": "tool",
                    "tool_call_id": call["id"],
                    "name": name,
                    "content": json.dumps(result, ensure_ascii=False),
                }
            )

    return "⚠️ 超过最大步数仍未得出结论，已中止（真实项目应记录告警）。"


# ============================================================
# 4. 跑几个 case
# ============================================================
def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


if __name__ == "__main__":
    section("Case 1：只问额度（单工具）")
    answer = run_agent("我的信用卡额度是多少？")
    print(f"\n>>> 最终回答：{answer}")

    section("Case 2：问额度 + 账单（多工具串联）")
    answer = run_agent("我的额度还剩多少？这期账单要还多少钱？")
    print(f"\n>>> 最终回答：{answer}")

    section("Case 3：工具内部报错时怎么表现")
    # 临时把注册表换成一个会抛错的版本，验证降级路径
    original = TOOLS["get_credit_limit"]

    def broken(card_no: str) -> dict[str, Any]:
        raise ConnectionError("核心系统超时")

    TOOLS["get_credit_limit"] = broken
    try:
        answer = run_agent("帮我查下额度", max_steps=3)
        print(f"\n>>> 最终回答：{answer}")
    finally:
        TOOLS["get_credit_limit"] = original

    print("\n" + "=" * 60)
    print("✅ 示例 07 结束。现在你能回答这些问题，说明真懂了：")
    print("  1. 为什么 tool 消息必须带 tool_call_id？")
    print("  2. 为什么必须有 max_steps？")
    print("  3. 工具报错为什么不能往外抛，要转成字符串回填？")
    print("  4. 如果要加「人工审批」，应该插在循环的哪一步？")
    print("     （答：在真正执行高危工具之前，先中断并等待人工确认）")
