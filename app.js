"use strict";
/* Dagelijks Nederlands — 单文件应用逻辑。数据全部存在 localStorage。 */

// ---------- 工具 ----------
const $ = s => document.querySelector(s);
const view = $("#view");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 86400000); };
const isoWeek = day => Math.floor((day + 3) / 7); // 周一开始的周编号
const DAYNAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const norm = s => s.toLowerCase().replace(/[.,!?¿¡:;"'’()\-–]/g, " ").replace(/\s+/g, " ").trim();

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200); }
function confetti() {
  const em = ["🌷", "🧀", "🚲", "🧡", "⭐", "🇳🇱"];
  for (let i = 0; i < 24; i++) {
    const s = document.createElement("div"); s.className = "confetti";
    s.textContent = em[i % em.length]; s.style.left = Math.random() * 100 + "vw";
    s.style.animationDelay = Math.random() * .6 + "s"; document.body.appendChild(s);
    setTimeout(() => s.remove(), 3200);
  }
}

// ---------- 词库 ----------
function parseWords(w) {
  return w.words.trim().split("\n").map((l, i) => {
    const [nl, zh, ex, exzh] = l.split("|"); return { id: `w${w.n}-${i}`, nl, zh, ex, exzh, week: w.n };
  });
}
WEEKS.forEach(w => w.list = parseWords(w));
const ALLWORDS = () => [].concat(...WEEKS.map(w => w.list), S.custom);
const wordById = id => ALLWORDS().find(w => w.id === id);

// ---------- 状态 ----------
const KEY = "dn_state_v1";
const DEFAULT = {
  pos: 0, xp: 0, streak: 0, best: 0, lastDate: null, rainUsedWeek: null,
  cards: {}, custom: [], badges: {}, tasks: {}, history: {}, tests: [],
  stats: { minutes: 0, recSec: 0, newWords: 0, dictOK: 0, sessions: 0, quizOK: 0 },
  settings: { voice: "", rate: 1, perDay: 10, asr: true }
};
let S;
try { S = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY) || "{}")); }
catch (e) { S = structuredClone(DEFAULT); }
S.stats = Object.assign({}, DEFAULT.stats, S.stats); S.settings = Object.assign({}, DEFAULT.settings, S.settings);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("保存失败：存储空间不足"); } };

const CITIES = [["Veldhoven", 0], ["Eindhoven", 500], ["Den Bosch", 1500], ["Utrecht", 3000], ["Rotterdam", 5000], ["Den Haag", 8000], ["Amsterdam", 12000]];
function level() {
  let i = 0; while (i < CITIES.length - 1 && S.xp >= CITIES[i + 1][1]) i++;
  const cur = CITIES[i], nxt = CITIES[i + 1];
  return { name: cur[0], idx: i, pct: nxt ? (S.xp - cur[1]) / (nxt[1] - cur[1]) * 100 : 100, next: nxt };
}
function addXP(n, silent) {
  const before = level().idx; S.xp += n; save();
  if (level().idx > before) { toast(`🎉 搬家啦！你升级到了 ${level().name}`); confetti(); }
  else if (!silent) toast(`+${n} XP`);
  renderTop();
}
function tulip() { const s = S.streak; return s >= 100 ? "💐" : s >= 30 ? "🌷" : s >= 7 ? "🌷" : s >= 1 ? "🌱" : "🌰"; }

// ---------- 课程位置 ----------
function course() {
  const week = Math.floor(S.pos / 7) + 1, day = S.pos % 7;
  return { week, day, data: WEEKS.find(w => w.n === week), title: WEEK_TITLES[week - 1] || "自由复习" };
}

// ---------- SRS（简化 SM-2）----------
function dueCards() { const t = today(); return Object.keys(S.cards).filter(id => S.cards[id].due <= t && wordById(id)); }
function learnedIds() { return Object.keys(S.cards).filter(id => wordById(id)); }
function grade(id, g) {
  const c = S.cards[id] || { i: 0, e: 2.5, r: 0, l: 0, due: today() };
  if (g === 0) { c.r = 0; c.l++; c.i = 0; c.e = Math.max(1.3, c.e - .2); c.due = today(); }
  else if (g === 1) { c.e = Math.max(1.3, c.e - .15); c.i = Math.max(1, Math.round(c.i * 1.2)); c.r++; c.due = today() + c.i; }
  else { c.r++; c.i = c.r === 1 ? 1 : c.r === 2 ? 3 : Math.round(c.i * c.e); c.due = today() + c.i; }
  S.cards[id] = c; save();
}
function addCard(id) { if (!S.cards[id]) { S.cards[id] = { i: 0, e: 2.5, r: 0, l: 0, due: today() + 1 }; S.stats.newWords++; save(); } }

// ---------- iOS 音频通道 ----------
// Safari 16.4+ 的 Audio Session API：播放时设为 playback（静音键开着也能出声），录音时设为 play-and-record
function setSession(t) { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { } }
setSession("playback");
const player = new Audio(); player.setAttribute("playsinline", ""); player.preload = "auto";
const DIAG = { ttsErr: "", recErr: "", playErr: "", asrErr: "" };

// ---------- 语音合成 ----------
let VOICES = [];
function loadVoices() { try { VOICES = (speechSynthesis.getVoices() || []).filter(v => /^nl/i.test(v.lang)); } catch (e) { } }
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
// iOS 要求第一次发声发生在用户点击里：第一次触摸时“解锁”语音和音频
let unlocked = false;
function unlockAudio() {
  if (unlocked) return; unlocked = true;
  setSession("playback");
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "nl-NL"; speechSynthesis.speak(u); } catch (e) { }
  loadVoices();
}
document.addEventListener("touchend", unlockAudio, { capture: true, once: false });
document.addEventListener("click", unlockAudio, { capture: true, once: false });

