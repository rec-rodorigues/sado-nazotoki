// =========================================
// バグりんのいたずら（全ページ共通のおまけ）
//   1. カーソル泥棒        … ときどきカーソルがバグりんになる
//   2. 逃げるボタン        … class="dodgy" のボタンは1回目だけ逃げる（問題の「とじる」は3回に1回くらい）
//   4. 放置すると寝る      … しばらく操作がないと寝る
//   6. 偽の警告ポップアップ … たまに出る（変顔つき・最大2回）
//  12. 時間経過の煽り      … 開始から○分でひとこと
// =========================================
(function () {
  const B = window.Bugrin;
  if (!B) return;
  const FUN = {
    cursorEvery: [70, 120],     // 秒：カーソル泥棒の間隔（ランダム）
    cursorFor: 5,               // 秒：泥棒されている時間
    sleepAfter: 60,             // 秒：放置で寝るまで
    warnFirst: 4 * 60,          // 秒：最初の偽警告まで（開始から）
    warnEvery: [5 * 60, 8 * 60], // 秒：偽警告の間隔
    warnMax: 2                  // 回：偽警告は最大この回数まで
  };
  function active() {
    const st = B.load();
    return !st.defeated && document.body.classList.contains("hacked");
  }
  function busy() {
    // 問題を見ている・バトル中・説明中は邪魔しない
    if (document.querySelector(".pz-overlay.show, .intro.show, #intro.show, .ending.show, .fakewarn.show")) return true;
    return !!(window.BugrinBattle && window.BugrinBattle.busy());
  }
  function rand(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- 1. カーソル泥棒 ----------
  function cursorLoop() {
    setTimeout(function () {
      if (active() && !busy() && !document.hidden) {
        document.body.classList.add("cursor-bug");
        B.say(pick(["このカーソル、ちょっと借りるね〜", "カーソルいただきっ！", "ボクがカーソルだよ〜"]), "pupu", 2500);
        setTimeout(function () { document.body.classList.remove("cursor-bug"); }, FUN.cursorFor * 1000);
      }
      cursorLoop();
    }, rand(FUN.cursorEvery) * 1000);
  }

  // ---------- 2. 逃げるボタン ----------
  const dodged = new Set();
  function dodgeKey(el) { return el.id || el.className.replace(/\s+/g, "."); }
  function jump(el) {
    // 逃げた先が親の枠や画面の外に出て押せなくならないように、行ける方向に逃げる
    const r = el.getBoundingClientRect(), p = (el.parentElement || document.body).getBoundingClientRect();
    const box = { l: Math.max(p.left, 0) + 4, r: Math.min(p.right, window.innerWidth) - 4, t: Math.max(p.top, 0) + 2, b: Math.min(p.bottom, window.innerHeight) - 2 };
    function pickD(lo, hi, minA, maxA) {
      const a = minA + Math.random() * (maxA - minA);
      const dirs = [-1, 1].filter(function (s) { return s < 0 ? lo >= a : hi >= a; });
      if (dirs.length) return dirs[Math.floor(Math.random() * dirs.length)] * a;
      return lo > hi ? -Math.max(0, lo) : Math.max(0, hi);
    }
    const dx = pickD(r.left - box.l, box.r - r.right, 50, 110);
    const dy = pickD(r.top - box.t, box.b - r.bottom, 10, 30);
    el.style.transition = "transform .18s cubic-bezier(.3,1.6,.6,1)";
    el.style.transform = "translate(" + dx + "px," + dy + "px) rotate(" + (dx > 0 ? 8 : -8) + "deg)";
    B.say(pick(["おっと、押させないよ〜", "ヒョイッ", "そのボタン、逃げまーす"]), "nigeru", 1800);
  }
  function dodge(e) {
    if (!active()) return;
    const el = e.target.closest && e.target.closest(".dodgy");
    if (!el) return;
    const k = dodgeKey(el);
    if (dodged.has(k)) {
      if (e.type === "click" && el.dataset.jumped === "1") { el.dataset.jumped = "2"; B.say("しょうがないなー", "shibushibu", 1800); }
      return;
    }
    // マウスは近づいた時点で、タッチは1回目のタップで逃げる
    if (e.type === "pointerover" && e.pointerType !== "mouse") return;
    dodged.add(k);
    el.dataset.jumped = "1";
    jump(el);
    if (e.type === "click") { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  }
  document.addEventListener("pointerover", dodge, true);
  document.addEventListener("click", dodge, true);

  // ---------- 4. 放置すると寝る ----------
  let lastAct = Date.now(), sleeping = false;
  function wake() {
    lastAct = Date.now();
    if (!sleeping) return;
    sleeping = false;
    document.body.classList.remove("dozing");
    document.dispatchEvent(new CustomEvent("bugrin:wake"));
    B.say(pick(["ね、寝てないし！", "…はっ！ 寝てない寝てない！", "ちょ、急に動かないでよ！"]), "bikkuri", 2500);
  }
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) {
    document.addEventListener(t, wake, { passive: true, capture: true });
  });
  setInterval(function () {
    if (sleeping || !active() || busy()) return;
    if (Date.now() - lastAct > FUN.sleepAfter * 1000) {
      sleeping = true;
      document.body.classList.add("dozing");
      document.dispatchEvent(new CustomEvent("bugrin:sleep"));
      B.say("zzz… みんなが解けないから、ひまで寝ちゃう…", "neoki", 600000);
    }
  }, 2000);

  // ---------- 6. 偽の警告ポップアップ ----------
  function showWarn() {
    let w = document.getElementById("fakewarn");
    if (!w) {
      w = document.createElement("div");
      w.id = "fakewarn";
      w.className = "fakewarn";
      w.innerHTML = '<div class="fw-box"><div class="fw-bar">⚠ セキュリティ警告</div>' +
        '<div class="fw-main"><img src="' + B.face("hengao") + '" alt="">' +
        '<div><b>ウイルスが検出されました！</b><p>このサイトはウイルスに感染しています。<br>今すぐ対処してください。</p></div></div>' +
        '<div class="fw-btns"><button type="button">OK</button><button type="button">はい</button></div>' +
        '<div class="fw-after">知ってる〜 ぷぷっ</div></div>';
      w.addEventListener("click", function (e) {
        if (!e.target.closest("button")) return;
        w.classList.add("answered");
        setTimeout(function () { w.classList.remove("show", "answered"); }, 1400);
      });
      document.body.appendChild(w);
    }
    w.classList.add("show");
  }
  function warnLoop() {
    setInterval(function () {
      if (!active() || busy() || document.hidden) return;
      const st = B.load();
      const now = Date.now();
      const start = st.startedAt || now;
      if (now - start < FUN.warnFirst * 1000) return;
      const next = B.getItem("prepla-bugrin-warn-next") || 0;
      if (now < next || (st.warnCount || 0) >= FUN.warnMax) return;
      B.setItem("prepla-bugrin-warn-next", now + rand(FUN.warnEvery) * 1000);
      st.warnCount = (st.warnCount || 0) + 1;
      B.save(st);
      showWarn();
    }, 5000);
  }

  // ---------- 12. 時間経過の煽り ----------
  // [分, 進み具合がこれ未満のときのセリフ, それ以上のときのセリフ]
  const TIME_LINES = [
    [10, 0.15, "10分たったけど、まだそれだけ？ ぷぷっ", "10分でそこまで…？ ま、まぐれだよね"],
    [20, 0.4, "20分経過〜。半分も解けてないじゃん", "20分でここまで…ちょっと早くない？"],
    [30, 0.6, "30分たったよ〜。このサイト、もうボクのものだね", "30分で…うそでしょ…"],
    [40, 0.85, "あと10分くらい？ ムリムリ〜", "ちょ、ちょっと待って、早すぎない！？"],
    [50, 1.01, "時間切れ〜？ ボクの勝ちかな〜", "まだやるの…？"]
  ];
  function timeLoop() {
    setInterval(function () {
      if (!active() || document.hidden) return;
      const st = B.load();
      if (!st.startedAt) return;
      st.timeSaid = st.timeSaid || {};
      const min = (Date.now() - st.startedAt) / 60000;
      for (const t of TIME_LINES) {
        if (min >= t[0] && !st.timeSaid[t[0]]) {
          st.timeSaid[t[0]] = 1;
          // 遅れて開いたページで古い分をまとめて言わないよう、最新の1つだけ話す
          const later = TIME_LINES.some(function (u) { return u[0] > t[0] && min >= u[0]; });
          B.save(st);
          if (!later) B.say(B.ratio(st) < t[1] ? t[2] : t[3], B.ratio(st) < t[1] ? "pupu" : "aseri", 5000);
          return;
        }
      }
    }, 4000);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const st = B.load();
    // 開始時刻：最初にサイトを開いたとき
    if (!st.startedAt && !st.defeated) { st.startedAt = Date.now(); B.save(st); }
    cursorLoop();
    warnLoop();
    timeLoop();
  });
  window.BugrinFun = { showWarn: showWarn, FUN: FUN };
})();
