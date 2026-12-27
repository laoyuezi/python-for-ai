"""
示例 05 · L4 框架适配层（上）：装饰器与上下文管理器

为什么必须学：
    你后面会看到满屏的 @app.get、@tool、@pytest.fixture、@retry。
    这些全是装饰器。不理解装饰器，框架代码就是黑箱。

Java 对照：
    装饰器 ≈ 注解 + AOP 动态代理，但更轻 —— 它本质是「函数套函数」。

运行：python examples/05_decorator_context.py
"""

from __future__ import annotations

import asyncio
import functools
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager, suppress
from typing import Any, TypeVar

F = TypeVar("F", bound=Callable[..., Any])


def section(title: str) -> None:
    print(f"\n{'=' * 60}\n{title}\n{'=' * 60}")


# ============================================================
# 1. 前提：函数是一等公民
#    Java 8 有 lambda 和方法引用，但 Python 里函数可以随便传、随便返回
# ============================================================
section("1. 函数可以当参数传、当返回值返回")


def shout(text: str) -> str:
    return text.upper() + "!"


def apply_twice(func: Callable[[str], str], text: str) -> str:
    return func(func(text))


print(apply_twice(shout, "hello"))

# ============================================================
# 2. 最简装饰器：不改变原函数逻辑，附加行为
# ============================================================


def timer(func: F) -> F:
    """测量函数耗时。这就是 Spring AOP 里的 @Around。"""

    @functools.wraps(func)  # 保留原函数的名字和 docstring，必须加
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            cost = time.perf_counter() - start
            print(f"  [timer] {func.__name__} 耗时 {cost * 1000:.1f}ms")

    return wrapper  # type: ignore[return-value]


section("2. 计时装饰器")


@timer
def slow_task(n: int) -> int:
    """模拟耗时计算。"""
    time.sleep(0.05)
    return n * 2


print("结果：", slow_task(21))
print("函数名被保留了：", slow_task.__name__, "| docstring：", slow_task.__doc__)

# ============================================================
# 3. 带参数的装饰器：三层嵌套
#    这是最容易写错的地方。记住口诀：外面一层接参数，中间一层接函数，里面一层接调用
# ============================================================


def retry(
    times: int = 3,
    delay: float = 0.05,
    backoff: float = 2.0,
    exceptions: tuple[type[Exception], ...] = (Exception,),
) -> Callable[[F], F]:
    """失败重试。调模型 API 时必备 —— 429、超时、网络抖动都靠它兜。"""

    def decorator(func: F) -> F:
        @functools.wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            wait = delay
            last: Exception | None = None
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    last = e
                    print(f"  [retry] 第 {attempt}/{times} 次失败：{type(e).__name__}: {e}")
                    if attempt < times:
                        time.sleep(wait)
                        wait *= backoff
            assert last is not None
            print(f"  [retry] 已达最大重试次数，抛出最后一次异常")
            raise last

        return wrapper  # type: ignore[return-value]

    return decorator  # type: ignore[return-value]


section("3. 重试装饰器（指数退避）")

attempt_counter = {"n": 0}


@retry(times=3, delay=0.02, backoff=2.0, exceptions=(RuntimeError,))
def flaky_api_call() -> str:
    """前两次失败，第三次成功 —— 模拟限流恢复。"""
    attempt_counter["n"] += 1
    if attempt_counter["n"] < 3:
        raise RuntimeError("429 Too Many Requests")
    return "调用成功"


print("最终结果：", flaky_api_call())

# ============================================================
# 4. 上下文管理器：with 语句
#    对应 Java 的 try-with-resources
# ============================================================
section("4. 上下文管理器")


class Timer:
    """类写法：实现 __enter__ / __exit__"""

    def __init__(self, name: str) -> None:
        self.name = name

    def __enter__(self) -> "Timer":
        self.start = time.perf_counter()
        return self  # as 后面拿到的就是它

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        cost = time.perf_counter() - self.start
        status = "异常" if exc_type else "正常"
        print(f"  [Timer] {self.name} {status}结束，耗时 {cost * 1000:.1f}ms")
        # 返回 True 会吞掉异常，一般不这么干


with Timer("数据库查询"):
    time.sleep(0.03)


@contextmanager
def track_llm_call(model: str) -> Iterator[dict[str, Any]]:
    """生成器写法更常用，因为可以 yield 一个上下文对象出来用。"""
    ctx: dict[str, Any] = {"model": model, "tokens": 0}
    start = time.perf_counter()
    print(f"  [trace] 开始调用 {model}")
    try:
        yield ctx  # yield 之前 = 进入，yield 之后 = 退出
        ctx["ok"] = True
    except Exception as e:
        ctx["ok"] = False
        ctx["error"] = str(e)
        raise
    finally:
        ctx["cost_ms"] = (time.perf_counter() - start) * 1000
        print(f"  [trace] 结束：{ctx}")


section("5. 用 @contextmanager 追踪一次模型调用")

with track_llm_call("qwen-max") as call_ctx:
    time.sleep(0.02)
    call_ctx["tokens"] = 128

# ============================================================
# 6. suppress：预期内的异常，优雅忽略
# ============================================================
section("6. contextlib.suppress")

with suppress(FileNotFoundError):
    open("不存在的文件.txt", encoding="utf-8")
print("  文件不存在但没崩 —— 这就是 suppress 的用途")

# ============================================================
# 7. 异步版：给 async 函数加装饰器
# ============================================================


def async_retry(times: int = 2) -> Callable[[F], F]:
    def decorator(func: F) -> F:
        @functools.wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            last: Exception | None = None
            for attempt in range(1, times + 1):
                try:
                    return await func(*args, **kwargs)
                except Exception as e:
                    last = e
                    print(f"  [async_retry] 第 {attempt} 次失败：{e}")
                    if attempt < times:
                        await asyncio.sleep(0.01)
            assert last is not None
            raise last

        return wrapper  # type: ignore[return-value]

    return decorator  # type: ignore[return-value]


async def demo_async() -> None:
    calls = {"n": 0}

    @async_retry(times=3)
    async def async_call() -> str:
        calls["n"] += 1
        if calls["n"] < 2:
            raise TimeoutError("模型超时")
        return "异步重试成功"

    print(await async_call())


section("7. 异步函数的重试装饰器（注意 wrapper 里要 await）")
asyncio.run(demo_async())

print("\n✅ 示例 05 结束。")
print("👉 自查：为什么 @functools.wraps 必须加？（答：不加的话函数名会变成 wrapper，")
print("   pytest、FastAPI 注册路由、日志都会出问题）")