function voiceFor(speaker) {
  if (!VOICES.length) loadVoices();
  const main = VOICES.find(v => v.name === S.settings.voice) || VOICES.find(v => /nl[-_]NL/i.test(v.lang)) || VOICES[0];
  if (speaker === "B" && VOICES.length > 1) return VOICES.find(v => v !== main && /nl[-_]NL/i.test(v.lang)) || VOICES.find(v => v !== main) || main;
  return main;
}
function stopSpeech() { try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); } catch (e) { } }
function speak(text, opts = {}) {
  return new Promise(res => {
    if (!("speechSynthesis" in window)) { DIAG.ttsErr = "不支持 speechSynthesis"; toast("此浏览器不支持语音"); return res(); }
    if (Rec.mr) return res(); // 录音时不朗读
    setSession("playback");
    const u = new SpeechSynthesisUtterance(text.replace(/\|/g, ""));
    u.lang = "nl-NL"; const v = voiceFor(opts.speaker); if (v) u.voice = v;
    u.rate = Math.min(2, Math.max(.3, (opts.rate || 1) * S.settings.rate * 0.95)); u.volume = 1;
    u.onstart = () => { DIAG.ttsErr = ""; opts.onstart && opts.onstart(); };
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    u.onend = fin; u.onerror = e => { DIAG.ttsErr = e.error || "error"; fin(); };
    setTimeout(fin, 2500 + text.length * 120 / u.rate); // 兜底：语音事件丢失时不会卡住
    try {
      // iOS 的已知问题：cancel() 后立即 speak() 会被吞掉，所以只在真的在说话时才 cancel，并稍等一下
      const busy = !opts.queue && (speechSynthesis.speaking || speechSynthesis.pending);
      if (busy) speechSynthesis.cancel();
      speechSynthesis.resume();
      if (busy) setTimeout(() => speechSynthesis.speak(u), 80); else speechSynthesis.speak(u);
    } catch (e) { DIAG.ttsErr = e.message; fin(); }
  });
}
async function speakLines(lines, rate, onLine) {
  stopSpeech();
  for (let i = 0; i < lines.length; i++) {
    if (speakLines._stop) break;
    onLine && onLine(i);
    await speak(lines[i][1], { speaker: lines[i][0], rate, queue: true });
    await new Promise(r => setTimeout(r, 250));
  }
  onLine && onLine(-1); speakLines._stop = false;
}

// ---------- 录音 ----------
const Rec = {
  mr: null, chunks: [], t0: 0, stream: null, type: "",
  async start() {
    stopSpeech(); setSession("play-and-record");
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    this.type = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
    this.mr = this.type ? new MediaRecorder(this.stream, { mimeType: this.type }) : new MediaRecorder(this.stream);
    this.chunks = [];
    this.mr.ondataavailable = e => { if (e.data && e.data.size) this.chunks.push(e.data); };
    this.mr.start(500); this.t0 = Date.now();
  },
  stop() {
    return new Promise(res => {
      if (!this.mr) return res(null);
      const mr = this.mr;
      mr.onstop = () => {
        const sec = (Date.now() - this.t0) / 1000; S.stats.recSec += sec; save();
        this.stream.getTracks().forEach(t => t.stop()); this.mr = null; setSession("playback");
        const blob = new Blob(this.chunks, { type: mr.mimeType || this.type || "audio/mp4" });
        if (!blob.size) { DIAG.recErr = "录到的音频是空的"; return res(null); }
        DIAG.recErr = ""; res({ url: URL.createObjectURL(blob), sec, size: blob.size, type: blob.type });
      };
      try { mr.requestData && mr.state === "recording" && mr.requestData(); } catch (e) { }
      mr.stop();
    });
  }
};
function playUrl(url) {
  setSession("playback"); stopSpeech();
  player.src = url; player.currentTime = 0;
  return player.play().then(() => { DIAG.playErr = ""; }).catch(e => { DIAG.playErr = e.name + ": " + e.message; toast("回放失败：" + e.name); });
}
// 录音按钮组件：返回 html，并在 bindRec 中绑定
function recHTML(id) {
  return `<div class="row" style="margin-top:8px;flex-wrap:wrap">
    <button class="ib rec" data-rec="${id}">🎙 录音</button>
    <button class="ib" data-play="${id}" style="display:none">▶ 回放</button>
    ${ASR && S.settings.asr ? `<button class="ib" data-asr="${id}">✓ 打分</button>` : ""}
  </div><div class="mu" id="res-${id}"></div>`;
}
const recUrls = {};
function bindRec(root, targets) {
  root.querySelectorAll("[data-rec]").forEach(b => b.onclick = async () => {
    const id = b.dataset.rec, out = root.querySelector("#res-" + id);
    if (Rec.mr) {
      const r = await Rec.stop(); b.classList.remove("on"); b.textContent = "🎙 重录";
      if (r) { recUrls[id] = r.url; root.querySelector(`[data-play="${id}"]`).style.display = ""; out.textContent = `录好了 ${Math.round(r.sec)} 秒，点「回放」听听自己`; addXP(5, true); }
      else out.textContent = "没录到声音，请再试一次（说话时按钮应为红色闪烁）";
    } else {
      try { await Rec.start(); b.classList.add("on"); b.textContent = "⏹ 停止"; out.textContent = "正在录音…说完点「停止」"; }
      catch (e) { setSession("playback"); DIAG.recErr = e.name + ": " + e.message; out.textContent = micHelp(e); }
    }
  });
  root.querySelectorAll("[data-play]").forEach(b => b.onclick = () => recUrls[b.dataset.play] && playUrl(recUrls[b.dataset.play]));
  root.querySelectorAll("[data-asr]").forEach(b => b.onclick = () => {
    const id = b.dataset.asr, target = targets && targets[id], out = root.querySelector("#res-" + id);
    if (Rec.mr) return toast("先停止录音");
    out.textContent = "请对着手机说…";
    listen(b, (txt, err) => {
      if (err) { out.textContent = err; return; }
      if (!target) { out.innerHTML = `识别到：<b>${esc(txt || "（没听清）")}</b>`; return; }
      const sc = scoreSpeech(target, txt);
      out.innerHTML = `识别到：<b>${esc(txt || "（没听清）")}</b><br>得分 <b style="color:${sc >= 80 ? "var(--gr)" : sc >= 50 ? "#b45309" : "var(--rd)"}">${sc}</b> / 100 ${sc >= 80 ? "👏" : sc >= 50 ? "加油" : "再试一次"}`;
      if (sc >= 80) addXP(5, true);
    });
  });
}
function micHelp(e) {
  if (!navigator.mediaDevices) return "无法录音：网址必须是 https（请用 GitHub Pages 的网址打开）";
  if (e.name === "NotAllowedError") return "麦克风被拒绝：iPhone 设置 → Safari → 麦克风 → 允许；或删除主屏幕图标后重新添加，再次打开时点「允许」";
  if (e.name === "NotFoundError") return "没有找到麦克风";
  return "无法录音：" + e.name + " " + e.message;
}

