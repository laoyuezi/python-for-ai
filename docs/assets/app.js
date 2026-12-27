/* ============================================================
   工具函数
   ============================================================ */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

function esc(s) {
  return String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}
function getChapter(id) { return CHAPTERS.find(c => c.id === id); }
function levelOf(n) { return LEVELS.find(l => l.id === n); }
function chapterIndexInLevel(ch) {
  return CHAPTERS.filter(c => c.level === ch.level).findIndex(c => c.id === ch.id) + 1;
}
function nextChapter(ch) {
  const i = CHAPTERS.findIndex(c => c.id === ch.id);
  return i >= 0 && i < CHAPTERS.length - 1 ? CHAPTERS[i + 1] : null;
}
function pctOf(a, b) { return b ? Math.round((a / b) * 100) : 0; }

/* ============================================================
   状态与持久化
   ============================================================ */
const STORE_KEY = "py4ai.progress.v1";

const state = {
  progress: {},
  quiz: null,
  collapsed: new Set()
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") state.progress = o;
    }
  } catch (e) { state.progress = {}; }
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.progress)); } catch (e) {}
}

function overallStats() {
  let done = 0, passed = 0, right = 0, total = 0;
  CHAPTERS.forEach(c => {
    const p = state.progress[c.id];
    if (p) {
      done++;
      if (p.passed) passed++;
      right += p.score;
      total += p.total;
    }
  });
  return { done, passed, right, total, all: CHAPTERS.length, pct: pctOf(done, CHAPTERS.length) };
}
function levelStats(lv) {
  const chs = CHAPTERS.filter(c => c.level === lv);
  const done = chs.filter(c => state.progress[c.id]).length;
  return { done, total: chs.length, pct: pctOf(done, chs.length) };
}

/* ============================================================
   路由
   ============================================================ */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, "");
  if (!h) return { view: "home" };
  const p = h.split("/");
  if (p[0] === "ch" && getChapter(p[1])) return { view: "chapter", id: p[1] };
  if (p[0] === "quiz" && getChapter(p[1])) return { view: "quiz", id: p[1] };
  if (p[0] === "result" && getChapter(p[1])) return { view: "result", id: p[1] };
  if (p[0] === "review") return { view: "review" };
  if (p[0] === "guide") return { view: "guide" };
  return { view: "home" };
}
function go(h) {
  if (location.hash === h) render();
  else location.hash = h;
}

/* ============================================================
   视图：侧栏导航
   ============================================================ */
function renderNav(route) {
  const box = $("#sideNav");
  const activeId = route.id || null;

  box.innerHTML = LEVELS.map(lv => {
    const chs = CHAPTERS.filter(c => c.level === lv.id);
    const st = levelStats(lv.id);
    const isCollapsed = state.collapsed.has(lv.id);
    const items = chs.map(ch => {
      const p = state.progress[ch.id];
      const stCls = !p ? "none" : (p.passed ? "done" : "part");
      const stTxt = !p ? "" : (p.passed ? "✓" : "!");
      return `<a class="nav-ch ${activeId === ch.id ? "active" : ""}" href="#/ch/${ch.id}">
        <span class="st ${stCls}">${stTxt}</span>
        <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ch.title)}</span>
      </a>`;
    }).join("");

    return `<div class="nav-level ${isCollapsed ? "collapsed" : ""}">
      <button class="nav-level-btn" data-act="toggle" data-lv="${lv.id}">
        <span class="nl-dot" style="background:${lv.color}"></span>
        <span class="nl-code">${lv.code}</span>
        <span class="nl-name">${lv.name}</span>
        <span class="nl-count">${st.done}/${st.total}</span>
        <span class="nl-caret">▾</span>
      </button>
      <div class="nav-chapters">${items}</div>
    </div>`;
  }).join("");

  const os = overallStats();
  $("#spPct").textContent = os.pct;
  $("#spBar").style.width = os.pct + "%";
}

