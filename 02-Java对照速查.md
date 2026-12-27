# Java → Python 对照速查表

> 用法：写代码卡住时直接翻这张表，不要回视频教程。
> 原则：**先查对照，再查文档。** 你 90% 的困惑都是「Java 里这样写，Python 怎么写」。

---

## 一、语法骨架

| 场景 | Java | Python |
|---|---|---|
| 变量声明 | `int a = 1;` | `a = 1` |
| 常量 | `final int A = 1;` | `A = 1`（全大写是约定，非强制） |
| 类型强转 | `(int) 3.7` | `int(3.7)` |
| 字符串插值 | `"hi " + name` | `f"hi {name}"` |
| 多行字符串 | `"""..."""`（Java 15+） | `"""..."""` |
| 布尔 | `true / false` | `True / False` |
| 空值 | `null` | `None` |
| 取反 | `!flag` | `not flag` |
| 逻辑运算 | `&& \|\| ` | `and` `or`（短路语义一致） |
| 整除 | `a / b`（整数除） | `a // b` |
| 幂 | `Math.pow(a,b)` | `a ** b` |
| 空语句 | `;` | `pass` |
| 代码块 | `{ }` | 缩进（4 空格） |
| 语句结束 | `;` | 换行 |

---

## 二、字符串

| 场景 | Java | Python |
|---|---|---|
| 长度 | `s.length()` | `len(s)` |
| 拼接 | `s1 + s2` | `s1 + s2` 或 `f"{s1}{s2}"` |
| 分割 | `s.split(",")` | `s.split(",")` |
| 连接 | `String.join(",", list)` | `",".join(list)` |
| 去除空白 | `s.trim()` | `s.strip()` |
| 替换 | `s.replace("a","b")` | `s.replace("a","b")` |
| 包含 | `s.contains("x")` | `"x" in s` |
| 正则匹配 | `s.matches(re)` | `re.fullmatch(re, s)` |
| 转小写 | `s.toLowerCase()` | `s.lower()` |
| 判断空 | `s.isEmpty() \|\| s == null` | `if not s`（None 和 "" 都算假） |
| 格式化数字 | `String.format("%.2f", d)` | `f"{d:.2f}"` |

**Python 特有的大杀器**：`s[::-1]` 反转，`s.startswith()` / `endswith()` 支持 tuple。

---

## 三、集合

| 场景 | Java | Python |
|---|---|---|
| 列表 | `new ArrayList<>()` | `[]` 或 `list()` |
| 追加 | `list.add(x)` | `list.append(x)` |
| 批量追加 | `list.addAll(other)` | `list.extend(other)` |
| 指定位置插入 | `list.add(0, x)` | `list.insert(0, x)` |
| 删除末尾 | `list.remove(size-1)` | `list.pop()` |
| 按值删除 | `list.remove(obj)` | `list.remove(x)`（不存在会抛异常） |
| 是否包含 | `list.contains(x)` | `x in list` |
| 索引 | `list.get(i)` | `list[i]`（负数从尾部数） |
| 长度 | `list.size()` | `len(list)` |
| 子列表 | `list.subList(1,3)` | `list[1:3]`（左闭右开） |
| 反转 | `Collections.reverse()` | `list[::-1]`（返回新列表） |
| 排序 | `Collections.sort()` | `sorted(list)` 或 `list.sort()` |
| 按 key 排序 | `list.sort(Comparator)` | `sorted(list, key=lambda x: x.age)` |
| 映射 | `map` | 字典 `{}` |
| 取值 | `map.get(k)`（null 安全） | `d.get(k)` |
| 取值带默认 | `map.getOrDefault(k, v)` | `d.get(k, v)` |
| 遍历键 | `map.keySet()` | `d.keys()` |
| 遍历键值 | `map.entrySet()` | `d.items()` |
| 判断 key | `map.containsKey(k)` | `k in d` |
| 集合 | `new HashSet<>()` | `set()` |
| 交并差 | `retainAll/addAll/removeAll` | `a & b` / `a \| b` / `a - b` |
| 不可变 | `List.of()` | `tuple`（`(1,2)`） |

**注意**：`{}` 是空 dict 不是空 set，空 set 必须写 `set()`。

---

## 四、函数与方法

| 场景 | Java | Python |
|---|---|---|
| 定义 | `public int add(int a, int b)` | `def add(a: int, b: int) -> int:` |
| 默认参数 | 方法重载 | `def f(a, b=10):` |
| 可变参数 | `f(String... args)` | `def f(*args):`（args 是 tuple） |
| 关键字参数 | 无 | `def f(**kwargs):` 或调用 `f(a=1)` |
| 多返回值 | 返回对象或 Map | `return a, b`（返回 tuple） |
| 匿名类 | `new Runnable(){...}` | `lambda x: x + 1`（只能单表达式） |
| 函数当参数 | `Function<T,R>` | 直接传函数名 `map(func, list)` |
| 可变默认值 | 每次 new | ⚠️ **`def f(a=[])` 所有调用共享同一列表，必须用 `None` 兜底** |
| 方法重载 | 支持 | **不支持**，靠默认参数或 `*args` 模拟 |

---

## 五、类与对象