// ---------- 语音识别（Safari 支持时）----------
const ASRClass = window.SpeechRecognition || window.webkitSpeechRecognition;
const ASR = !!ASRClass;
const ASRMSG = {
  "not-allowed": "语音识别被拒绝：需要允许麦克风和语音识别权限。",
  "service-not-allowed": "iPhone 没开听写：设置 → 通用 → 键盘 → 打开「启用听写」。如果已开启，从主屏幕打开的 app 可能不支持识别，用 Safari 直接打开网址试试。",
  "no-speech": "没听到声音，靠近一点再说一次。",
  "audio-capture": "麦克风被占用，稍等再试。",
  "network": "语音识别需要联网。",
  "language-not-supported": "这台设备不支持荷兰语识别：设置 → 通用 → 键盘 → 添加荷兰语键盘后再试。"
};
function listen(btn, cb) {
  let r;
  try { stopSpeech(); r = new ASRClass(); } catch (e) { DIAG.asrErr = e.message; return cb("", "语音识别不可用：" + e.message); }
  r.lang = "nl-NL"; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
  btn.classList.add("on"); btn.textContent = "👂 在听…";
  let got = "", err = "";
  r.onresult = e => { got = e.results[0][0].transcript; };
  r.onerror = e => { err = e.error; DIAG.asrErr = e.error; };
  r.onend = () => { clearTimeout(t); btn.classList.remove("on"); btn.textContent = "✓ 打分"; setSession("playback"); cb(got, err && err !== "aborted" ? (ASRMSG[err] || "识别出错：" + err) : ""); };
  const t = setTimeout(() => { try { r.stop(); } catch (e) { } }, 9000);
  try { r.start(); } catch (e) { DIAG.asrErr = e.message; btn.classList.remove("on"); btn.textContent = "✓ 打分"; cb("", "无法启动识别：" + e.message); }
}
function scoreSpeech(target, said) {
  const t = norm(target).split(" "), s = new Set(norm(said).split(" "));
  if (!said) return 0;
  return Math.round(t.filter(w => s.has(w)).length / t.length * 100);
}

// ---------- 顶栏与导航 ----------
function renderTop() {
  const lv = level();
  $("#topbar").innerHTML = `<div class="tulip">${tulip()}</div><div class="chip">${S.streak} 天</div>
    <div class="lvl"><div class="mu"><span class="city">${lv.name}</span> · ${S.xp} XP${lv.next ? ` → ${lv.next[0]}` : ""}</div>
    <div class="bar"><i style="width:${lv.pct}%"></i></div></div>`;
}
let TAB = "home";
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => { TAB = b.dataset.tab; route(); });
function route() {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === TAB));
  document.body.classList.remove("insession"); stopSpeech();
  ({ home: renderHome, words: renderWords, trophy: renderTrophy, settings: renderSettings })[TAB]();
  renderTop(); window.scrollTo(0, 0);
}

// ---------- 首页 ----------
function renderHome() {
  const c = course(), t = today(), doneToday = S.lastDate === t;
  const zin = ZINNEN[t % ZINNEN.length], mins = S.history[t] || 0;
  const pct = Math.min(100, mins / 30 * 100);
  view.innerHTML = `
  <h1>Goedendag! 👋</h1>
  <div class="card center">
    <div class="ring" style="--p:${pct}%"><div>${mins}<span class="mu">/30′</span></div></div>
    <p class="mu" style="margin:8px 0 0">${doneToday ? "今天已完成 ✅ 想多练可以再来一轮" : "今天还没开始，30 分钟就够"}</p>
  </div>
  <div class="card">
    <div class="mu">第 ${c.week} 周 · ${DAYNAMES[c.day]}${c.day === 6 ? " · 复盘与 Boss 战" : ""}</div>
    <h2>${esc(c.title)}</h2>
    ${c.data ? `<p class="mu">今日：${c.day < 6 ? `${S.settings.perDay} 个新词 · 「${esc(c.data.dialogues[c.day % 3].title)}」` : "本周词汇大考 + 1 分钟自由讲述"}</p>`
      : `<p class="note">这一周的内容还没添加。先用复习模式保持连胜，告诉 Claude「生成第 ${c.week} 周内容」即可补上。</p>`}
    <button class="btn" id="go">${c.data ? "▶ 开始今天的 30 分钟" : "▶ 开始复习"}</button>
    <button class="btn sec" id="mini">⚡ 迷你模式 10 分钟</button>
  </div>
  <div class="card">
    <h3>今日一句 Zin van de dag</h3>
    <div class="nl">${esc(zin[0])}</div><div class="zh">${esc(zin[1])}</div>
    <button class="ib" id="zin" style="margin-top:8px">🔊 听一听</button>
  </div>
  <div class="card stats">
    <div><b>${learnedIds().length}</b><span class="mu">已学单词</span></div>
    <div><b>${dueCards().length}</b><span class="mu">今日待复习</span></div>
    <div><b>${Math.round(S.stats.recSec / 60)}′</b><span class="mu">开口时长</span></div>
  </div>`;
  $("#go").onclick = () => startSession(c.data ? (c.day === 6 ? "boss" : "full") : "mini");
  $("#mini").onclick = () => startSession("mini");
  $("#zin").onclick = () => speak(zin[0]);
}

// ---------- 学习会话 ----------
let SES = null;
function startSession(mode) {
  const c = course();
  const steps = mode === "full" ? ["warm", "vocab", "listen", "speak", "end"]
    : mode === "boss" ? ["warm", "review", "bossquiz", "bosstalk", "end"]
    : ["warm", "review", "end"];
  SES = { mode, c, steps, i: 0, t0: Date.now(), newIds: [] };
  document.body.classList.add("insession");
  // 计时器
  clearInterval(startSession._iv);
  startSession._iv = setInterval(() => { const el = $("#clock"); if (el && SES) { const s = Math.floor((Date.now() - SES.t0) / 1000); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; } }, 1000);
  runStep();
}
const STEPNAME = { warm: "热身 Opwarmen", vocab: "词汇 Woorden", review: "复习 Herhalen", listen: "听力 Luisteren", speak: "口语 Spreken", bossquiz: "Boss 战：词汇大考", bosstalk: "Boss 战：自由讲述", end: "收尾 Afsluiten" };
function head() {
  return `<div class="sess-head"><button class="x" id="quit">✕</button><span>${STEPNAME[SES.steps[SES.i]]}</span><span class="timer" id="clock">0:00</span></div>
  <div class="steps">${SES.steps.map((s, k) => `<i class="${k < SES.i ? "done" : k === SES.i ? "cur" : ""}"></i>`).join("")}</div>`;
}
function bindHead() { $("#quit").onclick = () => { if (confirm("退出本次学习？进度不会记为完成。")) { SES = null; clearInterval(startSession._iv); route(); } }; }
function next() { SES.i++; runStep(); }
function runStep() {
  stopSpeech(); window.scrollTo(0, 0);
  const s = SES.steps[SES.i];
  ({ warm: stepWarm, vocab: stepVocab, review: stepReview, listen: stepListen, speak: stepSpeak, bossquiz: stepBossQuiz, bosstalk: stepBossTalk, end: stepEnd })[s]();
}

