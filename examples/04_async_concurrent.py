"""
示例 04 · L3 并发与流式层（下）：asyncio

为什么必须学：
    调模型 API 是典型 IO 密集场景。串行调 3 个模型要 1.5 秒，
    并发调只要 0.5 秒 —— 用户体感差 3 倍。

最重要的认知差异：
    Java 的异步 = 线程池 + 回调。
    Python 的 asyncio = 单线程事件循环 + 协程切换。
    所以：async 函数里绝对不能有阻塞调用，否则整个服务卡死。

运行：python examples/04_async_concurrent.py
"""

from __future__ import annotations

import asyncio
import time


def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


# ============================================================
# 1. 模拟一次模型调用
# ============================================================
MODELS = [("gpt-fast", 0.3), ("claude", 0.2), ("qwen", 0.4)]


async def call_model(name: str, latency: float) -> str:
    """await asyncio.sleep 会让出控制权，其他协程可以跑。

    对比：如果这里写 time.sleep(latency)，整个事件循环会阻塞，
    所有并发都会退化成串行。
    """
    await asyncio.sleep(latency)
    return f"{name}:完成"


# ============================================================
# 2. 串行 vs 并发
# ============================================================


async def demo_serial_vs_concurrent() -> None:
    section("2. 串行 vs 并发")

    t0 = time.perf_counter()
    serial_results = []
    for name, latency in MODELS:
        serial_results.append(await call_model(name, latency))
    serial_cost = time.perf_counter() - t0
    print(f"串行：{serial_results}  耗时 {serial_cost:.2f}s")

    t0 = time.perf_counter()
    concurrent_results = await asyncio.gather(
        *(call_model(name, latency) for name, latency in MODELS)
    )
    concurrent_cost = time.perf_counter() - t0
    print(f"并发：{list(concurrent_results)}  耗时 {concurrent_cost:.2f}s")
    print(f"提速比：{serial_cost / concurrent_cost:.1f}x")


# ============================================================
# 3. 异常处理：gather 默认一个失败就全挂
# ============================================================


async def unreliable(name: str) -> str:
    await asyncio.sleep(0.1)
    if name == "claude":
        raise RuntimeError("限流 429")
    return f"{name}:ok"


async def demo_error_handling() -> None:
    section("3. 异常处理策略")

    # 策略 A：默认行为 —— 第一个异常直接向上抛
    try:
        await asyncio.gather(unreliable("gpt-fast"), unreliable("claude"), unreliable("qwen"))
    except RuntimeError as e:
        print(f"A. 默认策略：整批失败 → {e}")

    # 策略 B：return_exceptions=True —— 谁失败谁带异常对象回来
    results = await asyncio.gather(
        unreliable("gpt-fast"),
        unreliable("claude"),
        unreliable("qwen"),
        return_exceptions=True,
    )
    print("B. 隔离策略：")
    for r in results:
        if isinstance(r, Exception):
            print(f"   ✗ 失败：{r}")
        else:
            print(f"   ✓ {r}")

    # 策略 C：asyncio.timeout 做整体超时（3.11+）
    try:
        async with asyncio.timeout(0.05):
            await asyncio.sleep(1)
    except TimeoutError:
        print("C. 超时策略：0.05 秒超时已生效")


# ============================================================
# 4. 信号量限流：防止把模型 API 打爆
#    真实项目里这个几乎是必备的
# ============================================================


async def demo_semaphore() -> None:
    section("4. 信号量限流（最多同时 2 个）")

    sem = asyncio.Semaphore(2)
    active = 0
    peak = 0

    async def limited_call(name: str) -> str:
        nonlocal active, peak
        async with sem:
            active += 1
            peak = max(peak, active)
            print(f"   {name} 开始，当前并发 {active}")
            await asyncio.sleep(0.15)
            active -= 1
            return name

    await asyncio.gather(*(limited_call(f"req{i}") for i in range(6)))
    print(f"峰值并发 = {peak}（应等于 2）")


# ============================================================
# 5. Task：真正的后台启动
#    create_task 立即开始排队，不等你 await
# ============================================================


async def demo_task() -> None:
    section("5. create_task 后台任务")

    t0 = time.perf_counter()

    # 依次 await = 串行
    # task 创建后立刻进入事件循环，两者并行
    task_a = asyncio.create_task(call_model("A", 0.3))
    task_b = asyncio.create_task(call_model("B", 0.3))
    print("两个任务已启动（这时它们已经在跑了）")

    results = await asyncio.gather(task_a, task_b)
    print(f"结果：{results}  耗时 {time.perf_counter() - t0:.2f}s（约等于单个耗时）")


# ============================================================
# 6. 阻塞函数放进异步：to_thread
#    Excel 读写、同步 SDK、本地文件大 IO —— 全走这里
# ============================================================


def blocking_io(x: int) -> int:
    """一个同步函数，比如老的 SDK 或者 pandas 操作。"""
    time.sleep(0.2)
    return x * 2


async def demo_to_thread() -> None:
    section("6. 把阻塞函数塞进异步（asyncio.to_thread）")

    t0 = time.perf_counter()
    # 不用 to_thread 的话，这 3 个会串行 0.6 秒并阻塞整个循环
    results = await asyncio.gather(*(asyncio.to_thread(blocking_io, i) for i in range(3)))
    print(f"结果 {results}  耗时 {time.perf_counter() - t0:.2f}s（约 0.2s，说明真并发了）")


# ============================================================
# 7. 生产者-消费者队列：流式处理 + 背压
# ============================================================


async def demo_queue() -> None:
    section("7. asyncio.Queue 生产者-消费者")

    q: asyncio.Queue[str] = asyncio.Queue(maxsize=2)  # maxsize 天然做背压

    async def producer() -> None:
        for i in range(5):
            await q.put(f"chunk{i}")
            print(f"   生产 {i}")
        await q.put("__DONE__")

    async def consumer() -> None:
        while True:
            item = await q.get()
            if item == "__DONE__":
                break
            await asyncio.sleep(0.05)
            print(f"     消费 {item}")
            q.task_done()

    await asyncio.gather(producer(), consumer())


# ============================================================
# 主入口
# ============================================================


async def main() -> None:
    await demo_serial_vs_concurrent()
    await demo_error_handling()
    await demo_semaphore()
    await demo_task()
    await demo_to_thread()
    await demo_queue()


if __name__ == "__main__":
    asyncio.run(main())
    print("\n✅ 示例 04 结束。")
    print("👉 自查：你能说清「asyncio 里为什么不能用 time.sleep」吗？")
