/* ============================================================
   数据层：18 个章节，按 L0–L4 五层组织
   每个章节包含：知识点、示例代码、Java 对照、5–6 道测验题
   ============================================================ */
const LEVELS = [
  {id:0, code:"L0", name:"生存层", color:"#64748b", soft:"#eef1f5", desc:"语法骨架、数据结构、函数 —— 有 Java 底子 3 天能过",
   why:"这一层不用系统学。你 5 年的编程经验足够支撑理解，只需要把「Java 这样写，Python 怎么写」对齐一遍。"},
  {id:1, code:"L1", name:"工程层", color:"#0891b2", soft:"#e5f6fa", desc:"模块导入、虚拟环境、异常、日志 —— 装不下这些就装不下 AI 依赖",
   why:"AI 项目的依赖地狱比 Java 更严重。不会管虚拟环境，你第一天就会卡死在 ModuleNotFoundError 上。"},
  {id:2, code:"L2", name:"类型层", color:"#7c3aed", soft:"#f2ecfe", desc:"类型注解、dataclass、Pydantic —— 整包最值钱的一层",
   why:"AI 开发的核心工作变成「约束一个不确定的模型输出」。在 Python 里，这件事的统一答案就是类型注解 + Pydantic。用 Java 的话说：Pydantic 就是 Jackson + Bean Validation + Lombok 三合一。"},
  {id:3, code:"L3", name:"并发层", color:"#ea580c", soft:"#fdf0e7", desc:"生成器、asyncio、限流 —— 唯一需要真正重新学的两块",
   why:"流式输出靠生成器，并发调用靠 asyncio。这两块在 Java 里的对应物（Stream、线程池）心智模型完全不同，必须重新建立。"},
  {id:4, code:"L4", name:"框架层", color:"#059669", soft:"#e6f6f0", desc:"装饰器、with、FastAPI、pytest —— 有 Spring 经验概念全是熟的",
   why:"你后面会看到满屏的 @app.get、@tool、@pytest.fixture。它们全是装饰器。不理解装饰器，框架代码就是黑箱。"}
];