// 1. 热身
function stepWarm() {
  const t = today(), zin = ZINNEN[t % ZINNEN.length], k = KLANKEN[(t + S.pos) % KLANKEN.length];
  view.innerHTML = head() + `
  <div class="card"><h3>今日一句</h3><div class="big" style="font-size:24px">${esc(zin[0])}</div><div class="zh">${esc(zin[1])}</div>
    <div class="row" style="margin-top:8px"><button class="ib" id="p1">🔊 正常</button><button class="ib" id="p2">🐢 慢速</button></div>
    ${recHTML("z")}</div>
  <div class="card"><h3>发音小课：<span style="color:var(--or)">${esc(k.k)}</span></h3><p class="mu">${esc(k.tip)}</p>
    <div class="row" style="flex-wrap:wrap">${k.w.map(w => `<button class="ib" data-say="${esc(w)}">🔊 ${esc(w)}</button>`).join("")}</div></div>
  <button class="btn" id="nx">下一步 →</button>`;
  bindHead(); bindRec(view, { z: zin[0] });
  $("#p1").onclick = () => speak(zin[0]); $("#p2").onclick = () => speak(zin[0], { rate: .65 });
  view.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say, { rate: .8 }));
  $("#nx").onclick = next; setTimeout(() => speak(zin[0]), 400);
}

// 2. 词汇：先复习，再学新词，再小测
function stepVocab() {
  const due = dueCards();
  if (due.length && !SES.reviewed) { SES.reviewed = true; return reviewFlow(due.slice(0, 30), stepVocab); }
  const w = SES.c.data, per = S.settings.perDay;
  // 取到今天为止还没学的词（每天少学几个时，剩下的会顺延到后面几天）
  const fresh = w.list.slice(0, SES.c.day * 10 + 10).filter(x => !S.cards[x.id]).slice(0, per);
  if (!fresh.length) { toast("今天的新词都学过了，直接进入听力"); return next(); }
  SES.newIds = fresh.map(x => x.id);
  let k = 0;
  const show = () => {
    const x = fresh[k];
    view.innerHTML = head() + `
    <div class="mu">新词 ${k + 1} / ${fresh.length}</div>
    <div class="card center">
      <div class="big">${esc(x.nl)}</div><div class="nl zh">${esc(x.zh)}</div>
      <button class="ib" id="pw" style="margin-top:8px">🔊 单词</button>
    </div>
    <div class="card"><div class="nl">${esc(x.ex)}</div><div class="zh">${esc(x.exzh)}</div>
      <div class="row" style="margin-top:8px"><button class="ib" id="pe">🔊 例句</button><button class="ib" id="ps">🐢 慢速</button></div>
      ${recHTML("w" + k)}</div>
    <button class="btn" id="nx">${k < fresh.length - 1 ? "记住了，下一个 →" : "开始小测验 →"}</button>`;
    bindHead(); bindRec(view, { ["w" + k]: x.ex });
    $("#pw").onclick = () => speak(x.nl, { rate: .85 }); $("#pe").onclick = () => speak(x.ex); $("#ps").onclick = () => speak(x.ex, { rate: .65 });
    $("#nx").onclick = () => { addCard(x.id); addXP(10, true); k++; k < fresh.length ? show() : quiz(fresh, next); };
    speak(x.nl, { rate: .85 }).then(() => setTimeout(() => speak(x.ex, { queue: true }), 300));
  };
  show();
}
// 听音选义小测
function quiz(items, done, opts = {}) {
  const pool = ALLWORDS(); let k = 0, ok = 0; const qs = shuffle(items);
  const endAt = opts.seconds ? Date.now() + opts.seconds * 1000 : 0;
  const ask = () => {
    if (k >= qs.length || (endAt && Date.now() > endAt)) {
      S.stats.quizOK += ok; save();
      const pct = Math.round(ok / Math.max(1, k) * 100);
      if (opts.record) { S.tests.push({ d: today(), week: SES.c.week, pct }); save(); }
      view.innerHTML = head() + `<div class="card center"><div class="big">${ok} / ${k}</div><p>${pct >= 80 ? "Uitstekend! 太棒了 🎉" : pct >= 60 ? "Goed bezig! 不错 👍" : "Niet erg! 这些词明天会再出现 💪"}</p></div><button class="btn" id="nx">继续 →</button>`;
      bindHead(); if (pct >= 80) confetti(); $("#nx").onclick = done; return;
    }
    const x = qs[k];
    const opts4 = shuffle([x, ...pick(pool.filter(p => p.id !== x.id && p.zh !== x.zh), 3)]);
    view.innerHTML = head() + `<div class="mu">听音选意思 ${k + 1} / ${qs.length}${endAt ? ` · 剩余 <span id="left"></span> 秒` : ""}</div>
      <div class="card center"><button class="ib" id="pa" style="font-size:22px;padding:18px 26px">🔊</button><p class="mu">没听清可以再点</p></div>
      ${opts4.map(o => `<button class="opt" data-id="${o.id}">${esc(o.zh)}</button>`).join("")}`;
    bindHead();
    if (endAt) { const up = () => { const el = $("#left"); if (el) { el.textContent = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); setTimeout(up, 500); } }; up(); }
    $("#pa").onclick = () => speak(x.nl, { rate: .85 }); speak(x.nl, { rate: .85 });
    view.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const right = b.dataset.id === x.id;
      b.classList.add(right ? "ok" : "bad");
      view.querySelector(`.opt[data-id="${x.id}"]`).classList.add("ok");
      view.querySelectorAll(".opt").forEach(z => z.onclick = null);
      if (right) { ok++; addXP(5, true); } else if (S.cards[x.id]) S.cards[x.id].due = today();
      const lbl = document.createElement("div"); lbl.className = "card"; lbl.innerHTML = `<b>${esc(x.nl)}</b> — ${esc(x.zh)}`; view.appendChild(lbl);
      setTimeout(() => { k++; ask(); }, right ? 900 : 1800);
    });
  };
  ask();
}
// SRS 复习流程
function reviewFlow(ids, done) {
  let q = shuffle(ids), n = 0, total = ids.length;
  const show = () => {
    if (!q.length) { toast(`复习完成 ${total} 张 ✓`); return done(); }
    const x = wordById(q[0]);
    view.innerHTML = head() + `<div class="mu">复习卡片 · 剩余 ${q.length}</div>
      <div class="card center"><div class="big">${esc(x.nl)}</div><button class="ib" id="pw">🔊</button>
      <div id="back" style="display:none;margin-top:12px"><div class="nl zh">${esc(x.zh)}</div><hr style="border:0;border-top:1px solid var(--ln)">
      <div>${esc(x.ex || "")}</div><div class="zh">${esc(x.exzh || "")}</div>${x.ex ? `<button class="ib" id="pe" style="margin-top:6px">🔊 例句</button>` : ""}</div></div>
      <button class="btn" id="flip">显示答案</button>
      <div class="grades" id="gr" style="display:none"><button class="g0" data-g="0">忘了</button><button class="g1" data-g="1">模糊</button><button class="g2" data-g="2">记得</button></div>`;
    bindHead();
    $("#pw").onclick = () => speak(x.nl, { rate: .85 }); speak(x.nl, { rate: .85 });
    $("#flip").onclick = () => { $("#back").style.display = ""; $("#flip").style.display = "none"; $("#gr").style.display = "flex"; const pe = $("#pe"); if (pe) pe.onclick = () => speak(x.ex); };
    view.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const g = +b.dataset.g; grade(x.id, g); n++; addXP(g ? 5 : 1, true);
      const id = q.shift(); if (g === 0) q.push(id); // 忘了的本轮末尾再来一次
      show();
    });
  };
  if (!q.length) return done();
  show();
}
function stepReview() {
  const due = dueCards().slice(0, SES.mode === "mini" ? 20 : 40);
  if (!due.length) { toast("今天没有到期的卡片 👍"); return next(); }
  reviewFlow(due, next);
}

