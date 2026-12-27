# Python for AI · 面向 Java 后端的转型学习系统

> 目标不是「学会 Python」，而是「用最少的 Python 撑起 AI 应用开发」。
> 写给有 Java 底子、想转 AI 应用 / AI Agent 开发的工程师。

**在线刷题：** https://laoyuezi.github.io/python-for-ai/

网页版零依赖，手机、平板、电脑都能开，进度存在浏览器本地。

---

## 这个仓库有什么

两部分，一个负责「知道自己该学什么」，一个负责「验证自己真的学会了」。

| 部分 | 内容 | 入口 |
|---|---|---|
| **网页学习系统** | 6 层知识体系 / 26 个章节 / 150 道测验题，每章学完立刻测验，答完即出解析 | `docs/` → 在线地址 |
| **可运行代码包** | 7 个渐进式示例 + 3 关闯关任务 + 完整参考答案 + 48 个 pytest 用例 | `examples/`、`exercises/` |
| **三份主文档** | 知识地图、Java 对照速查、18 个必踩坑清单 | `01`–`03` |

---

## 六层知识体系

从最表面的语法一路走到能跑起来的服务。顺序不是教材顺序，而是**「在 AI 项目里最先卡住你的地方」**。

| 层 | 名称 | 内容 | 章 / 题 |
|---|---|---|---|
| **B** | **基础层** | 变量与类型、运算符、缩进与分支、循环、函数、类、标准库、文件 IO | 8 / 48 |
| L0 | 生存层 | 数据结构、推导式、默认参数陷阱、字符串切片 | 4 / 21 |
| L1 | 工程层 | 模块与 import、虚拟环境、异常与日志 | 3 / 16 |
| L2 | **类型层**（最值钱） | 类型注解、dataclass vs Pydantic、JSON Schema、模型输出三道防线 | 4 / 24 |
| L3 | **并发层**（需重学） | 生成器流式、asyncio、并发限流 | 3 / 18 |
| L4 | 框架层 | 装饰器、上下文管理器、OOP、FastAPI + pytest | 4 / 23 |

**如果你只有时间学一层，学 L2。** AI 应用开发的核心工作已经变成「约束一个不确定的模型输出」，这件事在 Python 里的统一答案就是类型注解 + Pydantic。用 Java 的话说：Pydantic ≈ Jackson + Bean Validation + Lombok 三合一。

**如果你 Java 并发很自信，别跳过 L3。** 生成器和 asyncio 的心智模型跟 Stream、线程池完全不同，这是唯一需要真正重学的两块。

---

## 网页系统怎么用

- 首页按层级列出全部章节，**每章读完点「开始测验」**，5–6 题，一题一屏
- 选完立刻揭晓对错 + 解析，答错的题自动进错题本
- **≥80% 算通过**，没过会引导你回去读解析再测一次
- 进度、成绩、错题全部存在 `localStorage`，关掉再开会接着走
- 快捷键：`1`–`4` 选项，`Enter` 下一题；手机端侧栏收成抽屉

进度跟浏览器绑定，换设备不互通。想同步就注册个账号自己改，那是另一个话题了。

---

## 目录结构

```
python-for-ai/
├── docs/                          ← GitHub Pages 站点
│   ├── index.html                 ← 页面骨架
│   ├── .nojekyll
│   └── assets/
│       ├── app.css                ← 样式
│       ├── data.js                ← 题库数据（26 章 / 150 题）
│       └── app.js                 ← 渲染、路由、计分、持久化
├── 01-知识地图.md                  ← 六层体系 + 验收标准 + 不用学的清单
├── 02-Java对照速查.md              ← 十类 Java → Python 对照，写代码时当卡片查
├── 03-踩坑清单.md                  ← 18 个 Java 程序员必踩的坑，每条含错误写法/原因/正确写法
├── examples/                      ← 7 个可直接运行的示例
│   ├── 01_basics.py
│   ├── 02_typed_pydantic.py
│   ├── 03_generator_stream.py
│   ├── 04_async_concurrent.py
│   ├── 05_decorator_context.py
│   ├── 06_fastapi_service.py
│   ├── 07_min_agent_loop.py
│   ├── risk_schema.py             ← 信用卡风控审批的 Pydantic 模型（真实业务形状）
│   └── test_risk_schema.py
├── exercises/                     ← 三关闯关任务
│   ├── 关卡1-数据处理.md
│   ├── 关卡2-结构化输出.md
│   ├── 关卡3-迷你服务.md
│   └── solutions/
├── conftest.py
└── pyproject.toml
```