const CHAPTERS = [
/* ===== L0 生存层 ===== */
{
  id:"L0.1", level:0, title:"数据结构：list / dict / tuple / set", minutes:15,
  intro:"Python 世界里最重要的数据结构是 list[dict]。JSON 进来是它，模型返回是它，配置也是它。这一章先把这四种容器的手感建立起来。",
  points:[
    "<b>dict 是绝对中心</b>：真实项目里 90% 的数据逻辑都在操作 dict，而不是像 Java 那样到处是 POJO。",
    "<b>b = a 只是贴标签</b>：改 b 会改 a。要真复制得用 a.copy() 或 copy.deepcopy()。",
    "<b>{} 是空字典</b>，空集合必须写 set()，这是个高频低级错误。",
    "<b>除法有讲究</b>：7/2 永远是 3.5；7//2 才是 3；-7//2 是 -4（向下取整，和 Java 的截断不同）。"
  ],
  code:"d = {\"a\": 1, \"b\": 2}\nprint(d.get(\"c\"))          # None，不报错\nprint(d.get(\"c\", 0))       # 0，带默认值\nprint(d[\"c\"])              # KeyError！\n\na = [1, 2, 3]\nb = a\nb.append(4)\nprint(len(a))               # 4，因为 a 和 b 是同一个对象\n\nprint(7 / 2, 7 // 2, -7 // 2)   # 3.5  3  -4",
  javaNote:"Java 的 <b>HashMap</b> 对应 dict，但 dict 没有泛型约束，结构靠类型注解补（见 L2）。<b>ArrayList</b> 对应 list。<b>注意 dict 的 d[k] 会抛 KeyError，而 Java 的 map.get(k) 返回 null</b> —— 这是两边最容易踩反的地方。",
  quiz:[
    {q:"下面这段代码输出什么？", code:"d = {\"a\": 1}\nprint(d[\"b\"])",
     options:["None","KeyError","0","空字符串"], answer:1,
     explain:"dict 用中括号取值时，键不存在会直接抛 <b>KeyError</b>。要安全取值必须用 <code>d.get(\"b\")</code>，它返回 None 而不报错。这和 Java 的 <code>map.get()</code> 返回 null 完全相反，是 Java 程序员最高频的踩坑点。"},
    {q:"列印 len(a) 的结果是什么？", code:"a = [1, 2, 3]\nb = a\nb.append(4)\nprint(len(a))",
     options:["3","4","报错","0"], answer:1,
     explain:"<code>b = a</code> 只是给同一个对象多贴了一个标签，不是复制。改 b 就是改 a。要真正复制得用 <code>b = a.copy()</code> 或 <code>b = a[:]</code>；嵌套结构要用 <code>copy.deepcopy()</code>。"},
    {q:"哪一行创建的是一个空集合？",
     options:["{}","set()","[]","()"], answer:1,
     explain:"<code>{}</code> 是空字典（dict），不是空集合。<code>[]</code> 是空列表，<code>()</code> 是空元组。空集合只能用 <code>set()</code>。"},
    {q:"下面哪种写法会报错？", code:"t = (1, 2, 3)\nt[0] = 9",
     options:["正常执行，t 变成 (9,2,3)","TypeError","IndexError","静默失败，t 不变"], answer:1,
     explain:"tuple 是不可变的，赋值会抛 <b>TypeError: 'tuple' object does not support item assignment</b>。tuple 的用途就是「不可变」，当你要保证数据不被改动、或者要把它当 dict 的键时用它。可变版本用 list。"},
    {q:"这段代码输出什么？", code:"print(7 // 2, 7 / 2)",
     options:["3  3.5","3.5  3.5","3  3","3.5  3"], answer:0,
     explain:"<code>/</code> 永远是浮点除法，结果是 3.5；<code>//</code> 是整除，结果是 3。这点和 Java 不同 —— Java 里两个 int 相除 <code>7/2</code> 得到 3。"},
    {q:"print(-7 // 2) 的结果是？",
     options:["-3","-4","-3.5","3"], answer:1,
     explain:"Python 的 <code>//</code> 是<b>向下取整（floor）</b>，不是向零截断。-3.5 向下取整是 -4。而 Java 的 <code>-7/2</code> 是 -3（向零截断）。算分页、算 batch 数量时这个差异会让循环次数直接算错。"}
  ]
},
{
  id:"L0.2", level:0, title:"推导式与解包", minutes:15,
  intro:"推导式是 Python 里最常用的写法，等价于 Java 的 stream().filter().map()，但短得多。解包则是 Python 独有的语法糖。",
  points:[
    "<b>列表推导式</b> <code>[f(x) for x in a if cond]</code> 是 Python 的日常写法，比手写 for 循环更常见。",
    "<b>生成器表达式</b> <code>(x for x in a)</code> 用圆括号，不占内存，用到才算。",
    "<b>星号解包</b> <code>a, *rest = lst</code> 里 rest 拿到的是 list，不是 tuple。",
    "<b>交换变量</b> <code>a, b = b, a</code> 一行搞定，不需要临时变量。"
  ],
  code:"nums = [1, 2, 3, 4, 5]\n\n# 过滤 + 映射，等价于 Java 的 stream().filter().map().collect()\nevens = [x * 2 for x in nums if x % 2 == 0]\nprint(evens)                 # [4, 8]\n\n# 字典推导式\nprices = {\"a\": 100, \"b\": 200}\nprint({k: v * 2 for k, v in prices.items()})   # {\"a\": 200, \"b\": 400}\n\n# 星号解包\nfirst, *rest = [1, 2, 3, 4]\nprint(first, rest)           # 1  [2, 3, 4]",
  javaNote:"对应 Java 的 <b>Stream API</b>：<code>list.stream().filter(...).map(...).collect(toList())</code>。区别是 Python 的推导式是**急求值**（立刻算完），而生成器表达式和 Java 的 Stream 一样是惰性的。",
  quiz:[
    {q:"这段代码输出什么？", code:"nums = [1, 2, 3, 4, 5]\nprint([x * 2 for x in nums if x % 2 == 0])",
     options:["[2, 4, 6, 8, 10]","[4, 8]","[2, 4]","[4, 8, 10]"], answer:1,
     explain:"先过滤出偶数 <code>[2, 4]</code>，再每个乘 2 得到 <code>[4, 8]</code>。理解顺序很关键：<b>if 先作用，表达式后作用</b>。"},
    {q:"这段代码输出什么？", code:"a, *rest = [1, 2, 3, 4]\nprint(rest)",
     options:["[2, 3, 4]","(2, 3, 4)","2, 3, 4","报错"], answer:0,
     explain:"星号解包出来的 <code>rest</code> 是 <b>list</b>，不是 tuple。这一点容易记错 —— 虽然解包源可以是 tuple。"},
    {q:"print((x * 2 for x in range(3))) 返回什么？",
     options:["[0, 2, 4]","生成器对象","(0, 2, 4)","range(3)"], answer:1,
     explain:"圆括号包裹的是<b>生成器表达式</b>，返回一个生成器对象，此时还没计算任何东西。要用 <code>list(...)</code> 才会真正求值。这是 L2 流式输出的基础。"},
    {q:"这段代码输出什么？", code:"x, y = 1, 2\nx, y = y, x\nprint(x, y)",
     options:["1 2","2 1","报错","(2, 1)"], answer:1,
     explain:"右边 <code>y, x</code> 先被打包成元组 (2, 1)，再解包给左边，所以完成了交换。Java 里做同样的事需要临时变量。"},
    {q:"字典推导式的结果是？", code:"d = {k: v * 2 for k, v in {\"a\": 1, \"b\": 2}.items()}\nprint(d)",
     options:["{\"a\": 1, \"b\": 2}","{\"a\": 2, \"b\": 4}","{\"a\": 11}","报错"], answer:1,
     explain:"<code>items()</code> 同时遍历键和值，每个 value 乘 2。这是把 dict 变换成新 dict 的标准写法。"}
  ]
},
{
  id:"L0.3", level:0, title:"函数：默认参数的隐形陷阱", minutes:18,
  intro:"Java 有方法重载，Python 没有，靠默认参数和 *args/**kwargs 代替。但默认参数里藏着一个所有人都踩过的坑。",
  points:[
    "<b>可变默认参数只在定义时求值一次</b>：<code>def f(a=[])</code> 会让所有调用共享同一个列表。必须写 <code>a=None</code> 再在函数体里初始化。",
    "<b>*args 拿到的是 tuple</b>，<b>**kwargs 拿到的是 dict</b>。",
    "<b>没写 return 就返回 None</b>，不会像 Java 那样必须声明返回值。",
    "<b>函数内赋值不会改外部变量</b>：要改全局得用 global（但基本别用）。"
  ],
  code:"# 错误写法：所有调用共享同一个列表\n\ndef bad(item, items=[]):\n    items.append(item)\n    return items\n\nbad(\"a\")     # [\"a\"]\nbad(\"b\")     # [\"a\", \"b\"]  ← 不是 [\"b\"]！\n\n# 正确写法\n\ndef good(item, items=None):\n    if items is None:\n        items = []\n    items.append(item)\n    return items",
  javaNote:"Java 的方法参数每次调用都是新的，所以这个坑对 Java 程序员完全反直觉。你在写 Agent 的 <code>history=[]</code> 做对话历史时，会直接导致所有会话串味。",
  quiz:[
    {q:"这段代码第二次调用打印什么？", code:"def f(x, lst=[]):\n    lst.append(x)\n    return lst\n\nf(1)\nprint(f(2))",
     options:["[2]","[1, 2]","[1]","报错"], answer:1,
     explain:"默认值 <code>[]</code> 在<b>函数定义时求值一次</b>，之后所有调用共享同一个列表对象。第一次 append 了 1，第二次就变成 [1, 2]。正确写法是 <code>lst=None</code> 然后在函数里判断并新建。"},
    {q:"这段代码输出什么？", code:"def f(a, b=2, *args, **kwargs):\n    print(a, b, args, kwargs)\n\nf(1, 3, 4, 5, k=6)",
     options:["1 3 (4, 5) {'k': 6}","1 3 [4, 5] {'k': 6}","1 2 (3, 4, 5) {'k': 6}","报错"], answer:0,
     explain:"位置参数 1 给 a，3 给 b，多余的 <code>4, 5</code> 被 <code>*args</code> 收成 <b>tuple</b>，关键字参数 <code>k=6</code> 被 <code>**kwargs</code> 收成 <b>dict</b>。"},
    {q:"没有写 return 的函数返回什么？",
     options:["None","0","报错","undefined"], answer:0,
     explain:"Python 函数默认返回 <code>None</code>，对应 Java 的 null。所以「有没有返回值」这件事在静态检查里看不出来，只能靠类型注解 <code>-> None</code> 声明。"},
    {q:"这段代码打印什么？", code:"x = 1\ndef f():\n    x = 2\n\nf()\nprint(x)",
     options:["1","2","报错","None"], answer:0,
     explain:"函数内部的 <code>x = 2</code> 创建的是<b>局部变量</b>，不影响外部的 x。要在函数内改全局变量必须用 <code>global x</code> 声明，但生产代码里基本不该这么做 —— 用参数和返回值更清晰。"},
    {q:"下面哪种调用是合法的？", code:"def add(a, b):\n    return a + b",
     options:["add(b=1, a=2)","add(1)","add(1, 2, 3)","add(a=1)"], answer:0,
     explain:"Python 支持<b>关键字参数</b>，调用顺序可以打乱。<code>add(1)</code> 缺 b 会报 TypeError；<code>add(1,2,3)</code> 多了参数也报错（除非函数有 *args）。"}
  ]
},
{
  id:"L0.4", level:0, title:"字符串、切片与格式化", minutes:12,
  intro:"切片是 Java 完全没有的语法糖，用得极多。字符串格式化统一用 f-string，别再拼 + 号。",
  points:[
    "<b>切片是左闭右开</b>：<code>s[1:4]</code> 取索引 1、2、3，不含 4，和 Java 的 subList 一致。",
    "<b>负索引从尾部数</b>：<code>s[-1]</code> 是最后一个字符，<code>s[::-1]</code> 反转整个字符串。",
    "<b>f-string 是唯一推荐的格式化方式</b>：<code>f\"{amount:,.2f}\"</code> 一行搞定千分位和两位小数。",
    "<b>索引越界会抛 IndexError</b>，但切片越界不会报错，会静默截断到边界。"
  ],
  code:"s = \"abcdef\"\nprint(s[1:4])      # bcd，左闭右开\nprint(s[::-1])     # fedcba，反转\nprint(s[-2:])      # ef，最后两个\n\nprint(\"-\".join([\"a\", \"b\", \"c\"]))   # a-b-c\nprint(\"a,b,c\".split(\",\"))          # [\"a\", \"b\", \"c\"]\n\namount = 15600.5\nprint(f\"{amount:,.2f} 元\")           # 15,600.50 元",
  javaNote:"<code>s.length()</code> → <code>len(s)</code>；<code>String.join</code> → <code>\"-\".join(list)</code>（注意是<b>分隔符在前</b>）；<code>s.trim()</code> → <code>s.strip()</code>。Java 的 <code>String.format(\"%,.2f\", d)</code> 对应 <code>f\"{d:,.2f}\"</code>。",
  quiz:[
    {q:"print(s[1:4]) 输出什么？", code:"s = \"abcdef\"\nprint(s[1:4])",
     options:["bcd","bcde","abcd","bcd e"], answer:0,
     explain:"切片是左闭右开，取索引 1(b)、2(c)、3(d)，不包含索引 4(e)。这个规则和 Java 的 <code>substring(1, 4)</code> 完全一致，不容易搞错。"},
    {q:"print(s[::-1]) 的作用是？", code:"s = \"abcdef\"\nprint(s[::-1])",
     options:["原样输出 abcdef","反转输出 fedcba","取偶数位","报错"], answer:1,
     explain:"三个参数是 <code>[start:stop:step]</code>，省略 start 和 stop、step 为 -1，就是从尾到头全部取一遍，即反转。这是 Python 里反转序列最短的写法。"},
    {q:"print(\"-\".join([\"a\", \"b\", \"c\"])) 输出什么？",
     options:["a-b-c","-a-b-c-","['a-b-c']","报错"], answer:0,
     explain:"<code>join</code> 是<b>分隔符调用</b>，把列表元素用分隔符连起来。参数必须是字符串列表，混入数字会抛 TypeError。"},
    {q:"print(f\"{x:.2f}\") 输出什么？", code:"x = 3.14159\nprint(f\"{x:.2f}\")",
     options:["3.14","3.14159","3.1","3"], answer:0,
     explain:"<code>.2f</code> 表示保留两位小数的定点格式，会四舍五入。加上逗号 <code>f\"{x:,.2f}\"</code> 还能输出千分位，处理金额时非常常用。"},
    {q:"下面哪一行会抛异常？", code:"a = [1, 2, 3]",
     options:["a[5]","a[1:5]","a[-1]","a[:]"], answer:0,
     explain:"单个索引越界会抛 <b>IndexError</b>，但<b>切片越界是安全的</b>，会自动截断到边界，<code>a[1:5]</code> 返回 [2, 3]。这个差异在处理不定长数据时很有用。"}
  ]
},

/* ===== L1 工程层 ===== */
{
  id:"L1.1", level:1, title:"模块、包与 import 机制", minutes:15,
  intro:"Python 的 import 比 Java 的 package 乱得多，是新人第一天就卡住的地方。搞清这四条，后面省掉大量时间。",
  points:[
    "<b>一个 .py 就是一个模块</b>，一个含 <b>__init__.py</b> 的目录才是包。这和 Java 一个文件一个 public class 的思路不同。",
    "<b>模块只加载一次</b>：第二次 import 直接用缓存（存在 sys.modules 里），不会重复执行。",
    "<b>入口脚本不要用相对导入</b>：直接 <code>python main.py</code> 时 <code>from .utils import x</code> 会报 attempted relative import。",
    "<b>永远在项目根目录执行</b>，用 <code>python -m 包名.模块</code> 的方式跑，能避开绝大多数路径问题。"
  ],
  code:"# 目录结构\n# proj/\n#   src/\n#     myapp/\n#       __init__.py\n#       main.py\n#       utils.py\n\n# main.py 里正确和错误的写法\nfrom utils import foo         # 直接 python main.py 时能跑，但 fragile\nfrom .utils import foo        # 直接运行 main.py 会报 attempted relative import\n\n# 推荐做法：在 proj 目录下\n# python -m src.myapp.main",
  javaNote:"Java 的 <code>package</code> + <code>import</code> 由编译器和 classpath 保证，路径不对编译就过不了。Python 是<b>运行时找路径</b>，<code>sys.path</code> 里有什么就能 import 什么，所以更容易出「昨天能跑今天不能跑」的问题。",
  quiz:[
    {q:"if __name__ == \"__main__\": 这个判断的作用是？",
     options:["定义程序入口函数","只有直接运行该文件时才执行其中的代码","每次导入时都执行","声明一个主类"], answer:1,
     explain:"直接运行文件时 <code>__name__</code> 的值是 <code>\"__main__\"</code>；被其他文件 import 时它的值变成模块名，判断不成立。所以这块代码只在「作为脚本启动」时执行，等价于 Java 的 main 方法。"},
    {q:"一个目录要被当作包来导入，传统上必须包含哪个文件？",
     options:["__init__.py","main.py","setup.py","index.py"], answer:0,
     explain:"<code>__init__.py</code> 标记这个目录是包，导入包时会执行它（通常为空）。Python 3.3+ 支持隐式命名空间包可以省略，但工程上仍然建议显式加上。"},
    {q:"这段代码会打印几次 loaded？", code:"# utils.py\nprint(\"loaded\")\n\n# main.py\nimport utils\nimport utils\nimport utils",
     options:["1 次","3 次","0 次","报错"], answer:0,
     explain:"模块第一次被 import 时执行并缓存到 <code>sys.modules</code>，后续 import 直接返回缓存对象，<b>不会重复执行模块代码</b>。所以模块级的 print 只出现一次，全局变量也只初始化一次。"},
    {q:"在 src/myapp 目录里直接执行 python main.py，而 main.py 里写了 from .utils import foo，会发生什么？",
     options:["正常运行","报 ImportError: attempted relative import with no known parent package","静默返回 None","自动修正路径"], answer:1,
     explain:"相对导入需要知道「当前包是谁」，直接运行脚本时它不属于任何包，所以会失败。解决办法是回到项目根目录用 <code>python -m src.myapp.main</code> 启动。"},
    {q:"这三种写法里，最不容易出环境问题的是？",
     options:["python main.py（在子目录里）","python -m 包名.模块（在项目根目录）","IDE 里点运行按钮","双击 py 文件"], answer:1,
     explain:"<code>-m</code> 方式会把当前目录加入 sys.path 并按包路径解析模块，是最可控的启动方式。这也解释了为什么生产环境几乎都用这种方式或 gunicorn/uvicorn 的 app 路径来启动。"}
  ]
},
{
  id:"L1.2", level:1, title:"虚拟环境与依赖管理", minutes:15,
  intro:"AI 项目的依赖冲突比 Java 严重得多：openai、langchain、torch 之间版本打架是常态。不会隔离环境，你会在第一天就卡死。",
  points:[
    "<b>虚拟环境 = 每个项目一套独立的 site-packages</b>，A 项目装 fastapi 0.110、B 项目装 0.115 互不干扰。",
    "<b>症状识别</b>：昨天能跑、今天 ModuleNotFoundError，99% 是没激活 venv 或用错了 Python 解释器。",
    "<b>pyproject.toml 对应 pom.xml</b>，uv / pip 对应 Maven 的依赖解析。",
    "<b>API Key 必须走环境变量</b>，写死在代码里在银行场景是直接的安全事故。"
  ],
  code:"# 建环境（uv 比 pip 快 10 倍）\npip install uv\nuv venv\n.venv\\Scripts\\Activate.ps1      # Windows\nsource .venv/bin/activate        # Mac/Linux\n\n# 装依赖\nuv pip install fastapi pydantic httpx\n\n# 跑程序（推荐带上环境，不依赖是否激活）\nuv run python main.py\n\n# 验证当前用的是哪个 Python\npython -c \"import sys; print(sys.executable)\"",
  javaNote:"Java 里全局只有一份 Maven 仓库，但依赖版本由 pom 锁定，所以不会冲突。Python 的包是<b>全局装在解释器目录</b>的，如果不建虚拟环境，所有项目共用一套，冲突就必然发生。这是两边最本质的差异。",
  quiz:[
    {q:"虚拟环境解决的核心问题是？",
     options:["让程序跑得更快","隔离不同项目的依赖版本","把 Python 代码编译成机器码","管理 Git 分支"], answer:1,
     explain:"每个虚拟环境有独立的 site-packages 目录，不同项目可以装同一个包的不同版本而互不影响。这是 Python 项目的基本卫生习惯，不是可选项。"},
    {q:"昨天还能跑的脚本，今天报 ModuleNotFoundError: No module named 'fastapi'，最可能的原因是？",
     options:["代码被改坏了","没有激活虚拟环境，或者用了另一个 Python 解释器","Python 自动升级了","磁盘空间不足"], answer:1,
     explain:"这是最高频的假故障。包其实装着，只是装在了另一个环境里。先用 <code>python -c \"import sys; print(sys.executable)\"</code> 确认当前解释器路径，再看是不是你建 venv 的那个。"},
    {q:"pyproject.toml 在 Java 生态里最接近哪个文件？",
     options:["build.gradle","pom.xml","application.yml","web.xml"], answer:1,
     explain:"它声明项目元信息（名字、版本、Python 版本要求）和依赖列表，作用与 Maven 的 pom.xml 一致。区别是 Python 还有 requirements.txt、setup.py 等历史遗留格式，新项目统一用 pyproject.toml。"},
    {q:"把大模型的 API Key 直接写在代码里，会有什么问题？",
     options:["没问题，能跑就行","Key 会随代码进入 Git 历史，泄露后无法收回","只影响性能","Python 会自动加密"], answer:1,
     explain:"代码一旦提交到 Git，即使后面删掉，历史里仍然能翻出来。正确做法是用环境变量 <code>os.environ.get(\"OPENAI_API_KEY\")</code>，本地用 .env 文件（并加进 .gitignore），线上用密钥管理服务。"},
    {q:"执行 uv venv 这条命令做了什么？",
     options:["安装了项目所有依赖","在项目里创建了一个隔离的 Python 环境目录 .venv","升级了 Python 版本","生成了 requirements.txt"], answer:1,
     explain:"<code>uv venv</code> 只创建环境目录（里面有独立的 python 可执行文件和空的 site-packages），<b>不安装任何依赖</b>。装依赖是下一步 <code>uv pip install</code> 的事。"}
  ]
},
{
  id:"L1.3", level:1, title:"异常：EAFP 与分层设计", minutes:15,
  intro:"Python 没有检查型异常，全部是运行时异常，所以「编译能过」这件事在 Python 里根本不存在。异常设计直接决定了你的程序崩不崩。",
  points:[
    "<b>Python 没有 checked exception</b>，不需要声明 throws，好处是代码干净，代价是忘了处理就运行时炸。",
    "<b>EAFP 风格</b>：先试，出错再捕获（try/except），比「先检查再操作」（LBYL）更 Pythonic。",
    "<b>永远不要裸 except:</b>，它会连 KeyboardInterrupt、SystemExit 都吞掉，把 bug 埋进地里。",
    "<b>raise X from e 保留异常链</b>，才能在日志里看出根因；custom exception 继承 Exception 并分层。"
  ],
  code:"# EAFP：直接试，出问题再处理\n\ndef get_amount(data):\n    try:\n        return float(data[\"amount\"])\n    except KeyError:\n        raise ValueError(\"缺少 amount 字段\") from None\n    except (TypeError, ValueError):\n        raise ValueError(\"amount 不是合法数字\") from None\n\n# 分层自定义异常\nclass AppError(Exception): ...\nclass LLMError(AppError): ...\nclass RateLimitError(LLMError): ...\n\n# 保留异常链\ntry:\n    call_model()\nexcept TimeoutError as e:\n    raise LLMError(\"模型调用超时\") from e",
  javaNote:"Java 的 <code>try-with-resources</code> 在 Python 里是 <code>with</code>（见 L4.2）。Java 的 <code>throws</code> 声明在 Python 里没有对应物，所以<b>依赖方不看文档就不知道会抛什么</b> —— 这也是为什么 Python 项目更依赖测试和文档字符串。",
  quiz:[
    {q:"这段代码输出什么？", code:"try:\n    x = 1 / 0\nexcept ZeroDivisionError:\n    print(\"A\")\nexcept Exception:\n    print(\"B\")\nfinally:\n    print(\"C\")",
     options:["A","A 然后 C","B 然后 C","A B C"], answer:1,
     explain:"<code>1/0</code> 抛 ZeroDivisionError，命中第一个 except 打印 A；后面的 <b>except 分支只会走一个</b>；<code>finally</code> 无论是否出错都会执行，打印 C。所以是 A、C 两行。"},
    {q:"为什么不建议写裸 except:？",
     options:["语法不合法","会捕获 KeyboardInterrupt 等系统异常，掩盖真实 bug","性能更差","只能捕获 Exception"], answer:1,
     explain:"裸 <code>except:</code> 捕获 BaseException 的所有子类，包括 Ctrl+C 产生的 KeyboardInterrupt 和程序退出的 SystemExit，还会把真正的编程错误藏起来。至少写 <code>except Exception as e</code> 并记录日志。"},
    {q:"raise LLMError(\"超时\") from e 里的 from e 有什么用？",
     options:["忽略原异常","把原异常挂在 __cause__ 上，保留异常链","打印日志","重新抛出同名异常"], answer:1,
     explain:"<code>from e</code> 建立<b>显式异常链</b>，traceback 会显示「The above exception was the direct cause...」，日志里既能看见业务层的错误，也能看见根因。生产排查全靠这个。"},
    {q:"Python 有检查型异常（必须显式声明的异常）吗？",
     options:["有，和 Java 一样","没有，全部是运行时异常","只有 IO 相关的是","需要 @throws 装饰器声明"], answer:1,
     explain:"Python 没有 checked exception 机制，任何异常都可能在运行时冒出来，编译器不检查。这就是为什么<b>在 Python 里写测试比写代码更重要</b> —— 编译器不帮你兜底。"},
    {q:"EAFP 是什么意思？",
     options:["先检查条件再执行操作","先直接尝试执行，出错再捕获异常","永远不处理异常","用 assert 断言代替异常"], answer:1,
     explain:"EAFP = Easier to Ask Forgiveness than Permission（请求原谅比请求许可容易）。对应写法是先 <code>try</code> 直接用，出错 <code>except</code>。反面是 LBYL（先 if 检查再操作），后者在多线程/IO 场景下还有竞态问题。"},
    {q:"自定义异常应该继承哪个基类？",
     options:["object","Exception","Error","BaseException 优先"], answer:1,
     explain:"业务异常继承 <code>Exception</code>。不要直接继承 BaseException（那是给 SystemExit、KeyboardInterrupt 这类系统级异常用的），也不要继承 object（那样 <code>except Exception</code> 捕获不到它）。"}
  ]
},
/* ===== L2 类型层 ===== */
{
  id:"L2.1", level:2, title:"类型注解：给动态语言装上护栏", minutes:18,
  intro:"Python 是动态类型，注解在运行时不会被强制执行。但它的价值不在运行时，而在三件事：让 IDE 能提示、让 mypy 能查错、让框架（Pydantic / FastAPI）能读懂你的结构。",
  points:[
    "<b>注解不改变运行时行为</b>，<code>def f(x: int)</code> 传字符串照样跑。要强制检查得靠 mypy 或 Pydantic。",
    "<b>Optional[T] 等价于 T | None</b>，表示「可能有值，也可能是 None」，不是「可选参数」。",
    "<b>Literal 限定字面量取值</b>：<code>Literal[\"low\",\"high\"]</code> 比枚举轻，而且能直接转成 JSON Schema 的 enum。",
    "<b>Any 是放弃检查</b>，能不用就不用；<code>TypedDict</code> 给普通 dict 加结构约束，运行时仍然是 dict。"
  ],
  code:"from typing import Optional, Literal, TypedDict, Any\n\ndef find_user(uid: int, name: Optional[str] = None) -> dict[str, Any]:\n    ...\n\nRiskLevel = Literal[\"low\", \"medium\", \"high\"]\n\ndef score(level: RiskLevel) -> float:\n    return {\"low\": 0.1, \"medium\": 0.5, \"high\": 0.9}[level]\n\nclass Message(TypedDict):\n    role: str\n    content: str\n\nmsg: Message = {\"role\": \"user\", \"content\": \"hi\"}",
  javaNote:"Java 的泛型 <code>List&lt;String&gt;</code> 对应 <code>list[str]</code>；<code>Optional&lt;T&gt;</code> 在 Java 里是容器类型，在 Python 里只是<b>联合类型标注</b>，不会包一层对象。Java 的 <code>interface</code> 对应 <code>Protocol</code>，但 Python 是隐式实现 —— 不需要写 implements。",
  quiz:[
    {q:"下面这个函数被调用时会发生什么？", code:"def f(x: int) -> str:\n    return x * 2\n\nprint(f(\"abc\"))",
     options:["抛 TypeError，因为类型不对","正常运行，输出 abcabc","返回 None","语法错误"], answer:1,
     explain:"<b>类型注解在运行时完全不会被检查</b>，它只是给 IDE、mypy 和框架看的元信息。传字符串进去，<code>\"abc\" * 2</code> 得到 <code>\"abcabc\"</code>，照跑不误。这正是为什么静态检查工具在 Python 项目里几乎是必需品。"},
    {q:"Optional[str] 的含义是？",
     options:["参数可以省略不传","类型是 str 或者 None","类型是任意类型","类型是空字符串"], answer:1,
     explain:"<code>Optional[str]</code> 等价于 <code>str | None</code>，表示<b>值可能是字符串，也可能显式为 None</b>。它和「参数有默认值所以可以省略」是两件不同的事 —— 后者由 <code>= 默认值</code> 控制。"},
    {q:"list[str] 这个注解表示什么？",
     options:["列表里只能有一个元素","这是一个字符串列表","这是一个元组","这是一个字典"], answer:1,
     explain:"<code>list[str]</code> 表示列表元素都是字符串。Python 3.9+ 可以直接用小写的内置类型做泛型，不用再从 typing 导入 <code>List</code>。同理有 <code>dict[str, int]</code>、<code>tuple[int, str]</code>。"},
    {q:"Literal[\"low\", \"medium\", \"high\"] 主要解决什么问题？",
     options:["限定取值范围只能是这三个字符串之一","声明三个常量","定义一个类型别名","把字符串转成枚举对象"], answer:0,
     explain:"Literal 把取值限定在给定字面量内，mypy 会在传错值时报警。更妙的是：Pydantic 会把它自动转成 JSON Schema 里的 <code>enum</code>，直接能用于 Function Calling 的参数定义。"},
    {q:"把参数标注为 Any 意味着什么？",
     options:["表示任意类型，同时放弃类型检查","只能是 object 类型","表示这个参数为空","表示联合类型"], answer:0,
     explain:"Any 是<b>类型系统的逃生舱</b>：它既能接受任何值，也会污染后续推导（Any 参与运算结果还是 Any）。所以 mypy --strict 下会提示你减少 Any 的使用。"},
    {q:"TypedDict 和 dataclass 的核心区别是？",
     options:["完全一样，只是写法不同","TypedDict 运行时仍然是普通 dict，只提供静态结构约束","TypedDict 不能用于函数签名","TypedDict 会自动校验数据"], answer:1,
     explain:"<code>TypedDict</code> 创建的对象在运行时就是一个普通 dict，没有任何校验；它只告诉类型检查器「这个字典应该有这些键和类型」。需要运行时校验请用 Pydantic 的 BaseModel。"}
  ]
},
{
  id:"L2.2", level:2, title:"dataclass 与 Pydantic：该用哪个", minutes:16,
  intro:"这两个都用来定义「有结构的对象」，但定位完全不同。选错了会带来不必要的性能开销，或者该有的校验没有。",
  points:[
    "<b>dataclass 是轻量的</b>：自动生成 __init__ / __repr__ / __eq__，对应 Java 的 record 或 Lombok @Data，<b>不做任何校验</b>。",
    "<b>Pydantic 是重型的</b>：做类型转换、范围校验、必填检查，还能生成 JSON Schema，对应 Jackson + Bean Validation 的合体。",
    "<b>选型口诀</b>：进程内部传值用 dataclass，跨边界（API 出入参、模型输出、配置文件）用 Pydantic。",
    "<b>dataclass 的可变字段必须用 field(default_factory=list)</b>，不能写 <code>= []</code>，否则又踩 L0.3 那个坑。"
  ],
  code:"from dataclasses import dataclass, field\nfrom decimal import Decimal\nfrom pydantic import BaseModel, Field\n\n# 内部数据：轻量、不可变、无校验\n@dataclass(frozen=True)\nclass Money:\n    amount: Decimal\n    currency: str = \"CNY\"\n\n# 跨边界数据：校验、转换、可生成 schema\nclass Ticket(BaseModel):\n    ticket_id: str = Field(min_length=12, max_length=20)\n    amount: Decimal | None = Field(default=None, ge=0)\n    tags: list[str] = Field(default_factory=list)",
  javaNote:"Pydantic 的 <code>model_validate(data)</code> 相当于 Jackson 的 <code>objectMapper.readValue</code> 加上 Bean Validation 校验，一步到位。而 dataclass 只是 Lombok 的 <code>@Data</code>，不带任何约束能力。",
  quiz:[
    {q:"@dataclass 默认会自动生成哪几个方法？",
     options:["__init__、__repr__、__eq__","只有 __init__","__init__ 和 JSON 序列化","__init__ 和字段校验"], answer:0,
     explain:"dataclass 会自动生成构造器、可读的 repr、以及基于字段值的相等比较。<b>它不做任何类型校验和转换</b> —— 传错类型照样存进去，这是和 Pydantic 最重要的区别。"},
    {q:"dataclass 里给 list 字段设默认值，正确写法是？",
     options:["items: list = []","items: list = field(default_factory=list)","items: list = list()","items: list = None"], answer:1,
     explain:"写 <code>= []</code> 会和 L0.3 的默认参数坑一样：所有实例共享同一个列表。Python 甚至会在定义类时直接报 <code>ValueError: mutable default ... use default_factory</code>。必须用 <code>field(default_factory=list)</code>。"},
    {q:"下面哪个场景最该用 Pydantic 而不是 dataclass？",
     options:["后端内部两个函数之间传一个计算结果","接收来自大模型的 JSON 输出","一个纯计算的临时结构","一个高频循环里的中间变量"], answer:1,
     explain:"模型输出天生不可信 —— 可能缺字段、类型错、越界。Pydantic 的校验和类型转换正好解决这个问题。反过来，高频循环里的中间结构用 Pydantic 会带来不必要的开销，dataclass 更合适。"},
    {q:"@dataclass(frozen=True) 的效果是？",
     options:["实例的字段不能再被修改","只读但字段仍可改","冻结内存占用","禁止继承"], answer:0,
     explain:"frozen=True 让实例不可变，给它赋值会抛 FrozenInstanceError，同时自动生成 <code>__hash__</code>，所以可以当 dict 的键或放进 set。这对应 Java 的 <code>record</code>。"},
    {q:"Pydantic v2 里，把一个 JSON 字符串校验成模型对象用哪个方法？",
     options:["model_validate_json(s)","parse_raw(s)","json.loads(s)","from_json(s)"], answer:0,
     explain:"v2 的入口是 <code>model_validate(obj)</code>（接 dict）和 <code>model_validate_json(s)</code>（接字符串）。<code>parse_raw</code> 是 v1 的写法，v2 里已弃用，别在网上抄到旧代码。"},
    {q:"model_dump() 返回什么？",
     options:["JSON 字符串","dict","模型对象本身","bytes"], answer:1,
     explain:"<code>model_dump()</code> 返回普通 dict，<code>model_dump_json()</code> 才返回 JSON 字符串。要写进数据库或塞进消息队列通常用前者，要发给前端或另一个模型用后者。"}
  ]
},
{
  id:"L2.3", level:2, title:"Pydantic 校验与 JSON Schema", minutes:18,
  intro:"这一章是整包的技术核心。你后面写 Agent 的每一个工具定义、每一个模型输出解析，都是这套东西。",
  points:[
    "<b>Field 是最强的约束工具</b>：<code>ge/le</code> 管数值范围，<code>min_length/max_length</code> 管长度，<code>pattern</code> 管正则，<code>description</code> 会进 schema 帮模型理解。",
    "<b>lax 模式会自动转换类型</b>：传 <code>\"123\"</code> 给 int 字段会变成 123。要禁止就加 <code>strict=True</code> 或用 StrictInt。",
    "<b>校验失败抛 ValidationError</b>，用 <code>e.errors()</code> 能拿到字段级明细（loc + msg + type）。",
    "<b>model_json_schema() 直接生成 Function Calling 的 parameters</b>，不用手写 schema，这是最大的效率来源。"
  ],
  code:"from pydantic import BaseModel, Field, ValidationError, field_validator\nfrom typing import Literal\n\nclass Order(BaseModel):\n    order_id: str = Field(pattern=r\"^O\\d{10}$\", description=\"订单号\")\n    amount: float = Field(gt=0, le=100000, description=\"金额\")\n    status: Literal[\"pending\", \"paid\", \"cancelled\"]\n\n    @field_validator(\"order_id\")\n    @classmethod\n    def _strip(cls, v: str) -> str:\n        return v.strip()\n\ntry:\n    Order.model_validate({\"order_id\": \"X\", \"amount\": -1, \"status\": \"paid\"})\nexcept ValidationError as e:\n    for item in e.errors():\n        print(item[\"loc\"], item[\"msg\"])",
  javaNote:"<code>model_json_schema()</code> 是这套东西的杀手级能力：它把你定义的类直接变成 API 文档里的参数定义、变成 OpenAI Function Calling 的 tools 字段。<b>一份模型定义，三处复用</b>，这是 Java 生态里要靠两套注解才能做到的事。",
  quiz:[
    {q:"Field(ge=0, le=1) 约束的是什么？",
     options:["严格大于 0 且严格小于 1","0 ≤ 值 ≤ 1","值只能是 0 或 1","字符串长度为 0 到 1"], answer:1,
     explain:"<code>ge</code> = greater or equal（>=），<code>le</code> = less or equal（<=），都是<b>闭区间</b>。要开区间用 <code>gt</code> / <code>lt</code>。记法：e 代表 equal，有 e 就含端点。"},
    {q:"Pydantic 校验失败时抛出什么异常？",
     options:["ValueError","ValidationError","TypeError","AssertionError"], answer:1,
     explain:"<code>pydantic.ValidationError</code>，它是 ValueError 的子类。捕获时要注意导入的是 pydantic 的那个，而不是内置的 ValueError，否则拿不到 <code>.errors()</code> 方法。"},
    {q:"要从 ValidationError 里取出「哪个字段错了、错在哪」，用哪个方法？",
     options:["str(e) 就够了","e.errors()","e.message","e.detail"], answer:1,
     explain:"<code>e.errors()</code> 返回结构化列表，每项包含 <code>loc</code>（字段路径元组）、<code>msg</code>（错误描述）、<code>type</code>（错误类型码）。这是把错误翻译成给模型的重试提示的基础。"},
    {q:"下面这段代码会怎样？", code:"from pydantic import BaseModel\n\nclass M(BaseModel):\n    x: int\n\nm = M(x=\"123\")\nprint(type(m.x), m.x)",
     options:["抛 ValidationError","输出 <class 'int'> 123","输出 <class 'str'> 123","需要手动 int() 转换"], answer:1,
     explain:"Pydantic 默认是 <b>lax（宽松）模式</b>，会尝试把 \"123\" 转成 123。这对接模型输出很有用（模型经常把数字写成字符串），但如果你需要严格类型，要显式设 <code>strict=True</code> 或用 <code>StrictInt</code>。"},
    {q:"想禁止 Pydantic 自动做类型转换，应该怎么写？",
     options:["strict=True 或 StrictInt","frozen=True","extra=\"forbid\"","无法禁止"], answer:0,
     explain:"<code>class Config: strict = True</code>（v2 用 <code>model_config = ConfigDict(strict=True)</code>），或字段级用 <code>StrictInt / StrictStr</code>。<code>frozen</code> 管不可变，<code>extra=\"forbid\"</code> 管多余字段，都不管类型转换。"},
    {q:"model_json_schema() 最典型的用途是？",
     options:["生成数据库建表语句","生成 Function Calling 的工具参数定义","生成 Python 注释","校验数据"], answer:1,
     explain:"它输出标准 JSON Schema，正好就是 OpenAI / Anthropic 等 API 里 <code>tools[].function.parameters</code> 需要的格式。<b>你只要定义好 Pydantic 模型，工具定义就自动有了</b>，不需要手写一大坨 JSON。"}
  ]
},
{
  id:"L2.4", level:2, title:"模型输出解析：三道防线 + 自修复", minutes:22,
  intro:"这是整个学习包里最能直接用在生产的一章。模型输出天生不可信，你的任务是把「不可信」变成「可信」，而且要在失败时优雅地自我修复。",
  points:[
    "<b>第一道防线：剥壳</b>。模型爱把 JSON 包在 ```json 里，还爱在前面加一句「好的，结果如下：」。先剥代码块，再正则提取第一个 {...}。",
    "<b>第二道防线：解析</b>。json.loads 失败说明模型根本没按格式来，此时不要硬抠字段，直接进重试。",
    "<b>第三道防线：校验</b>。Pydantic 拦住缺字段、类型错、越界，拿到字段级错误。",
    "<b>自修复循环</b>：把 ValidationError 翻译成自然语言提示，连同原输出一起发回模型重试，设 2 次上限；仍失败就降级（转人工 / 默认值 / 告警），绝不能无限重试。"
  ],
  code:"FENCE = re.compile(r\"^```[a-zA-Z]*\\s*\\n\")\nOBJ = re.compile(r\"\\{.*\\}\", re.DOTALL)\n\ndef parse(raw: str) -> Ticket:\n    text = FENCE.sub(\"\", raw.strip())\n    if text.endswith(\"```\"):\n        text = text[:-3]\n    m = OBJ.search(text)\n    if not m:\n        raise TicketParseError(\"找不到 JSON\", raw)\n    data = json.loads(m.group(0))\n    return Ticket.model_validate(data)\n\ndef build_fix_prompt(raw, err):\n    return (\"你上次输出不符合结构，请只输出 JSON 重来。\\n\"\n            \"【问题】\" + str(err) + \"\\n\"\n            \"【原输出】\" + raw[:500])",
  javaNote:"Java 里 Jackson 反序列化失败通常直接抛异常给你，业务层只能返回 500。<b>AI 场景必须多做一步：把错误翻译回自然语言，让模型自己改</b>。这是 Java 后端思维最容易漏掉的一环。",
  quiz:[
    {q:"模型返回 ```json {\"a\":1} ```，直接 json.loads 会怎样？为什么第一步要剥壳？",
     options:["能正常解析","抛 JSONDecodeError，因为 ``` 不是合法 JSON 字符","只解析出空对象","自动跳过多余字符"], answer:1,
     explain:"<code>```json</code> 和结尾的 <code>```</code> 都不是 JSON 语法的一部分，直接 loads 会失败。<b>模型加代码块是超高频行为</b>，所以解析函数的第一件事必须是剥壳 + 提取 {} 之间的内容。"},
    {q:"解析失败后，最专业的处理方式是什么？",
     options:["直接把异常抛给用户","把错误信息转成提示词，连同原输出发回模型让它重试","返回一个空对象让业务层兜底","用正则硬抠出想要的字段"], answer:1,
     explain:"这就是「自修复（self-healing）」模式：模型有能力理解「你哪里错了」，把 ValidationError 的字段级明细翻译成自然语言反馈给它，第二次通常就能对。硬抠字段是在赌格式，模型稍微变一下你就崩。"},
    {q:"为什么重试循环必须设次数上限（比如最多 2 次）？",
     options:["为了省 token","防止模型持续输出错误导致成本失控和请求堆积","模型会自己停下来","没有必要设上限"], answer:1,
     explain:"如果模型对某个结构就是理解不了，无限重试会带来三重灾难：token 成本线性增长、用户等待时间无限延长、并发线程被占满。设上限 + 降级是生产环境的硬要求。"},
    {q:"重试达到上限仍然失败，应该怎么办？",
     options:["继续无限重试直到成功","走降级路径：转人工、用默认值、记告警","返回 None 让调用方崩","直接关掉这个功能"], answer:1,
     explain:"降级是可用性的最后一道闸。银行客服场景里，「转人工」永远是可接受的结果；返回 None 让上游崩掉才是事故。同时必须记告警 —— 某类错误率持续升高，说明 prompt 或模型该调整了。"},
    {q:"这段代码的作用是？", code:"try:\n    return Ticket.model_validate(data)\nexcept ValidationError as e:\n    raise TicketParseError(str(e)) from e",
     options:["把 dict 转成 JSON","校验结构并在失败时包装成业务异常，同时保留异常链","序列化对象","建数据库表"], answer:1,
     explain:"这是把「技术异常」翻译成「业务异常」的标准写法：外面的调用方只关心 TicketParseError，不需要知道 Pydantic 的存在；<code>from e</code> 保留了原始校验细节，日志里还能看到具体哪个字段错了。"},
    {q:"为什么要统计「校验失败率」这类指标？",
     options:["没有实际用途，只是好看","失败率升高能反推是 prompt 退化、模型变更还是业务输入变了","为了写周报","为了计费"], answer:1,
     explain:"这是可观测性的一环。如果某天失败率从 2% 涨到 15%，可能的原因有：换了模型版本、prompt 被改坏、上游业务开始传入新格式。没有这个指标，你只能等用户投诉才知道出事了。"}
  ]
},

/* ===== L3 并发层 ===== */
{
  id:"L3.1", level:3, title:"生成器：流式输出的引擎", minutes:18,
  intro:"LLM 的流式输出（用户一个字一个字看到回答）本质就是生成器。不理解 yield 的执行时机，你永远写不对流式接口。",
  points:[
    "<b>yield 是「暂停并交出一个值」</b>，不是 return。函数状态被冻结，下次 next() 从暂停处继续。",
    "<b>生成器是惰性的</b>：创建生成器对象时不执行任何函数体，第一次迭代才开始跑。",
    "<b>生成器只能迭代一次</b>，用完就耗尽，想重新遍历必须重新创建。",
    "<b>流式必须用生成器的两个原因</b>：首字延迟接近 0、内存占用恒定（不用把整个回答攒在内存里）。"
  ],
  code:"def stream(text):\n    for ch in text:\n        yield ch          # 交出一个字，暂停\n\ng = stream(\"你好\")\nprint(type(g))            # <class 'generator'>，此时函数体没执行\n\nfor ch in g:\n    print(ch, end=\"\")     # 这时才开始逐字产出\n\n# 生成器表达式：圆括号，惰性\nsquares = (x * x for x in range(10**6))   # 不占内存\nprint(sum(squares))",
  javaNote:"Java 的 <code>Stream</code> 也是惰性的，这点一致。但 Java 没有 <code>yield</code> 这种「函数中途暂停」的语法，要写类似的东西得用 <code>Iterator</code> 手写状态机。Python 的生成器是这个能力的原生语法支持。",
  quiz:[
    {q:"yield 和 return 的本质区别是？",
     options:["yield 返回值后函数结束，return 不结束","yield 交出一个值后暂停，函数可恢复继续执行","两者完全一样","yield 只能返回一次"], answer:1,
     explain:"<code>return</code> 结束函数、销毁栈帧；<code>yield</code> 把值交出去后<b>冻结当前执行状态</b>，下次迭代从下一行继续。这是「协程式」的控制流，也是流式输出能工作的根本原因。"},
    {q:"生成器函数在什么时候才真正开始执行函数体？",
     options:["调用函数创建生成器对象时","第一次 next() 或开始迭代时","import 模块时","永远不执行"], answer:1,
     explain:"调用生成器函数只返回一个生成器对象，函数体一行都没跑。直到第一次 <code>next()</code> 或进入 for 循环，才执行到第一个 yield 并暂停。这叫<b>惰性求值</b>。"},
    {q:"这段代码的输出顺序是？", code:"def gen():\n    print(\"start\")\n    yield 1\n\ng = gen()\nprint(\"created\")",
     options:["start 然后 created","只有 created","created 然后 start","只有 start"], answer:1,
     explain:"<code>g = gen()</code> 只创建对象，不执行函数体，所以 <b>start 不会打印</b>。只有 created 一行输出。要看到 start，必须 <code>next(g)</code> 或 <code>for x in g</code>。"},
    {q:"为什么流式输出要用生成器，而不是先算完再返回一个字符串？",
     options:["代码更短","首字延迟接近 0，而且内存占用恒定","性能更快","框架强制要求"], answer:1,
     explain:"假设模型要输出 2000 字。攒完再返回，用户要干等 8 秒才看到第一个字；用生成器，0.2 秒就能看到第一个字，体感完全不同。而且长文本不会整个堆在内存里。"},
    {q:"一个生成器对象迭代完之后，还能再 for 一遍吗？",
     options:["能，会从头开始","不能，已经耗尽，再迭代什么都不会产出","能，但只能迭代两次","取决于长度"], answer:1,
     explain:"生成器是<b>一次性</b>的，迭代完就耗尽（内部状态到了函数末尾）。想再遍历必须重新调用函数创建新的生成器对象。这也是为什么把生成器存进变量后只能消费一次。"},
    {q:"itertools.islice(gen, 5) 的作用是？",
     options:["对列表切片","从一个迭代器里取前 5 个元素","排序后取前 5 个","过滤出 5 个满足条件的"], answer:1,
     explain:"<code>islice</code> 从任意迭代器里取前 N 个元素，<b>即使源是无限生成器也能用</b>（因为它只消费 N 个）。「流式输出但限制最大长度」的场景就靠它。"}
  ]
},
{
  id:"L3.2", level:3, title:"asyncio：单线程的事件循环", minutes:20,
  intro:"这是全文最需要「忘掉 Java 经验」的一章。Java 的异步是线程池 + 回调，Python 的 asyncio 是单线程事件循环 + 协程切换，两者心智模型完全不同。",
  points:[
    "<b>asyncio 是单线程的</b>：所有协程跑在同一个线程里，靠 await 主动让出控制权来切换。",
    "<b>async 函数里绝对不能有阻塞调用</b>：一个 time.sleep(5) 会把整个事件循环卡住 5 秒，所有并发请求一起排队。",
    "<b>调用 async 函数不会执行它</b>，只返回一个协程对象，必须 await 或交给 create_task / gather 才会跑。",
    "<b>gather 默认一个失败全失败</b>，用 return_exceptions=True 可以让失败的那个单独返回异常对象，其他照常。"
  ],
  code:"import asyncio, time\n\nasync def call(name, delay):\n    await asyncio.sleep(delay)      # 正确：让出控制权\n    return name\n\nasync def main():\n    # 串行：总耗时 = 各任务之和\n    for n, d in [(\"a\", 0.5), (\"b\", 0.5)]:\n        await call(n, d)\n\n    # 并发：总耗时 ≈ 最慢的那个\n    results = await asyncio.gather(call(\"a\", 0.5), call(\"b\", 0.5))\n    print(results)\n\nasyncio.run(main())",
  javaNote:"Java 的 <code>CompletableFuture.allOf</code> 对应 <code>asyncio.gather</code>；<code>ExecutorService</code> 线程池在 Python 里没有直接对应物。<b>最关键的差异</b>：Java 异步是「多线程并行」，Python asyncio 是「单线程交替」—— 所以任何一个阻塞调用都会毁掉全部并发。",
  quiz:[
    {q:"在一个 async 函数里写了 time.sleep(5)，会发生什么？",
     options:["正常等待 5 秒，其他协程照常跑","整个事件循环被阻塞 5 秒，所有并发请求一起卡住","自动转换成异步等待","抛 RuntimeError"], answer:1,
     explain:"<code>time.sleep</code> 是同步阻塞调用，它会占住唯一的线程，事件循环无法切换到其他协程。正确写法是 <code>await asyncio.sleep(5)</code>。如果确实要调用同步函数，用 <code>await asyncio.to_thread(func)</code>。"},
    {q:"要并发执行多个协程并等全部完成，用哪个？",
     options:["asyncio.gather(*coros)","在 for 循环里逐个 await","threading.Thread","多次调用 asyncio.run"], answer:0,
     explain:"<code>gather</code> 会把所有协程同时调度起来，总耗时约等于最慢的那个。在 for 里逐个 await 是<b>串行</b>，总耗时是求和。多次调用 asyncio.run 会反复创建事件循环，通常也不对。"},
    {q:"asyncio.run(main()) 做了什么？",
     options:["创建一个新的事件循环，运行 main 协程直到结束，然后关闭循环","启动一个新线程","安装依赖包","阻塞 5 秒"], answer:0,
     explain:"它是 asyncio 程序的入口：建循环 → 把主协程丢进去跑 → 结束后清理。<b>一个程序通常只调用一次</b>，而且不能在已有事件循环里再调用（比如在 Jupyter 或已经 async 的环境里会报错）。"},
    {q:"asyncio.gather(..., return_exceptions=True) 的效果是？",
     options:["一个任务失败导致全部失败","失败的任务以异常对象形式返回，成功的任务正常返回值","忽略所有异常并返回 None","自动重试失败的任务"], answer:1,
     explain:"默认行为是「第一个异常直接向上抛，其他任务被取消」。加上 <code>return_exceptions=True</code> 后，结果列表里成功的是返回值、失败的是异常对象，你可以逐个判断。批量调模型时这个模式几乎是必备的。"},
    {q:"r = f() 这行执行后，r 是什么？", code:"async def f():\n    await asyncio.sleep(1)\n    return 1\n\nr = f()",
     options:["整数 1","一个协程对象，还没开始执行","None","一个 Future"], answer:1,
     explain:"调用 async 函数只是创建协程对象，<b>函数体一行都没跑</b>。必须 <code>await r</code>、或 <code>asyncio.create_task(r)</code>、或 <code>asyncio.gather(r)</code> 才会真正执行。忘了 await 会导致「代码没跑但也不报错」这种诡异现象。"},
    {q:"要把一个同步阻塞函数放进 async 流程里执行，正确做法是？",
     options:["直接调用它","await asyncio.to_thread(func, *args)","在函数前加 async 关键字","无法在异步里用同步函数"], answer:1,
     explain:"<code>asyncio.to_thread</code> 会把同步函数丢到线程池里跑，然后 await 它，这样事件循环不会阻塞。老的 pandas 操作、同步 SDK、大文件读写都走这条路。"}
  ]
},
{
  id:"L3.3", level:3, title:"并发控制：限流、超时与背压", minutes:16,
  intro:"能并发不等于该无限并发。调模型 API 不限流，你会被 429 打回来，甚至被扣费到失控。这一章讲三个必须有的控制器。",
  points:[
    "<b>Semaphore 控并发数</b>：同时最多 N 个进入临界区，多出来的排队。调模型几乎必须配。",
    "<b>timeout 控单次耗时</b>：模型卡住不返回是常态，没有超时你的服务会慢慢堆积到不可用。",
    "<b>Queue 做背压</b>：生产快于消费时，maxsize 会让生产者等待，而不是把内存撑爆。",
    "<b>三个数字要先算清楚</b>：供应商的 QPS 配额、你的并发承受能力、单次调用的 P95 耗时。"
  ],
  code:"import asyncio\n\nsem = asyncio.Semaphore(2)      # 同时最多 2 个\n\nasync def call(prompt):\n    async with sem:\n        async with asyncio.timeout(30):        # 单次 30 秒超时\n            return await model(prompt)\n\nasync def main():\n    tasks = [call(p) for p in prompts]\n    results = await asyncio.gather(*tasks, return_exceptions=True)\n    ok = [r for r in results if not isinstance(r, Exception)]\n    print(f\"成功 {len(ok)} / {len(results)}\")",
  javaNote:"Java 的 <code>Semaphore</code> 用法几乎一样，但 Java 的信号量可以跨线程用，Python 的 asyncio.Semaphore <b>只能在同一个事件循环内使用</b>，不能跨线程共享。",
  quiz:[
    {q:"asyncio.Semaphore(2) 的效果是？",
     options:["整个程序只执行 2 次","同时最多有 2 个协程进入被保护的代码块，其余排队","2 秒后自动超时","创建 2 个线程"], answer:1,
     explain:"信号量是「并发闸门」：每次 <code>async with sem</code> 会尝试拿一个令牌，拿不到就挂起等待，出了代码块自动归还。所以第 3 个任务会等前两个之一完成才继续。"},
    {q:"为什么调用大模型 API 必须限流？",
     options:["防止触发供应商的 429 限流、控制成本、避免把自己的连接池打满","为了提高回答准确率","为了让代码更短","框架强制要求"], answer:0,
     explain:"供应商通常按 RPM/TPM 限制，超了直接返回 429，重试又会进一步加剧拥堵。同时每个请求都要付钱，并发失控可能一小时烧掉一个月预算。限流是成本和安全双重考虑。"},
    {q:"3 个请求每个耗时 0.5 秒，串行和并发的总耗时分别约是？",
     options:["都是 0.5 秒","串行 1.5 秒，并发约 0.5 秒","串行 0.5 秒，并发 1.5 秒","都是 1.5 秒"], answer:1,
     explain:"串行是把 await 放在循环里，一个接一个，总耗时是求和。并发用 gather 同时发起，总耗时取决于最慢的那个。这个 3 倍差距就是用户体验的差距。"},
    {q:"asyncio.Queue(maxsize=2) 里 maxsize 的作用是？",
     options:["限制队列最多存 2 个元素，满了之后 put 会等待（背压）","限制只能消费 2 次","限制并发数为 2","没有任何作用"], answer:0,
     explain:"这是<b>背压（backpressure）</b>机制：消费速度跟不上生产速度时，队列满会让生产者挂起等待，而不是无限堆积把内存吃光。流式数据处理、日志异步写入都用这个模式。"},
    {q:"给单次模型调用加超时，正确做法是？",
     options:["asyncio.timeout(30) 或 asyncio.wait_for(...)","用 time.time() 自己算时间差","在请求前 sleep 30 秒","无法给协程加超时"], answer:0,
     explain:"Python 3.11+ 用 <code>async with asyncio.timeout(30):</code>，3.10 及以前用 <code>await asyncio.wait_for(coro, 30)</code>。注意必须用 asyncio 的超时机制 —— 自己算时间差不会真正中断协程执行。"},
    {q:"同时发出 5 个并发请求，其中一个失败但没有用 return_exceptions=True，结果会怎样？",
     options:["其他 4 个正常返回，失败的单独标记","gather 立刻抛异常，其余任务可能被取消","5 个全部失败","自动重试失败的那个"], answer:1,
     explain:"默认行为是「快速失败」：任一任务抛异常，gather 立即向上抛，其他还在跑的任务会被取消。所以批量场景几乎都要加 <code>return_exceptions=True</code>，让失败隔离在单个结果里。"}
  ]
},
/* ===== L4 框架层 ===== */
{
  id:"L4.1", level:4, title:"装饰器：框架的通用语言", minutes:18,
  intro:"你后面会看到满屏的 @app.get、@tool、@pytest.fixture、@retry。这些全是装饰器。不理解它，框架代码就是黑箱。",
  points:[
    "<b>装饰器本质是「接收函数、返回函数」的可调用对象</b>，用 @ 只是语法糖：<code>@deco def f</code> 等价于 <code>f = deco(f)</code>。",
    "<b>functools.wraps 必须加</b>：不加的话函数名会变成 wrapper，pytest 收集不到、FastAPI 注册路由出错、日志全是 wrapper。",
    "<b>带参装饰器是三层嵌套</b>：外层接参数、中层接函数、内层接调用。这是最容易写错的地方。",
    "<b>异步函数要用 async wrapper</b>：如果原函数是 async def，普通 wrapper 里必须 <code>await func(...)</code>，否则返回的是协程对象不是结果。"
  ],
  code:"import functools\n\ndef retry(times=3):                 # 第 1 层：接参数\n    def decorator(func):             # 第 2 层：接函数\n        @functools.wraps(func)\n        def wrapper(*args, **kwargs):   # 第 3 层：接调用\n            for i in range(times):\n                try:\n                    return func(*args, **kwargs)\n                except Exception:\n                    if i == times - 1:\n                        raise\n        return wrapper\n    return decorator\n\n@retry(times=3)\ndef call_api():\n    ...",
  javaNote:"Java 的注解是<b>元数据 + 需要 AOP/反射去解释</b>，装饰器是<b>直接包裹函数本身</b>。所以 Python 的装饰器更轻、更直接，但也没有编译期保障 —— 写错了要跑起来才知道。",
  quiz:[
    {q:"装饰器的本质是什么？",
     options:["一个接收函数（或其他可调用对象）并返回新函数的可调用对象","一种注释语法","编译期宏","类的继承机制"], answer:0,
     explain:"<code>@deco</code> 只是语法糖，<code>@deco def f(): ...</code> 完全等价于 <code>def f(): ...; f = deco(f)</code>。理解这一点，所有框架的装饰器都能自己拆开看。"},
    {q:"为什么装饰器里必须加 @functools.wraps(func)？",
     options:["为了提高运行速度","为了保留原函数的 __name__、__doc__ 等元信息","为了支持异步","为了能传参数"], answer:1,
     explain:"不加的话，被装饰后函数的 <code>__name__</code> 会变成 \"wrapper\"，导致 pytest 收集不到测试、FastAPI 路由名冲突、日志里全是 wrapper 看不出谁是谁。这是最低成本、最高收益的一行代码。"},
    {q:"这段代码输出什么？", code:"def deco(f):\n    def wrapper(*a, **k):\n        print(\"before\")\n        return f(*a, **k)\n    return wrapper\n\n@deco\ndef hello():\n    print(\"hi\")\n\nhello()",
     options:["hi","before 然后 hi","before","报错"], answer:1,
     explain:"wrapper 先打印 before，再调用原函数打印 hi。这就是 AOP 里 @Around 的效果：在目标方法前后插入逻辑。计时、重试、日志、鉴权全是这个模式。"},
    {q:"@retry(times=3) 这种写法为什么需要三层函数嵌套？",
     options:["Python 语法要求","因为装饰器本身要接收参数，需要「先接参数、再接函数」两层，加上实际调用共三层","为了性能","可以只用两层"], answer:1,
     explain:"<code>@retry(times=3)</code> 会先执行 <code>retry(times=3)</code> 得到一个装饰器，再用它去装饰函数。所以必须有一层接参数、一层接函数、一层接调用。<b>口诀：外接参数、中接函数、内接调用。</b>"},
    {q:"给一个 async def 函数加装饰器时，最容易犯的错是？",
     options:["忘了加 @functools.wraps","wrapper 写成普通 def 并且没 await 原函数，导致返回协程对象而不是结果","不能用装饰器装饰 async 函数","必须用类装饰器"], answer:1,
     explain:"如果 wrapper 是同步的且直接 <code>return func(...)</code>，拿到的是协程对象，调用方 await 它会得到奇怪的结果或直接报错。必须写成 <code>async def wrapper</code> 并 <code>return await func(...)</code>。"},
    {q:"FastAPI 里 @app.get(\"/health\") 这个装饰器做了什么？",
     options:["把下面的函数注册为 /health 路径的 GET 处理器","只是加了个注释","声明一个常量","启动服务器"], answer:0,
     explain:"装饰器执行时会把函数对象存进 app 的路由表，路径、方法、函数三者绑定。所以<b>装饰器在导入模块时就执行了</b>，这也是为什么 uvicorn 启动时要指定模块路径 —— 它需要 import 一遍来收集路由。"}
  ]
},
{
  id:"L4.2", level:4, title:"上下文管理器：with 的正确用法", minutes:14,
  intro:"对应 Java 的 try-with-resources，但 Python 的 with 还能承载更多东西：事务、计时、临时配置、模型调用的追踪上下文。",
  points:[
    "<b>with 依赖 __enter__ 和 __exit__</b>：进入时拿资源，退出时无论成功失败都保证释放。",
    "<b>@contextmanager 装饰器让你用生成器写</b>：yield 之前是进入逻辑，之后是退出逻辑，通常放在 try/finally 里。",
    "<b>__exit__ 返回 True 会吞掉异常</b>，一般不要返回 True，除非你明确想压制。",
    "<b>实际用途</b>：数据库事务、临时切换配置、记录一次模型调用的 token 和耗时。"
  ],
  code:"from contextlib import contextmanager\n\n@contextmanager\ndef track_llm(model: str):\n    ctx = {\"model\": model}\n    try:\n        yield ctx              # 进入：yield 之前\n    finally:\n        print(f\"called {ctx['model']}\")   # 退出：一定执行\n\nwith track_llm(\"qwen\") as c:\n    c[\"tokens\"] = 128\n\n# 等价于\ntry:\n    ...\nfinally:\n    ...",
  javaNote:"Java 的 <code>try (Resource r = ...) { }</code> 要求资源实现 <code>AutoCloseable</code>；Python 的 with 对象只要实现 <code>__enter__</code> / <code>__exit__</code>，或者用 <code>@contextmanager</code> 把一个生成器变成上下文管理器。<b>后者灵活得多</b>，所以 Python 里到处是 <code>with</code>。",
  quiz:[
    {q:"一个对象要支持 with 语句，必须实现哪两个方法？",
     options:["__init__ 和 __del__","__enter__ 和 __exit__","open 和 close","start 和 stop"], answer:1,
     explain:"<code>with obj as x</code> 会调用 <code>obj.__enter__()</code> 把返回值给 x，退出时调用 <code>obj.__exit__(exc_type, exc, tb)</code>。<b>即使代码块里抛了异常，__exit__ 也一定会被调用</b>，这就是它比手写 try/finally 可靠的地方。"},
    {q:"@contextmanager 是基于什么实现的？",
     options:["类继承","生成器 + yield","多线程","元类"], answer:1,
     explain:"<code>@contextmanager</code> 把一个生成器函数变成上下文管理器：执行到 yield 就是 __enter__，从 yield 恢复就是 __exit__。所以里面必须用 try/finally 包住 yield 之后的清理逻辑，才能保证异常时也执行。"},
    {q:"with 相比手写 try/finally 的核心优势是？",
     options:["代码更短，而且释放逻辑不会因为提前 return 或被遗忘而漏掉","运行更快","能捕获更多异常","没有实质优势"], answer:0,
     explain:"手写 try/finally 时，只要有人在中间加了 return 或者复制粘贴时漏了 finally，资源就泄漏了。with 把「必须成对出现」这件事交给语法保证，是消除这类 bug 最有效的手段。"},
    {q:"__exit__ 方法返回 True 会有什么效果？",
     options:["吞掉异常，不向外传播","重新抛出异常","记录日志","没有任何影响"], answer:0,
     explain:"返回真值表示「这个异常我处理了」，with 块外的代码不会收到它。一般<b>不要返回 True</b>，因为会静默吞掉 bug。标准库里的 <code>contextlib.suppress</code> 就是靠这个机制工作的。"},
    {q:"Java 里和 with 最对应的语法是？",
     options:["try-with-resources","synchronized","finally","interface"], answer:0,
     explain:"<code>try (var s = open()) { ... }</code> 会在代码块结束时自动 close，和 with 的语义一致。区别是 Java 要求实现 AutoCloseable 接口，Python 只要求有那两个魔术方法（或者用 @contextmanager 包装）。"}
  ]
},
{
  id:"L4.3", level:4, title:"类与面向对象：别用 Java 的方式写", minutes:16,
  intro:"Python 的类看着像 Java，但设计哲学完全不同。用 Java 的重型模式写 Python，会写出又长又慢的东西。",
  points:[
    "<b>self 必须显式写</b>：它就是 Java 的 this，但要作为第一个参数出现在方法签名里。",
    "<b>没有真正的私有</b>：<code>_name</code> 是约定，<code>__name</code> 只是名称改写，外部照样能访问。靠约定和 code review，不靠编译器。",
    "<b>类属性会被所有实例共享</b>：可变字段必须写在 __init__ 里，否则又会踩那个共享列表的坑。",
    "<b>鸭子类型</b>：不关心你是什么类型，只关心你有没有这个方法。比 Java 的接口更灵活，也更需要测试保障。"
  ],
  code:"class Session:\n    def __init__(self, user: str) -> None:\n        self.user = user\n        self.history = []          # 实例属性，每个对象一份\n\n    def __repr__(self) -> str:     # 对应 Java 的 toString\n        return f\"<Session {self.user}>\"\n\n    @property\n    def is_empty(self) -> bool:\n        return not self.history\n\ns = Session(\"u1\")\nprint(s.is_empty)   # True，注意没有括号\n\n# 错误示范：类属性共享\nclass Bad:\n    history = []       # 所有实例共用这一个列表",
  javaNote:"<b>一个根本差异</b>：Java 强制你先设计接口和抽象类，Python 鼓励先写能跑的脚本、重复三次再抽象。Python 标准库大量用模块级函数而非类，级联的 getter/setter 也很少见 —— 需要时加 <code>@property</code> 就行。",
  quiz:[
    {q:"Python 方法里的 self 是什么？",
     options:["一个关键字","指向实例本身的引用，必须作为第一个参数显式写出来","类名","静态方法的标记"], answer:1,
     explain:"它相当于 Java 的 <code>this</code>，但 Python 要求你把它写进参数列表。调用 <code>s.method()</code> 时 Python 自动把 s 传进去。<b>不是关键字，你甚至可以叫它 this</b>，只是约定俗成用 self。"},
    {q:"这段代码打印什么？", code:"class A:\n    items = []\n\na1, a2 = A(), A()\na1.items.append(1)\nprint(a2.items)",
     options:["[]","[1]","报错","None"], answer:1,
     explain:"<code>items</code> 是<b>类属性</b>，所有实例共享同一个列表。a1 通过类属性拿到列表并 append，a2 看到的还是同一个对象。正确做法是把 <code>self.items = []</code> 写进 <code>__init__</code>。"},
    {q:"Python 有真正的私有成员吗？",
     options:["有，private 关键字","没有，靠 _ 和 __ 的命名约定，外部仍可访问","只有 protected","用 final 可以实现"], answer:1,
     explain:"<code>_name</code> 只是告诉别人「这是内部的，别碰」；<code>__name</code> 会被改写成 <code>_ClassName__name</code>，仍然能从外部访问。Python 的哲学是「大家都是成年人」，靠约定和测试而不是编译器强制。"},
    {q:"__repr__ 方法的作用是？",
     options:["返回对象的可读字符串表示，用于调试和打印","实现序列化","实现相等比较","计算哈希值"], answer:0,
     explain:"<code>print(obj)</code> 和交互式环境里显示对象时调用它，相当于 Java 的 <code>toString()</code>。强烈建议自己写 —— 默认的 <code>&lt;Session object at 0x7f...&gt;</code> 在调试时毫无信息量。"},
    {q:"「鸭子类型」指的是？",
     options:["根据类型声明判断能不能用","不关心对象的类型，只关心它有没有需要的方法和属性","必须显式继承接口","按继承链判断"], answer:1,
     explain:"「如果它走起来像鸭子、叫起来像鸭子，那它就是鸭子」。函数里写 <code>obj.read()</code>，不管 obj 是文件、网络流还是自定义类，只要有 read 方法就能用。灵活，但没有编译期保障，所以更需要 <code>Protocol</code> 注解和测试。"},
    {q:"@property 装饰器的作用是？",
     options:["把方法伪装成属性来访问，调用时不用加括号","声明一个静态方法","声明一个类方法","让属性变成只读的类"], answer:0,
     explain:"<code>s.name</code> 而不是 <code>s.name()</code>。这让你可以在不改调用方代码的前提下，把「直接读字段」升级成「读的时候做一次计算或校验」，这是 Python 里替代 Java getter/setter 惯用法的标准手段。"}
  ]
},
{
  id:"L4.4", level:4, title:"FastAPI 与 pytest：最小可交付单元", minutes:20,
  intro:"这一章把前面的东西拼起来。学完你能交付一个带校验、带流式、带测试的服务 —— 这就是简历上的第一个项目。",
  points:[
    "<b>FastAPI 的请求校验直接复用 Pydantic</b>：定义一个 BaseModel 当请求体，自动获得校验、422 错误、Swagger 文档。",
    "<b>Depends 就是 Spring 的 @Autowired</b>：把数据库连接、配置、当前用户注入进路由函数。",
    "<b>流式返回用 StreamingResponse</b>：传一个 async 生成器给它，配 <code>media_type=\"text/event-stream\"</code>。",
    "<b>pytest 的 fixture 对应 @BeforeEach</b>，参数化对应 @ParameterizedTest，<code>pytest.raises</code> 断言异常。"
  ],
  code:"from fastapi import FastAPI, Depends, HTTPException\nfrom fastapi.responses import StreamingResponse\nfrom pydantic import BaseModel, Field\n\napp = FastAPI()\n\nclass AskReq(BaseModel):\n    question: str = Field(min_length=1, max_length=200)\n\n@app.post(\"/ask\")\nasync def ask(req: AskReq):\n    return {\"answer\": \"...\"}\n\n@app.post(\"/ask/stream\")\nasync def stream(req: AskReq):\n    async def gen():\n        for ch in \"模拟流式输出\":\n            yield f\"data: {ch}\\n\\n\"\n        yield \"data: [DONE]\\n\\n\"\n    return StreamingResponse(gen(), media_type=\"text/event-stream\")",
  javaNote:"<code>BaseModel</code> = DTO + Bean Validation；<code>Depends</code> = @Autowired；<code>@app.get</code> = @GetMapping；<code>StreamingResponse</code> = SseEmitter。<b>一个文件就是一个服务</b>，不需要 starter、不需要 xml、不需要十几个注解。",
  quiz:[
    {q:"FastAPI 里请求体的自动校验依赖什么？",
     options:["手写 if 判断","Pydantic 模型","装饰器参数","中间件"], answer:1,
     explain:"把参数类型标注成某个 <code>BaseModel</code> 子类，FastAPI 就会自动反序列化 + 校验 + 生成文档。校验失败自动返回 422 并附带字段级错误，一行 if 都不用写。这就是 L2 值钱的地方。"},
    {q:"Depends 在 Spring 生态里对应哪个注解？",
     options:["@Autowired","@RequestMapping","@Bean","@Value"], answer:0,
     explain:"都是「把依赖交给容器解析后注入」。区别是 FastAPI 的 Depends 更轻 —— 一个普通函数就能当依赖，不需要注册成 Bean，还能在函数里做鉴权、拿数据库会话等副作用。"},
    {q:"要返回 SSE 流式响应，应该用？",
     options:["StreamingResponse 搭配生成器","JSONResponse","PlainTextResponse","FileResponse"], answer:0,
     explain:"<code>StreamingResponse(gen(), media_type=\"text/event-stream\")</code>，gen 是 async 生成器，每次 yield 一个 <code>data: ...\\n\\n</code> 块。这就是 ChatGPT 那种逐字输出的实现方式。"},
    {q:"pytest 的 fixture 对应 JUnit 的什么？",
     options:["@BeforeEach","@Test","@Ignore","@DisplayName"], answer:0,
     explain:"fixture 提供测试前置数据或环境，可以按函数、模块、会话不同作用域复用。用 <code>@pytest.fixture</code> 声明，测试函数把 fixture 名字写成参数就能拿到。"},
    {q:"FastAPI 里请求体校验失败，默认返回什么状态码？",
     options:["200","400","422","500"], answer:2,
     explain:"422 Unprocessable Entity —— 语义是「请求格式合法但内容不满足约束」。响应体里会带 <code>detail</code> 数组，逐条说明哪个字段、什么原因，前端可以直接展示。"},
    {q:"在 async def 路由里写了 time.sleep(1)，会产生什么后果？",
     options:["没有影响，只是慢 1 秒","阻塞事件循环，所有并发请求都被拖慢","直接报错","自动转成线程执行"], answer:1,
     explain:"FastAPI 的 async 路由跑在事件循环上，<code>time.sleep</code> 会占住唯一的线程。10 个用户同时请求，就要排队 10 秒。<b>要么改成 await asyncio.sleep，要么把路由定义成普通 def（FastAPI 会自动丢到线程池）。</b>"}
  ]
}

];

/* 数据挂到 window，便于 app.js 与调试面板访问 */
window.LEVELS = LEVELS;
window.CHAPTERS = CHAPTERS;