// 3. 听力：盲听 → 理解题 → 看文本 → 听写
function stepListen() {
  const d = SES.c.data.dialogues[SES.c.day % 3]; let rate = 1, phase = 0;
  const render = () => {
    const showText = phase >= 2;
    view.innerHTML = head() + `
    <div class="card"><h3>${esc(d.title)}</h3>
      <p class="mu">${["第 1 步：先盲听两遍，不看文字", "第 2 步：回答问题", "第 3 步：看文字再听，点任意一句单独重听", ""][phase] || ""}</p>
      <div class="row"><button class="ib" id="play">▶ 播放</button>
      <select id="rate" style="width:auto">${[.75, 1, 1.25].map(r => `<option value="${r}" ${r === rate ? "selected" : ""}>${r}×</option>`).join("")}</select></div>
      <div id="lines" class="${showText ? "" : "blur"}" style="margin-top:10px">${d.lines.map((l, i) => `<div class="line ${l[0]}" data-i="${i}"><b>${l[0]}</b><span class="t">${esc(l[1])}</span>${showText ? `<div class="zh" style="font-size:14px">${esc(l[2])}</div>` : ""}</div>`).join("")}</div>
    </div>
    <div id="area"></div>`;
    bindHead();
    $("#rate").onchange = e => rate = +e.target.value;
    $("#play").onclick = () => speakLines(d.lines, rate, i => view.querySelectorAll(".line").forEach((el, k) => el.classList.toggle("hl", k === i)));
    if (showText) view.querySelectorAll(".line").forEach(el => el.onclick = () => { const l = d.lines[+el.dataset.i]; speak(l[1], { speaker: l[0], rate }); });
    const area = $("#area");
    if (phase === 0) { area.innerHTML = `<button class="btn" id="nx">听完了，答题 →</button>`; $("#nx").onclick = () => { phase = 1; render(); }; }
    if (phase === 1) {
      area.innerHTML = `<div class="card"><h3>${esc(d.q)}</h3>${d.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}</div>`;
      area.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        const ok = +b.dataset.i === d.answer; b.classList.add(ok ? "ok" : "bad");
        area.querySelector(`.opt[data-i="${d.answer}"]`).classList.add("ok");
        if (ok) addXP(10); setTimeout(() => { phase = 2; render(); }, 1200);
      });
    }
    if (phase === 2) { area.innerHTML = `<button class="btn" id="nx">开始听写 →</button>`; $("#nx").onclick = () => { phase = 3; dictation(); }; }
  };
  const dictation = () => {
    const pickL = pick(d.lines.filter(l => l[1].split(" ").length >= 3), 2); let k = 0;
    const one = () => {
      if (k >= pickL.length) { addXP(20); return next(); }
      const l = pickL[k];
      view.innerHTML = head() + `<div class="card"><h3>听写 ${k + 1} / ${pickL.length}</h3><p class="mu">听这句话，把它打出来（大小写和标点不计）</p>
        <div class="row"><button class="ib" id="pa">🔊 播放</button><button class="ib" id="ps">🐢 慢速</button></div>
        <input type="text" id="inp" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Typ hier…" style="margin-top:10px">
        <div id="fb" class="diff" style="margin-top:10px"></div></div>
        <button class="btn" id="chk">检查</button>`;
      bindHead();
      $("#pa").onclick = () => speak(l[1]); $("#ps").onclick = () => speak(l[1], { rate: .6 }); speak(l[1]);
      $("#chk").onclick = () => {
        const want = norm(l[1]).split(" "), got = norm($("#inp").value).split(" ");
        const ok = want.map((w, i) => got[i] === w);
        $("#fb").innerHTML = want.map((w, i) => `<span class="${ok[i] ? "ok" : "bad"}">${esc(w)}</span>`).join("") + `<div class="zh" style="margin-top:6px">${esc(l[2])}</div>`;
        const all = ok.every(Boolean); if (all) { S.stats.dictOK++; save(); addXP(10); }
        $("#chk").textContent = "下一句 →"; $("#chk").onclick = () => { k++; one(); };
      };
    };
    one();
  };
  render();
}

