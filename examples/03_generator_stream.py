"""
示例 03 · L3 并发与流式层（上）：生成器

为什么必须学生成器：
    LLM 的流式输出（用户一个字一个字看到回答）本质就是生成器。
    如果你不理解 yield 的执行时机，你永远写不对流式接口。

运行：python examples/03_generator_stream.py
"""

from __future__ import annotations

import itertools
import time
from collections.abc import Iterator


def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


# ============================================================
# 1. 对比：返回 list vs 用 yield
# ============================================================
section("1. list 版 vs 生成器版")


def all_at_once(text: str) -> list[str]:
    """一次性算完再返回 —— 用户要等到最后一个字才看到第一字。"""
    time.sleep(0.3)  # 模拟模型推理耗时
    return list(text)


def stream(text: str) -> Iterator[str]:
    """算一个字给一个字 —— 首字延迟接近 0。"""
    for ch in text:
        time.sleep(0.02)
        yield ch


print("list 版（等 0.3 秒才统一输出）：")
for ch in all_at_once("你好，这是完整返回。"):
    print(ch, end="", flush=True)
print()

print("\n生成器版（立刻开始逐字输出）：")
for ch in stream("你好，这是流式返回。"):
    print(ch, end="", flush=True)
print()

# ============================================================
# 2. 关键认知：生成器是惰性的，不迭代就不执行
# ============================================================
section("2. 惰性求值")


def lazy_demo() -> Iterator[int]:
    print("  → 开始执行函数体")
    yield 1
    print("  → 恢复执行，继续到第二个 yield")
    yield 2
    print("  → 函数体结束")


print("创建生成器对象（此时什么都不打印）：")
g = lazy_demo()
print(f"  g = {g}")

print("第一次 next(g)：")
print("  返回值 =", next(g))

print("第二次 next(g)：")
print("  返回值 =", next(g))

print("第三次 next(g) 应该触发 StopIteration：")
try:
    next(g)
except StopIteration:
    print("  已迭代完（for 循环会自动处理这个异常，所以你看不到它）")

# ============================================================
# 3. 生成器表达式：语法像推导式，但用圆括号，且惰性
# ============================================================
section("3. 生成器表达式")

nums = range(1, 1_000_001)

# 列表推导式：立刻吃掉全部内存
# squares_list = [x * x for x in nums]        # 内存爆炸

# 生成器表达式：一个都不算，用到才算
squares_gen = (x * x for x in nums)
print("求和 100 万的平方（惰性，内存恒定）：", sum(squares_gen))

# ============================================================
# 4. itertools.islice：从无限流里取前 N 个
#    这个模式在「流式输出但要限长」时天天用
# ============================================================
section("4. 取流的前 N 个")


def infinite_tokens() -> Iterator[str]:
    i = 0
    while True:
        yield f"token{i} "
        i += 1


first_5 = list(itertools.islice(infinite_tokens(), 5))
print("前 5 个 token：", "".join(first_5))

# ============================================================
# 5. 用生成器搭管道：处理流水线的惯用法
#    对应 Java 的 stream().filter().map()
# ============================================================
section("5. 生成器管道")


def read_lines() -> Iterator[str]:
    """模拟从文件/网络逐行读，不一次性载入内存。"""
    for line in ["T001,1288.50", "T002,58.00", "T003,8999.00", "", "T005,15600.00"]:
        yield line


def parse(lines: Iterator[str]) -> Iterator[tuple[str, float]]:
    for line in lines:
        if not line.strip():
            continue
        parts = line.split(",")
        if len(parts) != 2:
            continue
        yield parts[0], float(parts[1])


def filter_big(pairs: Iterator[tuple[str, float]], threshold: float) -> Iterator[tuple[str, float]]:
    for txn_id, amount in pairs:
        if amount >= threshold:
            yield txn_id, amount


pipeline = filter_big(parse(read_lines()), threshold=1000)
print("大额交易：", list(pipeline))

# ============================================================
# 6. batch 生成器：调模型 API 时按批送，避免超大 payload
# ============================================================
section("6. 批处理生成器")


def batched(items: list[int], size: int) -> Iterator[list[int]]:
    for i in range(0, len(items), size):
        yield items[i : i + size]


data = list(range(1, 10))
for batch in batched(data, size=4):
    print("  批次：", batch)

# Python 3.12+ 标准库有 itertools.batched，可以替代上面这个自写版本
try:
    from itertools import batched as std_batched  # type: ignore[attr-defined]

    print("  标准库版本：", list(std_batched(data, 4)))
except ImportError:
    print("  （当前 Python 版本无 itertools.batched，用上面自写版本）")

print("\n✅ 示例 03 结束。")
print("👉 记住一句话：yield 是「暂停并交出一个值」，不是 return。")