| 场景 | Java | Python |
|---|---|---|
| 定义类 | `class User { }` | `class User:` |
| 构造器 | `public User(String n)` | `def __init__(self, n):` |
| this | `this.name` | `self.name`（**必须显式写参数**） |
| 普通字段 | `private String name;` | 直接在 `__init__` 里 `self.name = n` |
| 访问修饰符 | `private/public/protected` | **没有**，靠 `_name`（约定）和 `__name`（名称改写） |
| 继承 | `extends A` | `class B(A):` |
| 调父类 | `super.method()` | `super().method()` |
| 接口 | `interface` + `implements` | `Protocol`（隐式实现，不用声明） |
| toString | `@Override toString()` | `def __repr__(self):` |
| equals | `@Override equals()` | `def __eq__(self, other):` |
| 静态方法 | `static` | `@staticmethod` |
| 类方法 | 无 | `@classmethod`（第一个参数是 cls） |
| 抽象类 | `abstract class` | `ABC` + `@abstractmethod` |
| 数据类 | Lombok `@Data` | `@dataclass` 或 `BaseModel` |
| 枚举 | `enum Color { }` | `Enum` 或 `Literal["a","b"]` |
| 内部类 | 支持 | 支持但不常用 |
| 泛型类 | `class Box<T>` | `class Box(Generic[T]):` |

---

## 六、异常

| 场景 | Java | Python |
|---|---|---|
| 抛异常 | `throw new X()` | `raise X()` |
| 捕获 | `catch (X e)` | `except X as e:` |
| 捕获多个 | `catch (A \| B e)` | `except (A, B) as e:` |
| 全部捕获 | `catch (Exception e)` | `except Exception as e:`（**别裸 `except:`**） |
| 无异常时 | 无 | `else:` 块 |
| 一定执行 | `finally` | `finally` |
| 异常链 | `new X(msg, cause)` | `raise X() from e` |
| 检查型异常 | 有（必须声明） | **没有**，全是不检查异常 |
| 自定义 | `extends RuntimeException` | `class MyError(Exception):` |

---

## 七、并发

| 场景 | Java | Python |
|---|---|---|
| 线程 | `new Thread(r).start()` | `threading.Thread(target=f).start()` |
| 线程池 | `ExecutorService` | `ThreadPoolExecutor` |
| 异步 | `CompletableFuture.supplyAsync` | `asyncio.create_task(coro())` |
| 定义异步方法 | 普通方法 | `async def f():` |
| 等待异步结果 | `future.get()` | `await coro` |
| 并行等待多个 | `allOf(...).join()` | `await asyncio.gather(*tasks)` |
| 任一完成 | `anyOf(...)` | `await asyncio.wait(..., return_when=FIRST_COMPLETED)` |
| 休眠 | `Thread.sleep(1000)` | `await asyncio.sleep(1)`（**async 里不能用 time.sleep**） |
| 信号量 | `new Semaphore(n)` | `asyncio.Semaphore(n)` |
| 锁 | `ReentrantLock` | `threading.Lock` / `asyncio.Lock` |
| 队列 | `BlockingQueue` | `queue.Queue` / `asyncio.Queue` |
| 阻塞函数放异步里 | 无此问题 | `await asyncio.to_thread(func, args)` |

**最大认知差异**：Java 的异步是「线程池 + 回调/Future」，Python 的 asyncio 是「单线程事件循环 + 协程切换」。**asyncio 里不要写任何阻塞调用**，否则整个服务卡住。

---

## 八、流/生成器

| 场景 | Java | Python |
|---|---|---|
| 流式处理 | `stream().map().filter()` | 生成器 / 生成器表达式 |
| 惰性求值 | Stream 是惰性 | 生成器是惰性 |
| 定义 | 无直接对应 | `def gen(): yield x` |
| 取前 N 个 | `limit(n)` | `itertools.islice(gen, n)` |
| 收集 | `collect(toList())` | `list(gen)` |
| 无限序列 | `Stream.iterate` | `while True: yield` |

---

## 九、工程工具

| 场景 | Java | Python |
|---|---|---|
| 依赖管理 | Maven `pom.xml` | `pyproject.toml` + `uv` |
| 依赖安装 | `mvn install` | `uv pip install -r` / `uv sync` |
| 虚拟环境 | 无需（全局 + 隔离靠 Maven） | `uv venv`（每个项目独立 site-packages） |
| 运行 | `java -jar x.jar` | `python main.py` / `uv run python -m 包名` |
| 单测 | JUnit | `pytest` |
| 断言 | `assertEquals(a,b)` | `assert a == b` |
| 测试前置 | `@BeforeEach` | `@pytest.fixture` |
| 参数化测试 | `@ParameterizedTest` | `@pytest.mark.parametrize` |
| 静态检查 | 编译器 + SpotBugs | `mypy` / `pyright` |
| 代码格式 | Checkstyle / Spotless | `ruff format` |
| 日志 | SLF4J + Logback | 标准库 `logging` |
| Web 框架 | Spring Boot | FastAPI |
| ORM | MyBatis / JPA | SQLAlchemy / 原生 SQL |
| 配置 | `application.yml` | `.env` + `pydantic-settings` |

---

## 十、十秒判断法则

拿到一段陌生 Python 代码，用这四条快速读懂：

1. **看缩进层级** = 看 Java 的花括号
2. **看 `def` 和 `class`** = 看方法边界
3. **看 `self.`** = 这是实例字段
4. **看 import 区** = 立刻知道它依赖什么框架（看到 `pydantic` 就是有校验，看到 `asyncio` 就是异步，看到 `@app.get` 就是 FastAPI）