// 4. 口语：影子跟读 + 回答问题
function stepSpeak() {
  const d = SES.c.data.dialogues[SES.c.day % 3], w = SES.c.data;
  const lines = d.lines.filter(l => l[0] === "B").slice(0, 4);
  const qs = pick(w.questions, 2);
  const targets = {}; lines.forEach((l, i) => targets["s" + i] = l[1]);
  view.innerHTML = head() + `
  <div class="card"><h3>影子跟读：你来演 B</h3><p class="mu">先听原声，再录自己的，回放对比语调。${ASR && S.settings.asr ? "也可以点「打分」让手机识别你的发音。" : ""}</p></div>
  ${lines.map((l, i) => `<div class="card"><div class="nl">${esc(l[1])}</div><div class="zh">${esc(l[2])}</div>
    <div class="row" style="margin-top:8px"><button class="ib" data-say="${i}">🔊 原声</button><button class="ib" data-slow="${i}">🐢</button></div>${recHTML("s" + i)}</div>`).join("")}
  <div class="card"><h3>回答问题（随便说，越多越好）</h3>
  ${qs.map((q, i) => `<div style="margin:10px 0"><div class="nl">${esc(q[0])}</div><div class="zh">${esc(q[1])}</div>
    <button class="ib" data-q="${i}" style="margin-top:6px">🔊 听问题</button>${recHTML("q" + i)}</div>`).join("")}</div>
  <button class="btn" id="nx">完成口语 →</button>`;
  bindHead(); bindRec(view, targets);
  view.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(lines[+b.dataset.say][1], { speaker: "B" }));
  view.querySelectorAll("[data-slow]").forEach(b => b.onclick = () => speak(lines[+b.dataset.slow][1], { speaker: "B", rate: .65 }));
  view.querySelectorAll("[data-q]").forEach(b => b.onclick = () => speak(qs[+b.dataset.q][0]));
  $("#nx").onclick = () => { addXP(20); next(); };
}

// Boss 战
function stepBossQuiz() {
  const items = pick(SES.c.data.list, 20);
  view.innerHTML = head() + `<div class="card center"><div style="font-size:60px">🐉</div><h2>本周词汇大考</h2><p class="mu">20 题听音选意思，限时 3 分钟。正确率 80% 以上打败 Boss！</p></div><button class="btn" id="go">开战！</button>`;
  bindHead(); $("#go").onclick = () => quiz(items, next, { seconds: 180, record: true });
}
function stepBossTalk() {
  const b = SES.c.data.boss;
  view.innerHTML = head() + `<div class="card"><h3>自由讲述 1 分钟</h3><div class="big" style="font-size:24px">${esc(b.topic)}</div><div class="zh">${esc(b.zh)}</div>
    <p class="mu">提示词：${b.prompts.map(esc).join(" · ")}</p><button class="ib" id="pt">🔊 听题目</button>${recHTML("boss")}
    <p class="mu">讲满 1 分钟再停。这段录音很适合和第 4、8、12 周的对比。</p></div>
    <button class="btn" id="nx">讲完了 →</button>`;
  bindHead(); bindRec(view, {}); $("#pt").onclick = () => speak(b.topic);
  $("#nx").onclick = () => { addXP(30); next(); };
}

// 5. 收尾
function stepEnd() {
  let ws = SES.newIds.map(wordById).filter(Boolean);
  if (ws.length < 3) ws = pick(learnedIds().map(wordById), 3);
  ws = ws.slice(0, 3);
  view.innerHTML = head() + `<div class="card"><h3>最后一步：用这 ${ws.length} 个词说一句关于你自己的话</h3>
    <div class="row" style="flex-wrap:wrap">${ws.map(w => `<button class="ib" data-say="${esc(w.nl)}">${esc(w.nl)}</button>`).join("")}</div>
    <p class="mu">例：${ws[0] ? esc(ws[0].ex) : "Ik woon in Eindhoven."}</p>${recHTML("end")}</div>
    <button class="btn" id="fin">🎉 完成今天</button>`;
  bindHead(); bindRec(view, {});
  view.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say));
  $("#fin").onclick = finish;
}
function finish() {
  clearInterval(startSession._iv);
  const t = today(), mins = Math.max(1, Math.min(90, Math.round((Date.now() - SES.t0) / 60000)));
  S.history[t] = (S.history[t] || 0) + mins; S.stats.minutes += mins; S.stats.sessions++;
  // 连胜
  let rainMsg = "";
  if (S.lastDate !== t) {
    const gap = S.lastDate == null ? 99 : t - S.lastDate;
    if (gap === 1) S.streak++;
    else if (gap === 2 && S.rainUsedWeek !== isoWeek(t)) { S.streak++; S.rainUsedWeek = isoWeek(t); rainMsg = "☔ 用掉了本周的雨天卡，连胜保住了！"; }
    else S.streak = 1;
    S.lastDate = t; S.best = Math.max(S.best, S.streak);
  }
  if (SES.mode !== "mini") S.pos++;
  save(); addXP(50, true);
  const nb = checkBadges();
  view.innerHTML = `<div class="card center" style="margin-top:30px"><div style="font-size:64px">${tulip()}</div>
    <h1>Goed gedaan, Jane!</h1><p>今天学习 ${mins} 分钟 · 连胜 <b>${S.streak}</b> 天</p>${rainMsg ? `<p class="note">${rainMsg}</p>` : ""}
    ${nb.length ? `<p>新徽章：${nb.map(b => `${b.e} ${b.n}`).join("、")}</p>` : ""}
    <p class="mu">${S.streak === 7 ? "郁金香发芽一周了 🌷" : "明天见！Tot morgen!"}</p></div>
    <button class="btn" id="home">回到首页</button>`;
  confetti(); SES = null; renderTop();
  $("#home").onclick = route;
}

// ---------- 徽章 ----------
const BADGES = [
  { id: "w100", e: "🐣", n: "Eerste woordjes", d: "学满 100 个词", ok: () => learnedIds().length >= 100 },
  { id: "w500", e: "📖", n: "Woordenboek", d: "学满 500 个词", ok: () => learnedIds().length >= 500 },
  { id: "s7", e: "🌷", n: "Gezellig", d: "连胜 7 天", ok: () => S.best >= 7 },
  { id: "s30", e: "🌸", n: "Volhouder", d: "连胜 30 天", ok: () => S.best >= 30 },
  { id: "rec60", e: "🗣️", n: "Spraakwaterval", d: "累计录音 60 分钟", ok: () => S.stats.recSec >= 3600 },
  { id: "dict50", e: "👂", n: "Oorwurm", d: "听写 50 句全对", ok: () => S.stats.dictOK >= 50 },
  { id: "task10", e: "🧇", n: "Echte Brabander", d: "完成 10 个生活任务", ok: () => Object.keys(S.tasks).length >= 10 },
  { id: "boss", e: "🐉", n: "Drakendoder", d: "Boss 战正确率 ≥ 80%", ok: () => S.tests.some(x => x.pct >= 80) },
  { id: "h10", e: "⏱️", n: "Tien uur", d: "累计学习 10 小时", ok: () => S.stats.minutes >= 600 }
];
function checkBadges() {
  const got = [];
  BADGES.forEach(b => { if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = today(); got.push(b); } });
  if (got.length) save(); return got;
}