function renderCrumb(route) {
  const box = $("#crumb");
  const right = $("#topbarRight");
  right.innerHTML = "";

  if (route.view === "home") {
    box.innerHTML = `<span>学习总览</span>`;
    return;
  }
  if (route.view === "review") {
    box.innerHTML = `<span>错题本</span>`;
    return;
  }
  if (route.view === "guide") {
    box.innerHTML = `<span>使用说明</span>`;
    return;
  }
  const ch = getChapter(route.id);
  const lv = levelOf(ch.level);
  const tail = route.view === "quiz" ? "测验" : route.view === "result" ? "成绩" : "";
  box.innerHTML = `<span style="color:${lv.color};font-weight:600">${lv.code} · ${lv.name}</span>
    <span class="sep">/</span><b>${esc(ch.title)}</b>
    ${tail ? `<span class="sep">/</span><span>${tail}</span>` : ""}`;

  const p = state.progress[ch.id];
  if (p && (route.view === "chapter")) {
    right.innerHTML = `<span class="pill">上次 ${p.score}/${p.total} · ${p.passed ? "已通过" : "待重做"}</span>`;
  }
}

/* ============================================================
   视图：首页
   ============================================================ */
function viewHome() {
  const os = overallStats();
  const C = 2 * Math.PI * 56;
  const off = C * (1 - os.pct / 100);
  const nextCh = CHAPTERS.find(c => !state.progress[c.id]) || CHAPTERS[0];
  const hasAny = os.done > 0;

  return `
  <section class="hero">
    <div class="hero-text">
      <h1>把 Python 学到<br><em>够做 AI 应用</em>为止</h1>
      <p>${LEVELS.length} 层知识体系，${CHAPTERS.length} 个章节，${CHAPTERS.reduce((s, c) => s + c.quiz.length, 0)} 道测验题。每一章学完立刻测，答错当场看解析。进度自动存在浏览器里。</p>
      <div class="hero-actions">
        <a class="btn btn-primary btn-lg" href="#/ch/${nextCh.id}">${hasAny ? "继续学习" : "从第一章开始"} →</a>
        <a class="btn btn-ghost btn-lg" href="#/guide">这套系统怎么用</a>
      </div>
    </div>
    <div class="ring-wrap">
      <div class="ring">
        <svg width="132" height="132" viewBox="0 0 132 132">
          <defs>
            <linearGradient id="ringG" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#6366f1"/>
              <stop offset="100%" stop-color="#a855f7"/>
            </linearGradient>
          </defs>
          <circle cx="66" cy="66" r="56" stroke="#e7eaf0" stroke-width="10" fill="none"/>
          <circle cx="66" cy="66" r="56" stroke="url(#ringG)" stroke-width="10" fill="none"
            stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
            style="transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)"/>
        </svg>
        <div class="ring-num">${os.pct}<small>%</small></div>
      </div>
      <div class="ring-label">${os.done} / ${os.all} 章已学</div>
    </div>
  </section>

  <div class="stats">
    <div class="stat"><div class="stat-n">${os.all}</div><div class="stat-l">总章节</div></div>
    <div class="stat"><div class="stat-n">${os.passed}</div><div class="stat-l">已通过（≥80%）</div></div>
    <div class="stat"><div class="stat-n">${os.right}</div><div class="stat-l">累计答对</div></div>
    <div class="stat"><div class="stat-n">${CHAPTERS.reduce((s, c) => s + c.quiz.length, 0)}</div><div class="stat-l">总题数</div></div>
  </div>

  <div class="section-title">按层级推进 <span>从下往上，L2 是分水岭</span></div>
  <div class="level-list">
    ${LEVELS.map(lv => {
      const st = levelStats(lv.id);
      const chs = CHAPTERS.filter(c => c.level === lv.id);
      const first = chs.find(c => !state.progress[c.id]) || chs[0];
      return `<div class="level-card" data-act="go" data-href="#/ch/${first.id}"
        style="--lv:${lv.color};--lv-soft:${lv.soft}">
        <div class="lc-badge">${lv.code}</div>
        <div class="lc-body">
          <div class="lc-title">${lv.name}
            ${lv.id === 2 ? '<span class="tag" style="background:#7c3aed;color:#fff">最值钱</span>' : ""}
            ${lv.id === 3 ? '<span class="tag" style="background:#fdf0e7;color:#ea580c">需重学</span>' : ""}
          </div>
          <div class="lc-desc">${esc(lv.desc)}</div>
          <div class="lc-meta"><span>${chs.length} 章</span><span>${chs.reduce((s, c) => s + c.quiz.length, 0)} 题</span><span>约 ${chs.reduce((s, c) => s + c.minutes, 0)} 分钟</span></div>
        </div>
        <div class="lc-right">
          <div class="lc-bar"><i style="width:${st.pct}%"></i></div>
          <div class="lc-pct">${st.done}/${st.total}</div>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

/* ============================================================
   视图：章节
   ============================================================ */
function viewChapter(id) {
  const ch = getChapter(id);
  const lv = levelOf(ch.level);
  const p = state.progress[ch.id];
  const nxt = nextChapter(ch);

  return `
  <div style="--lv:${lv.color};--lv-soft:${lv.soft}">
    <div class="ch-head">
      <div class="ch-kicker">
        <span class="tag" style="background:${lv.soft};color:${lv.color}">${lv.code} · ${lv.name}</span>
        <span>第 ${chapterIndexInLevel(ch)} 章 / 共 ${CHAPTERS.filter(c => c.level === ch.level).length} 章</span>
      </div>
      <h1 class="ch-title">${esc(ch.title)}</h1>
      <div class="ch-meta">
        <span>⏱ 约 ${ch.minutes} 分钟</span>
        <span>📝 ${ch.quiz.length} 道测验</span>
        ${p ? `<span style="color:${p.passed ? "var(--ok)" : "var(--warn)"}">上次 ${p.score}/${p.total}${p.passed ? " 已通过" : " 待重做"}</span>` : ""}
      </div>
    </div>

    <div class="prose">
      <p>${ch.intro}</p>

      <h2>这一章要掌握的</h2>
      <ul class="points">
        ${ch.points.map((pt, i) => `<li><span class="pt-n">${i + 1}</span><span>${pt}</span></li>`).join("")}
      </ul>

      <h2>代码示例</h2>
      <pre>${esc(ch.code)}</pre>

      <div class="java-note"><span class="jn-i">☕</span><span><b>Java 视角：</b>${ch.javaNote}</span></div>
    </div>

    <div class="ch-cta">
      <div class="ch-cta-t">
        <h3>${p ? "再测一次，确认真的记住了" : "看完了就开始测验"}</h3>
        <p>${ch.quiz.length} 道题，答完立刻出解析。80% 以上算通过。</p>
      </div>
      <a class="btn btn-primary btn-lg" href="#/quiz/${ch.id}">${p ? "重新测验" : "开始测验"} →</a>
    </div>

    ${nxt ? `<div style="margin-top:14px;display:flex;justify-content:flex-end">
      <a class="btn btn-ghost" href="#/ch/${nxt.id}">下一章：${esc(nxt.title)} →</a>
    </div>` : ""}
  </div>`;
}

/* ============================================================
   视图：测验
   ============================================================ */
function ensureQuiz(id) {
  if (!state.quiz || state.quiz.chapterId !== id) {
    const ch = getChapter(id);
    state.quiz = {
      chapterId: id,
      idx: 0,
      picks: new Array(ch.quiz.length).fill(null),
      revealed: new Array(ch.quiz.length).fill(false)
    };
  }
}

function viewQuiz(id) {
  ensureQuiz(id);
  const ch = getChapter(id);
  const lv = levelOf(ch.level);
  const q = state.quiz;
  const i = q.idx;
  const item = ch.quiz[i];
  const picked = q.picks[i];
  const revealed = q.revealed[i];
  const letters = ["A", "B", "C", "D", "E"];

  const opts = item.options.map((o, oi) => {
    let cls = "opt";
    if (revealed) {
      cls += " locked";
      if (oi === item.answer) cls += " correct";
      else if (oi === picked) cls += " wrong";
      else cls += " dim";
    } else if (oi === picked) {
      cls += " picked";
    }
    return `<button class="${cls}" data-act="opt" data-i="${oi}" ${revealed ? "disabled" : ""}>
      <span class="opt-key">${letters[oi]}</span>
      <span>${o}</span>
    </button>`;
  }).join("");

  const isRight = revealed && picked === item.answer;
  const fb = revealed ? `
    <div class="fb ${isRight ? "ok" : "no"}">
      <div class="fb-h">${isRight ? "✓ 答对了" : "✕ 答错了 —— 正确答案是 " + letters[item.answer]}</div>
      <div class="fb-b">${item.explain}</div>
    </div>` : "";

  const isLast = i === ch.quiz.length - 1;

  return `
  <div style="--lv:${lv.color};--lv-soft:${lv.soft}">
    <div class="quiz-top">
      <div class="quiz-progress">
        <div class="qp-text">
          <span>第 <b>${i + 1}</b> / ${ch.quiz.length} 题</span>
          <span>${esc(ch.title)}</span>
        </div>
        <div class="qp-bar"><i style="width:${pctOf(i + (revealed ? 1 : 0), ch.quiz.length)}%"></i></div>
      </div>
      <a class="quiz-exit" href="#/ch/${ch.id}">退出</a>
    </div>

    <div class="q-card" key="${i}">
      <div class="q-num">Q${i + 1}</div>
      <div class="q-text">${item.q}</div>
      ${item.code ? `<pre class="q-code">${esc(item.code)}</pre>` : ""}
      <div class="opts">${opts}</div>
      ${fb}
      <div class="quiz-foot">
        <div class="kbd-hint">按 <kbd>1</kbd>–<kbd>${item.options.length}</kbd> 选择 · <kbd>Enter</kbd> 下一题</div>
        <button class="btn btn-primary" data-act="next" ${revealed ? "" : "disabled"}>
          ${isLast ? "看成绩" : "下一题"} →
        </button>
      </div>
    </div>
  </div>`;
}

function pickOption(oi) {
  const q = state.quiz;
  if (!q) return;
  const i = q.idx;
  if (q.revealed[i]) return;
  q.picks[i] = oi;
  q.revealed[i] = true;
  render();
}
function goNext() {
  const q = state.quiz;
  if (!q) return;
  const ch = getChapter(q.chapterId);
  if (!q.revealed[q.idx]) return;
  if (q.idx < ch.quiz.length - 1) {
    q.idx++;
    render();
  } else {
    finishQuiz();
  }
}
function finishQuiz() {
  const q = state.quiz;
  const ch = getChapter(q.chapterId);
  let score = 0;
  const wrong = [];
  ch.quiz.forEach((item, i) => {
    if (q.picks[i] === item.answer) score++;
    else wrong.push(i);
  });
  const total = ch.quiz.length;
  const pct = pctOf(score, total);
  state.progress[ch.id] = { score, total, pct, passed: pct >= 80, at: Date.now(), wrong };
  saveState();
  go("#/result/" + ch.id);
}

/* ============================================================
   视图：成绩
   ============================================================ */
function viewResult(id) {
  const ch = getChapter(id);
  const lv = levelOf(ch.level);
  const p = state.progress[ch.id];
  if (!p) return `<div class="empty"><div class="empty-i">🤔</div><div class="empty-t">还没有测验记录</div><div class="empty-d">先做一遍测验吧</div><div style="margin-top:18px"><a class="btn btn-primary" href="#/quiz/${ch.id}">开始测验</a></div></div>`;

  const pass = p.passed;
  const ringColor = pass ? "#0f9d6e" : "#e0393e";
  const softColor = pass ? "#e8f7f1" : "#fdeced";
  const wrongItems = p.wrong.map(i => ({ item: ch.quiz[i], i }));
  const lvWrong = wrongItems.filter(w => w.item);
  const nxt = nextChapter(ch);

  const verdict = p.pct === 100 ? "满分，这一章可以翻篇了" :
    pass ? "通过了。错的那几题再看一眼解析，就可以进下一章" :
    "还没到 80%。别急着往下走，把解析读一遍再测一次";

  return `
  <div style="--lv:${lv.color};--lv-soft:${lv.soft}">
    <div class="result-hero" style="--rs:${softColor}">
      <div class="rh-icon">${pass ? "🎯" : "📌"}</div>
      <div class="rh-score" style="color:${ringColor}">${p.pct}<small>%</small></div>
      <div class="rh-title">${esc(ch.title)}</div>
      <div class="rh-desc">${verdict}</div>
      <div class="rh-actions">
        <a class="btn btn-primary" href="#/quiz/${ch.id}">重新测验</a>
        <a class="btn btn-ghost" href="#/ch/${ch.id}">回去看知识点</a>
        ${pass && nxt ? `<a class="btn btn-ghost" href="#/ch/${nxt.id}">下一章 →</a>` : ""}
      </div>
    </div>

    <div class="res-stats">
      <div class="res-stat"><b>${p.score}</b><span>答对</span></div>
      <div class="res-stat"><b>${p.total - p.score}</b><span>答错</span></div>
      <div class="res-stat"><b style="color:${ringColor}">${p.passed ? "通过" : "未通过"}</b><span>判定</span></div>
    </div>

    ${lvWrong.length ? `
      <div class="section-title">错题回顾 <span>${lvWrong.length} 题</span></div>
      <div class="review-list">
        ${lvWrong.map(({ item, i }) => reviewItem(item, i, lettersOf())).join("")}
      </div>` : `
      <div class="empty" style="padding:40px 20px">
        <div class="empty-i">✨</div>
        <div class="empty-t">全部答对</div>
        <div class="empty-d">这一章的知识点你已经拿稳了</div>
      </div>`}
  </div>`;
}
function lettersOf() { return ["A", "B", "C", "D", "E"]; }

function reviewItem(item, idx, letters) {
  return `<div class="rev-item">
    <div class="rev-q"><span class="rn">Q${idx + 1}</span><span>${item.q}</span></div>
    ${item.code ? `<div class="rev-code">${esc(item.code)}</div>` : ""}
    <div class="rev-ans">
      <div class="row"><span class="lbl ok">正确</span><span>${letters[item.answer]}. ${item.options[item.answer]}</span></div>
    </div>
    <div class="rev-exp">${item.explain}</div>
  </div>`;
}

/* ============================================================
   视图：错题本
   ============================================================ */
function viewReview() {
  const buckets = [];
  CHAPTERS.forEach(ch => {
    const p = state.progress[ch.id];
    if (p && p.wrong && p.wrong.length) buckets.push({ ch, wrong: p.wrong });
  });

  if (!buckets.length) {
    return `<div class="empty">
      <div class="empty-i">🎉</div>
      <div class="empty-t">错题本是空的</div>
      <div class="empty-d">要么你还没做测验，要么你全都答对了</div>
      <div style="margin-top:18px"><a class="btn btn-primary" href="#/">回到总览</a></div>
    </div>`;
  }

  const letters = lettersOf();
  return `
    <h1 class="page-title" style="margin-bottom:6px">错题本</h1>
    <p class="page-sub" style="margin-bottom:26px">所有测验里答错过的题，按章节归类。这些就是你真正没掌握的地方。</p>
    ${buckets.map(({ ch, wrong }) => {
      const lv = levelOf(ch.level);
      return `<div style="margin-bottom:28px">
        <div class="section-title">
          <span class="tag" style="background:${lv.soft};color:${lv.color}">${lv.code}</span>
          ${esc(ch.title)}
          <span>${wrong.length} 题</span>
          <a href="#/quiz/${ch.id}" style="font-size:12px;font-weight:600">重测 →</a>
        </div>
        <div class="review-list">
          ${wrong.map(i => reviewItem(ch.quiz[i], i, letters)).join("")}
        </div>
      </div>`;
    }).join("")}`;
}

/* ============================================================
   视图：使用说明
   ============================================================ */
function viewGuide() {
  return `
  <h1 class="page-title">这套系统怎么用</h1>
  <p class="page-sub">它是一个「学一节 → 测一节」的闭环，不是阅读材料。跳过测验等于没学。</p>

  <div class="callout">
    <span class="ci">💡</span>
    <span><b>不需要安装任何环境。</b>这就是一个单文件网页，双击用浏览器打开即可，进度自动保存在浏览器本地（localStorage）。换电脑或换浏览器进度不会同步，但可以随时重做。</span>
  </div>

  <div class="guide-grid">
    <div class="guide-card">
      <h4>① 按层级往上走</h4>
      <p>L0 → L4 是有依赖关系的。L2 类型层是分水岭，L3 并发层是唯一需要真正重学的地方。不要跳。</p>
    </div>
    <div class="guide-card">
      <h4>② 每章读完必须测</h4>
      <p>80% 算通过。没过就回去看解析，然后重测。错题会自动进错题本。</p>
    </div>
    <div class="guide-card">
      <h4>③ 答案要能解释</h4>
      <p>选对不等于掌握。看完解析后问自己一句：我能不能把这个原因讲给别人听？</p>
    </div>
    <div class="guide-card">
      <h4>④ 配合本地代码包</h4>
      <p>同一个目录下有 <code>examples/</code> 7 个可运行脚本和 <code>exercises/</code> 三关练习。测验过关后去跑对应代码，理解才落地。</p>
    </div>
  </div>

  <h2 style="font-size:17px;font-weight:720;margin:32px 0 12px;letter-spacing:-.3px">推荐节奏</h2>
  <div class="guide-card" style="padding:20px">
    <table style="width:100%;border-collapse:collapse;font-size:13.5px">
      <thead>
        <tr style="text-align:left;color:var(--ink3);font-size:12px">
          <th style="padding:8px 0;font-weight:600">时间</th>
          <th style="padding:8px 0;font-weight:600">做什么</th>
          <th style="padding:8px 0;font-weight:600;text-align:right">目标</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-top:1px solid var(--line2)">
          <td style="padding:11px 0;color:var(--ink2)">第 1–3 天</td>
          <td style="padding:11px 0">L0 四章 + 全部测验</td>
          <td style="padding:11px 0;text-align:right;color:var(--ink3)">语法对齐</td>
        </tr>
        <tr style="border-top:1px solid var(--line2)">
          <td style="padding:11px 0;color:var(--ink2)">第 4–6 天</td>
          <td style="padding:11px 0">L1 三章 + 跑 <code>examples/01</code></td>
          <td style="padding:11px 0;text-align:right;color:var(--ink3)">能独立建环境</td>
        </tr>
        <tr style="border-top:1px solid var(--line2)">
          <td style="padding:11px 0;color:var(--ink2)">第 7–11 天</td>
          <td style="padding:11px 0"><b>L2 四章</b> + 跑 <code>examples/02</code></td>
          <td style="padding:11px 0;text-align:right;color:var(--ink3);font-weight:600">能校验模型输出</td>
        </tr>
        <tr style="border-top:1px solid var(--line2)">
          <td style="padding:11px 0;color:var(--ink2)">第 12–15 天</td>
          <td style="padding:11px 0">L3 三章 + 跑 <code>examples/03/04</code></td>
          <td style="padding:11px 0;text-align:right;color:var(--ink3)">能写流式与并发</td>
        </tr>
        <tr style="border-top:1px solid var(--line2)">
          <td style="padding:11px 0;color:var(--ink2)">第 16–20 天</td>
          <td style="padding:11px 0">L4 四章 + 跑 <code>examples/06/07</code></td>
          <td style="padding:11px 0;text-align:right;color:var(--ink3)">能起服务、写 Agent</td>
        </tr>
      </tbody>
    </table>
  </div>

  <h2 style="font-size:17px;font-weight:720;margin:32px 0 12px;letter-spacing:-.3px">关于环境</h2>
  <div class="guide-card">
    <ul>
      <li><b>这个网页</b>：零依赖，浏览器直接打开。</li>
      <li><b>本地代码包</b>：需要 Python 3.11+。虚拟环境和依赖已经在包里的 <code>.venv</code> 中准备好，直接跑即可。</li>
      <li><b>Node.js</b>：完全不需要。它只在你以后要做 React/Vue 前端时才用得上，和 AI 应用开发的 Python 部分无关。</li>
    </ul>
  </div>

  <div style="margin-top:36px;padding-top:22px;border-top:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap">
    <button class="btn btn-ghost" data-act="reset">清空学习进度</button>
    <a class="btn btn-ghost" href="#/">回到总览</a>
  </div>`;
}

/* ============================================================
   渲染主流程
   ============================================================ */
function render() {
  const route = parseHash();
  renderNav(route);
  renderCrumb(route);

  const el = $("#view");
  if (route.view === "home") el.innerHTML = viewHome();
  else if (route.view === "chapter") el.innerHTML = viewChapter(route.id);
  else if (route.view === "quiz") el.innerHTML = viewQuiz(route.id);
  else if (route.view === "result") el.innerHTML = viewResult(route.id);
  else if (route.view === "review") el.innerHTML = viewReview();
  else el.innerHTML = viewGuide();

  document.title = route.view === "home" ? "Python for AI · 学习与测验系统"
    : (route.id ? getChapter(route.id).title + " · Python for AI" : "Python for AI");

  $("#main").scrollTop = 0;
  closeSide();
}

/* ============================================================
   事件
   ============================================================ */
document.addEventListener("click", (e) => {
  // 任何指向测验页的链接都视为「重新开始」，清掉上一轮的答题状态
  if (e.target && e.target.closest) {
    const link = e.target.closest('a[href^="#/quiz/"]');
    if (link) state.quiz = null;
  }

  const t = e.target.closest("[data-act]");
  if (!t) {
    // 点击遮罩关侧栏
    if (e.target.id === "veil") closeSide();
    return;
  }
  const act = t.dataset.act;

  if (act === "go") {
    go(t.dataset.href);
  } else if (act === "toggle") {
    const lv = Number(t.dataset.lv);
    if (state.collapsed.has(lv)) state.collapsed.delete(lv);
    else state.collapsed.add(lv);
    renderNav(parseHash());
  } else if (act === "opt") {
    pickOption(Number(t.dataset.i));
  } else if (act === "next") {
    goNext();
  } else if (act === "reset") {
    if (confirm("确定清空所有学习进度和测验记录？这个操作不可撤销。")) {
      state.progress = {};
      state.quiz = null;
      saveState();
      go("#/");
      setTimeout(render, 10);
    }
  }
});

document.addEventListener("keydown", (e) => {
  const route = parseHash();
  if (route.view !== "quiz" || !state.quiz) return;
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

  const ch = getChapter(state.quiz.chapterId);
  const item = ch.quiz[state.quiz.idx];
  const n = parseInt(e.key, 10);

  if (n >= 1 && n <= item.options.length && !state.quiz.revealed[state.quiz.idx]) {
    e.preventDefault();
    pickOption(n - 1);
  } else if (e.key === "Enter" && state.quiz.revealed[state.quiz.idx]) {
    e.preventDefault();
    goNext();
  }
});

$("#burger").addEventListener("click", () => {
  $("#side").classList.add("open");
  $("#veil").classList.add("show");
});
function closeSide() {
  $("#side").classList.remove("open");
  $("#veil").classList.remove("show");
}

window.addEventListener("hashchange", render);
window.addEventListener("scroll", () => {
  const m = $("#main");
  $("#topbar").classList.toggle("scrolled", m.scrollTop > 8);
}, true);

/* ============================================================
   启动
   ============================================================ */
loadState();
if (!location.hash) location.hash = "#/";
render();