**想加章节 / 加题？** 只改 `docs/assets/data.js`，往 `CHAPTERS` 数组里追加一个对象即可，页面会自动生成对应的导航、路由和统计。题型结构见该文件顶部的注释。

---

## 14 天执行表

> 表里 D1 直接进 L0。如果你连 Python 长什么样都还不清楚，先用一天把 B 基础层的 8 章过一遍，再按这张表走。

| 日期 | 内容 | 对应文件 | 当天验收 |
|---|---|---|---|
| D1 | 读知识地图，建环境，跑通 01 | `01-知识地图.md`、`examples/01` | 能自己写出 dict 推导式 |
| D2 | 类型注解 + dataclass | `examples/02` 前半 | 能给函数写完整注解 |
| D3 | **Pydantic + 第一次调 LLM API** | `examples/02` 后半 | 能解析模型的 JSON 返回 |
| D4 | 跑通关卡 1 | `exercises/关卡1` | 不看答案完成 |
| D5 | 生成器与流式输出 | `examples/03` | 能写出手写生成器 |
| D6 | asyncio 并发 | `examples/04` | 能并发请求 3 个接口 |
| D7 | **周检：重写关卡 1** | — | 不用查资料 |
| D8 | 装饰器 + with | `examples/05` | 能写带参数的重试装饰器 |
| D9 | 异常体系 + 日志 | `03-踩坑清单.md` | 能设计分层异常 |
| D10 | 跑通关卡 2 | `exercises/关卡2` | 不看答案完成 |
| D11 | FastAPI + SSE | `examples/06` | 能用 curl 看到逐字返回 |
| D12 | pytest 单测 | `examples/test_risk_schema.py` | 能写 fixture |
| D13 | 手写 Agent 循环 | `examples/07` | 能讲清 ReAct 的每一步 |
| D14 | 跑通关卡 3 + 复盘 | `exercises/关卡3` | 交付一个能跑的迷你服务 |

每天 1.5–2 小时。只有周末能投入的话，把表里每 2 天合并成 1 天，总周期约 7 周。

**核心原则：不要「先把 Python 学完再学 AI」。** 这两件事必须并行，第 3 天就要开始碰 LLM API。

---

## 本地跑起来

### 只网页

```bash
git clone https://github.com/laoyuezi/python-for-ai.git
cd python-for-ai/docs
python -m http.server 8000
# 打开 http://localhost:8000
```

也可以直接双击 `docs/index.html`——全部是原生 script，不走 ES module，所以 `file://` 协议下也能正常跑。

### 跑代码示例

```bash
# Python 3.11+ 即可
python -m venv .venv
# Windows
.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install fastapi uvicorn pydantic httpx pytest
```

验证：

```bash
pytest -q                    # 48 个用例应全绿
python examples/07_min_agent_loop.py
uvicorn examples.06_fastapi_service:app --reload
```

> PowerShell 报「禁止运行脚本」时，执行一次 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`。

---

## 三条硬性验收标准

学完这套，你必须在**不看资料**的情况下做到：

1. **能写**：一个调用 LLM API、流式输出、用 Pydantic 校验返回结构的脚本
2. **能改**：拿到一个陌生的开源 Python 项目，看懂它的目录结构和 import 关系
3. **能测**：给上面的脚本写 3 个 pytest 用例，跑通

达不到这三条，就别急着投简历——面试一问就露。

---

## 和你 Java 经验的映射

| 你已经会的 | 在 Python 里对应什么 | 迁移难度 |
|---|---|---|
| Maven / pom.xml | uv / pyproject.toml | 低 |
| Spring Boot 分层架构 | FastAPI + 依赖注入（Pydantic 当 DTO） | 低 |
| Lombok @Data | dataclass / Pydantic BaseModel | 极低 |
| JUnit | pytest | 极低 |
| CompletableFuture | asyncio.Task / gather | 中 |
| Stream 流式处理 | 生成器 yield | 中 |
| 注解 + AOP | 装饰器 | 中 |
| try-with-resources | with 上下文管理器 | 极低 |
| 编译期类型检查 | mypy / pyright（可选但强烈建议） | 低 |
| 接口 + 实现类 | 鸭子类型 / Protocol（不需要显式声明） | 中（思维要转） |

**结论：真正要重新学的只有 asyncio 和生成器这两块。** 其余都是换语法。

---

## License

MIT