// ---------- 词汇页 ----------
function renderWords() {
  const ids = learnedIds();
  view.innerHTML = `<h1>Woorden</h1>
  <div class="card stats"><div><b>${ids.length}</b><span class="mu">已学</span></div><div><b>${dueCards().length}</b><span class="mu">待复习</span></div><div><b>${ids.filter(i => S.cards[i].i >= 21).length}</b><span class="mu">已牢记</span></div></div>
  <button class="btn" id="rv">🔁 现在复习到期卡片</button>
  <div class="card"><h3>添加自己的生词</h3><p class="mu">生活中碰到的词，加进来就会进入复习。</p>
    <input type="text" id="anl" placeholder="荷兰语，如 de fiets" autocapitalize="off"><div style="height:8px"></div>
    <input type="text" id="azh" placeholder="中文意思"><div style="height:8px"></div>
    <input type="text" id="aex" placeholder="例句（可选）" autocapitalize="off">
    <button class="btn sec" id="add">＋ 加入词卡</button></div>
  <div class="card"><input type="text" id="q" placeholder="搜索已学单词…" autocapitalize="off"><div id="wl"></div></div>`;
  const list = () => {
    const q = norm($("#q").value || "");
    const ws = ids.map(wordById).filter(w => !q || norm(w.nl + " " + w.zh).includes(q)).slice(0, 200);
    $("#wl").innerHTML = ws.map(w => `<div class="wl"><div><b>${esc(w.nl)}</b> <span class="zh">${esc(w.zh)}</span> ${w.id.startsWith("c") ? `<span class="tag">我的</span>` : ""}</div><button class="ib" data-say="${esc(w.nl)}">🔊</button></div>`).join("") || `<p class="mu">还没有单词，开始今天的课程吧。</p>`;
    $("#wl").querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say));
  };
  $("#q").oninput = list; list();
  $("#rv").onclick = () => {
    const due = dueCards(); if (!due.length) return toast("没有到期的卡片 👍");
    SES = { mode: "review", c: course(), steps: ["review"], i: 0, t0: Date.now(), newIds: [] };
    document.body.classList.add("insession"); reviewFlow(due.slice(0, 40), () => { SES = null; route(); });
  };
  $("#add").onclick = () => {
    const nl = $("#anl").value.trim(), zh = $("#azh").value.trim();
    if (!nl || !zh) return toast("请填写荷兰语和中文");
    const id = "c-" + Date.now(); S.custom.push({ id, nl, zh, ex: $("#aex").value.trim(), exzh: "", week: 0 });
    S.cards[id] = { i: 0, e: 2.5, r: 0, l: 0, due: today() }; S.stats.newWords++; save(); addXP(10); renderWords();
  };
}

// ---------- 成就页 ----------
function renderTrophy() {
  const t = today(), days = [...Array(14)].map((_, i) => t - 13 + i), mx = Math.max(30, ...days.map(d => S.history[d] || 0));
  const lifeIdx = isoWeek(t) % LIFE_TASKS.length;
  view.innerHTML = `<h1>Prestaties</h1>
  <div class="card stats"><div><b>${S.best}</b><span class="mu">最长连胜</span></div><div><b>${Math.round(S.stats.minutes / 60 * 10) / 10}h</b><span class="mu">总时长</span></div><div><b>${S.stats.sessions}</b><span class="mu">完成课程</span></div></div>
  <div class="card"><h3>最近 14 天（分钟）</h3><div class="hist">${days.map(d => `<i style="height:${(S.history[d] || 0) / mx * 100}%" title="${S.history[d] || 0}"></i>`).join("")}</div></div>
  <div class="card"><h3>徽章</h3><div class="badges">${BADGES.map(b => `<div class="badge ${S.badges[b.id] ? "" : "lock"}"><span class="e">${b.e}</span><b>${b.n}</b><div class="mu" style="font-size:11px">${b.d}</div></div>`).join("")}</div></div>
  <div class="card"><h3>生活任务 · 每周六挑一个</h3><p class="mu">本周推荐：第 ${lifeIdx + 1} 个。完成一个 +100 XP。</p>
    ${LIFE_TASKS.map((x, i) => `<div class="task ${S.tasks[i] ? "done" : ""}"><div style="flex:1">${i === lifeIdx ? "⭐ " : ""}${esc(x)}${S.tasks[i] ? `<div class="mu">已完成</div>` : ""}</div>${S.tasks[i] ? "✅" : `<button class="ib" data-task="${i}">完成</button>`}</div>`).join("")}</div>
  ${S.tests.length ? `<div class="card"><h3>Boss 战记录</h3>${S.tests.slice(-12).reverse().map(x => `<div class="wl"><span>第 ${x.week} 周</span><b>${x.pct}%</b></div>`).join("")}</div>` : ""}`;
  view.querySelectorAll("[data-task]").forEach(b => b.onclick = () => { S.tasks[b.dataset.task] = today(); save(); addXP(100); confetti(); checkBadges(); renderTrophy(); });
}

