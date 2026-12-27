"""
示例 01 · L0 生存层
主题：list[dict] 的过滤、聚合、分组、排序、解包
场景：处理一批信用卡交易流水（贴合你的业务背景）

运行：python examples/01_basics.py
"""

from __future__ import annotations

from collections import defaultdict

# ============================================================
# 1. 造数据
#    Python 世界里最重要的数据结构就是 list[dict]。
#    JSON 进来是它，模型返回是它，配置也是它。
#    Java 里你会写 List<Transaction>，Python 里通常直接 List[dict]，
#    需要结构约束时再上 Pydantic（见示例 02）。
# ============================================================
transactions: list[dict] = [
    {"id": "T001", "amount": 1288.50, "merchant": "京东", "category": "shopping", "risk": 0.12},
    {"id": "T002", "amount": 58.00, "merchant": "瑞幸咖啡", "category": "dining", "risk": 0.03},
    {"id": "T003", "amount": 8999.00, "merchant": "某数码店", "category": "shopping", "risk": 0.81},
    {"id": "T004", "amount": 320.00, "merchant": "中石化", "category": "fuel", "risk": 0.07},
    {"id": "T005", "amount": 15600.00, "merchant": "境外商户", "category": "overseas", "risk": 0.94},
    {"id": "T006", "amount": 45.50, "merchant": "美团", "category": "dining", "risk": 0.05},
    {"id": "T007", "amount": 2100.00, "merchant": "携程", "category": "travel", "risk": 0.33},
]


def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


# ============================================================
# 2. 安全取值：d.get() 而不是 d["key"]
#    对应 Java 的 map.get()，但 Python 的 [] 会抛 KeyError
# ============================================================
section("2. 字典安全取值")
first = transactions[0]
print("金额：", first.get("amount"))
print("不存在的键：", first.get("不存在的键", "默认值"))  # 第二个参数是默认值

# ============================================================
# 3. 列表推导式：Python 里最常用的写法，等价于 Java 的 stream().filter().map()
# ============================================================
section("3. 推导式过滤 + 映射")

# Java: list.stream().filter(t -> t.getRisk() > 0.5).map(Transaction::getId).collect(...)
high_risk_ids = [t["id"] for t in transactions if t["risk"] > 0.5]
print("高风险交易：", high_risk_ids)

# 字典推导式：id -> 金额
amount_by_id = {t["id"]: t["amount"] for t in transactions}
print("T003 的金额：", amount_by_id["T003"])

# ============================================================
# 4. 聚合：生成器表达式配合内置函数
# ============================================================
section("4. 聚合统计")
total = sum(t["amount"] for t in transactions)
average = total / len(transactions)
print(f"总金额 {total:,.2f} 元，平均 {average:,.2f} 元")

# 金额最大的三笔
top3 = sorted(transactions, key=lambda t: t["amount"], reverse=True)[:3]
print("金额 Top3：")
for rank, t in enumerate(top3, start=1):  # enumerate 带序号，对应 Java 手动维护 i
    print(f"  {rank}. {t['id']} {t['merchant']} {t['amount']:,.2f} 元")

# ============================================================
# 5. 分组：defaultdict 是 Python 的分组利器
#    对应 Java: map.computeIfAbsent(k, x -> new ArrayList<>()).add(...)
# ============================================================
section("5. 按类别分组")
by_category: dict[str, list[dict]] = defaultdict(list)
for t in transactions:
    by_category[t["category"]].append(t)

for cat, items in by_category.items():
    subtotal = sum(i["amount"] for i in items)
    print(f"  {cat:<10} {len(items)} 笔，合计 {subtotal:>10,.2f} 元")

# ============================================================
# 6. 解包：比 Java 干净得多
# ============================================================
section("6. 解包")
biggest, *others = top3
print("最大一笔：", biggest["id"], biggest["amount"])
print("其余：", [t["id"] for t in others])

# 交换变量不需要临时变量（Java 需要）
a, b = 1, 2
a, b = b, a
print("交换后：", a, b)

# 星号解包进函数参数
def show(txn_id: str, amount: float) -> None:
    print(f"  {txn_id}: {amount}")

show(**{"txn_id": "T999", "amount": 100.0})  # 字典当关键字参数

# ============================================================
# 7. 切片：Java 里没有的语法糖
# ============================================================
section("7. 切片")
ids = [t["id"] for t in transactions]
print("前三个：", ids[:3])
print("后三个：", ids[-3:])
print("反转：", ids[::-1])          # 翻转列表最短的写法
print("隔一个取：", ids[::2])       # 步长
print("中间段：", ids[2:5])         # 左闭右开，和 Java subList 一致

# ============================================================
# 8. zip：把两个列表并排配对
# ============================================================
section("8. zip 配对")
merchants = [t["merchant"] for t in transactions]
for m, amt in zip(merchants, [t["amount"] for t in transactions], strict=False):
    if amt > 1000:
        print(f"  {m} → {amt:,.2f}")

# ============================================================
# 9. 条件表达式（三元运算符）
# ============================================================
section("9. 三元表达式")
label = "需复核" if max(t["risk"] for t in transactions) > 0.9 else "正常"
print("本批结论：", label)

print("\n✅ 示例 01 结束。试着把 transactions 换成你自己的数据，跑通它。")