// ---------- 设置页 ----------
function renderSettings() {
  loadVoices();
  view.innerHTML = `<h1>Instellingen</h1>
  <button class="btn" id="diag">🔧 声音与麦克风自检</button>
  <div class="card"><h3>声音</h3>
    ${VOICES.length ? `<select id="vc">${VOICES.map(v => `<option ${v.name === S.settings.voice ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select>`
      : `<p class="note">没有找到荷兰语声音。请在 iPhone 设置 → 辅助功能 → 朗读内容 → 声音 → 荷兰语 中下载 Xander 或 Ellen（增强版）。</p>`}
    <p class="mu" style="margin-top:12px">语速：<b id="rv">${S.settings.rate}</b>×</p>
    <input type="range" id="rt" min="0.6" max="1.3" step="0.05" value="${S.settings.rate}" style="width:100%">
    <button class="btn sec" id="test">🔊 试听</button></div>
  <div class="card"><h3>学习</h3>
    <p class="mu">每天新词数量：<b id="pv">${S.settings.perDay}</b></p>
    <input type="range" id="pd" min="5" max="10" step="1" value="${S.settings.perDay}" style="width:100%">
    ${ASR ? `<label class="row" style="margin-top:10px"><input type="checkbox" id="asr" ${S.settings.asr ? "checked" : ""}> 显示「打分」按钮（语音识别）</label>` : `<p class="mu">此设备不支持网页语音识别，口语练习使用录音回放。</p>`}
    <p class="mu" style="margin-top:12px">当前进度：第 ${course().week} 周 ${DAYNAMES[course().day]}</p>
    <div class="row"><button class="ib" id="back">◀ 退一天</button><button class="ib" id="fwd">跳一天 ▶</button></div></div>
  <div class="card"><h3>备份</h3><p class="mu">学习记录只存在这台手机上。换手机或清理 Safari 前请先导出。</p>
    <button class="btn sec" id="exp">⬇ 导出备份</button>
    <label class="btn sec" style="text-align:center">⬆ 导入备份<input type="file" id="imp" accept="application/json,.json" style="display:none"></label>
    <button class="btn ghost" id="reset">清空全部数据</button></div>
  <p class="mu center">Dagelijks Nederlands · 内容：第 1–${WEEKS.length} 周</p>`;
  const vc = $("#vc"); if (vc) vc.onchange = () => { S.settings.voice = vc.value; save(); speak("Hallo! Zo klink ik."); };
  $("#rt").oninput = e => { S.settings.rate = +e.target.value; $("#rv").textContent = S.settings.rate; save(); };
  $("#pd").oninput = e => { S.settings.perDay = +e.target.value; $("#pv").textContent = S.settings.perDay; save(); };
  const a = $("#asr"); if (a) a.onchange = () => { S.settings.asr = a.checked; save(); };
  $("#diag").onclick = renderDiag;
  $("#test").onclick = () => speak("Goedemorgen! Ik leer elke dag een beetje Nederlands.");
  $("#back").onclick = () => { S.pos = Math.max(0, S.pos - 1); save(); renderSettings(); };
  $("#fwd").onclick = () => { S.pos++; save(); renderSettings(); };
  $("#exp").onclick = async () => {
    const blob = new Blob([JSON.stringify(S)], { type: "application/json" }), name = `dagelijks-nl-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { } }
    const url = URL.createObjectURL(blob), l = document.createElement("a"); l.href = url; l.download = name; l.click();
  };
  $("#imp").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const d = JSON.parse(t); if (!d.cards) throw 0; S = Object.assign(structuredClone(DEFAULT), d); save(); toast("导入成功"); route(); })
      .catch(() => toast("文件格式不对"));
  };
  $("#reset").onclick = () => { if (confirm("确定清空所有学习记录？不可恢复。")) { localStorage.removeItem(KEY); location.reload(); } };
}


// ---------- 自检页 ----------
function renderDiag() {
  loadVoices();
  const ua = navigator.userAgent, ios = (ua.match(/OS (\d+)_(\d+)/) || []).slice(1).join(".");
  const info = [
    ["iOS 版本", ios || "（非 iOS）"],
    ["打开方式", (navigator.standalone || matchMedia("(display-mode: standalone)").matches) ? "主屏幕 app" : "浏览器"],
    ["https", location.protocol === "https:" ? "是" : "否 ⚠️（录音需要 https）"],
    ["荷兰语声音", VOICES.length ? VOICES.map(v => v.name).join(", ") : "无 ⚠️"],
    ["音频通道 API", navigator.audioSession ? "支持" : "不支持（静音键打开时可能没声音）"],
    ["录音 MediaRecorder", window.MediaRecorder ? "支持" : "不支持 ⚠️"],
    ["语音识别", ASR ? "有" : "无"]
  ];
  view.innerHTML = `<h1>自检</h1>
  <div class="card">${info.map(([k, v]) => `<div class="wl"><span class="mu">${k}</span><span style="text-align:right;max-width:60%">${esc(v)}</span></div>`).join("")}</div>
  <div class="card"><h3>1. 朗读</h3><p class="mu">点按钮后应听到 “Hallo Jane, dit is een test.”</p>
    <button class="ib" id="t1">🔊 测试朗读</button><div class="mu" id="r1"></div></div>
  <div class="card"><h3>2. 录音与回放</h3><p class="mu">点「录音」说一句话，再点「停止」，然后点「回放」。</p>${recHTML("diag")}<div class="mu" id="r2"></div></div>
  <div class="card"><h3>3. 语音识别</h3><p class="mu">点按钮后说 “Goedemorgen”。</p>${ASR ? `<button class="ib" id="t3">✓ 测试识别</button>` : "此设备没有网页语音识别"}<div class="mu" id="r3"></div></div>
  <div class="card"><h3>检查结果</h3><pre id="rep" style="white-space:pre-wrap;font-size:12px;margin:0"></pre>
    <button class="btn sec" id="copy">复制结果发给 Claude</button></div>
  <button class="btn ghost" id="back">← 返回设置</button>`;
  bindRec(view, {});
  const rep = () => { $("#rep").textContent = info.map(x => x.join(": ")).join("\n") + `\n朗读错误: ${DIAG.ttsErr || "无"}\n录音错误: ${DIAG.recErr || "无"}\n回放错误: ${DIAG.playErr || "无"}\n识别错误: ${DIAG.asrErr || "无"}\nUA: ${ua}`; };
  rep(); setInterval(() => $("#rep") && rep(), 1000);
  $("#t1").onclick = () => {
    let started = false; $("#r1").textContent = "播放中…";
    speak("Hallo Jane, dit is een test.", { onstart: () => started = true }).then(() => {
      $("#r1").textContent = started ? "✅ 朗读事件正常。如果没听到声音：检查音量和静音键" : `⚠️ 朗读没有开始${DIAG.ttsErr ? "（" + DIAG.ttsErr + "）" : ""}。请检查是否安装了荷兰语声音，或重启 app 再试`;
    });
  };
  const t3 = $("#t3"); if (t3) t3.onclick = () => listen(t3, (txt, err) => { $("#r3").textContent = err || (txt ? "✅ 识别到：" + txt : "没识别到内容"); });
  $("#copy").onclick = () => { navigator.clipboard.writeText($("#rep").textContent).then(() => toast("已复制"), () => toast("复制失败，请截图")); };
  $("#back").onclick = renderSettings;
}

// ---------- 启动 ----------
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
// 连胜检查：断了两天以上就提示
(function () {
  const t = today();
  if (S.lastDate != null && t - S.lastDate > 2 && S.streak > 0) { S.streak = 0; save(); setTimeout(() => toast("连胜断了，没关系，今天重新开始 🌱"), 600); }
})();
route();
