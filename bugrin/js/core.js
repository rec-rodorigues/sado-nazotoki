// =========================================
// バグリン謎解き：全ページ共通
//   ・進み具合の保存（この端末の localStorage）
//   ・答えの判定（js/locks.js のハッシュと照合）
//   ・ヘッダー／フッターの表示、直った部分の切り替え
//   ・画面の端にいるバグリン
// =========================================
(function () {
  const LOCKS = window.BUGRIN_LOCKS || [];
  const KEY = "bugrin-progress-v1";
  const LOGKEY = "bugrin-console-v1";   // 修理用画面の履歴
  const PUZZLES = window.BUGRIN_PUZZLES || {};
  const CONFIG = {
    sequential: true, // true: セクション1が終わるまでセクション2のロックは外せない
    // 総当たり対策：同じロックを windowMs 以内に misses 回まちがえると、lockMs のあいだ受け付けない
    jam: { misses: 5, windowMs: 2 * 60 * 1000, lockMs: 60 * 1000 }
  };

  // ---------- 進み具合 ----------
  // ふつうは localStorage。使えない環境（埋め込み表示など）では window.name に退避
  const LS = (function () {
    try { localStorage.setItem("bugrin-test", "1"); localStorage.removeItem("bugrin-test"); return true; }
    catch (e) { return false; }
  })();
  function nameObj() {
    try { const w = JSON.parse(window.name || "{}"); return (w && typeof w === "object") ? w : {}; }
    catch (e) { return {}; }
  }
  function getItem(k) {
    if (LS) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    const v = nameObj()[k]; return v === undefined ? null : v;
  }
  function setItem(k, v) {
    if (LS) {
      try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return; }
      catch (e) { /* 下へ */ }
    }
    const w = nameObj();
    if (v == null) delete w[k]; else w[k] = v;
    try { window.name = JSON.stringify(w); } catch (e) { /* あきらめる */ }
  }
  function load() {
    const v = getItem(KEY);
    const st = (v && v.solved) ? v : { solved: {}, introSeen: false, defeated: false };
    st.seen = st.seen || {};
    return st;
  }
  function save(st) { setItem(KEY, st); }
  function reset() { setItem(KEY, null); setItem(LOGKEY, null); }

  // ---------- 答えの判定 ----------
  function normalize(text) {
    let t = String(text || "").normalize("NFKC").toLowerCase();
    t = t.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    return t.replace(/[\s・、。,.!！?？「」『』()（）\-]/g, "");
  }
  async function hash(salt, text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bugrin:" + salt + ":" + normalize(text)));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  function findLock(id) {
    id = String(id || "").normalize("NFKC").toUpperCase();
    return LOCKS.find(function (l) { return l.id.toUpperCase() === id; });
  }
  function progress(sec, st) {
    st = st || load();
    const list = LOCKS.filter(function (l) { return l.sec === sec && !l.final; });
    const fin = LOCKS.find(function (l) { return l.sec === sec && l.final; });
    return {
      done: list.filter(function (l) { return st.solved[l.id]; }).length,
      total: list.length,
      finalOpen: !!fin && list.every(function (l) { return st.solved[l.id]; }),
      finalSolved: !!fin && !!st.solved[fin.id]
    };
  }
  function ratio(st) {
    st = st || load();
    return LOCKS.filter(function (l) { return st.solved[l.id]; }).length / Math.max(1, LOCKS.length);
  }
  // 戻り値 status: ok / wrong / nolock / already / closed0 / closed1 / notyet / jammed
  async function tryUnlock(id, answer) {
    const st = load();
    const lock = findLock(id);
    if (!lock) return { status: "nolock" };
    if (st.solved[lock.id]) return { status: "already", lock: lock };
    if (lock.sec >= 1 && !st.solved["0"]) return { status: "closed0", lock: lock };
    if (CONFIG.sequential && lock.sec === 2 && !progress(1, st).finalSolved) return { status: "closed1", lock: lock };
    if (lock.final && !progress(lock.sec, st).finalOpen) return { status: "notyet", lock: lock };
    st.miss = st.miss || {}; st.jam = st.jam || {};
    const now = Date.now();
    if (st.jam[lock.id] && st.jam[lock.id] > now) return { status: "jammed", lock: lock, wait: Math.ceil((st.jam[lock.id] - now) / 1000) };
    if ((await hash(lock.id, answer)) !== lock.hash) {
      const J = CONFIG.jam;
      const list = (st.miss[lock.id] || []).filter(function (t) { return now - t < J.windowMs; });
      list.push(now);
      let jammed = false;
      if (list.length >= J.misses) { st.jam[lock.id] = now + J.lockMs; st.miss[lock.id] = []; jammed = true; }
      else st.miss[lock.id] = list;
      st.wrongStreak = (st.wrongStreak || 0) + 1;
      save(st);
      return { status: "wrong", lock: lock, jammedNow: jammed, wait: Math.ceil(J.lockMs / 1000), streak: st.wrongStreak };
    }
    st.wrongStreak = 0;
    st.solved[lock.id] = Date.now();
    save(st);
    return { status: "ok", lock: lock };
  }
  async function staffReset(pass) {
    if ((await hash("staff", pass)) !== window.BUGRIN_STAFF) return false;
    reset();
    return true;
  }

  // ---------- 画面 ----------
  const NAV = [
    ["index.html", "ホーム"], ["katsudo.html", "活動記録"], ["gallery.html", "ギャラリー"], ["manual.html", '<span class="n">修理手順書</span><span class="h">見ないでいいやつ</span>']
  ];
  function renderChrome() {
    const here = location.pathname.split("/").pop() || "index.html";
    const h = document.getElementById("site-header");
    if (h) {
      h.innerHTML =
        '<header class="site">' +
        '<a class="logo" href="index.html" data-lock="1">' +
        '<span class="rec">REC</span><span class="bug h">BUG</span>' +
        '<small><span class="old">環境×地域活性</span><span class="new h">感情×地域破壊</span></small>' +
        '<span class="lockmark">🔒 ロック1</span><span class="fixedmark">修理済み</span></a>' +
        "<nav>" + NAV.map(function (n) {
          const on = (here === n[0] || (n[0] === "katsudo.html" && here === "natsu.html")) ? ' class="on"' : "";
          return '<a href="' + n[0] + '"' + on + ">" + n[1] + "</a>";
        }).join("") + "</nav></header>";
    }
    const f = document.getElementById("site-footer");
    if (f) {
      f.innerHTML =
        '<footer class="site"><a class="copy" href="repair.html" title="">©</a> 2026 ' +
        '<span class="h">バグリン（無断転載していいよ）</span><span class="n">環境ロドリゲス REC</span></footer>';
    }
  }
  function apply() {
    const st = load();
    const done = !!st.defeated;
    document.body.classList.toggle("hacked", !done);
    document.body.classList.toggle("restored", done);
    document.querySelectorAll("[data-lock]").forEach(function (el) {
      el.classList.toggle("fixed", done || !!st.solved[el.getAttribute("data-lock")]);
    });
    renderPuzzleList(st);
    document.dispatchEvent(new CustomEvent("bugrin:apply", { detail: st }));
  }

  // ---------- バグリン ----------
  const FACES = {
    niyari: "niyari", pupu: "pupu", chi: "chi", wink: "wink", doya: "doya", shibushibu: "shibushibu",
    aseri: "aseri", nigeru: "nigeru", bikkuri: "bikkuri", guttari1: "guttari1", guttari2: "guttari2",
    taiji: "taiji", peace: "peace", kime: "kime", hengao: "hengao", neoki: "neoki"
  };
  function face(name) { return "assets/bugrin/" + (FACES[name] || "niyari") + ".png"; }
  const IDLE = [
    "ぷぷっ、直せるもんなら直してみな",
    "このサイト、居心地いいな〜",
    "修理手順書？ あれはちょっと書き換えといたよ",
    "ボクにさわろうとしても無駄だよ",
    "電気おいしい……",
    "ヒント？ あげるわけないじゃーん"
  ];
  let resImg, resBub, bubTimer;
  function makeResident() {
    if (document.body.hasAttribute("data-no-resident")) return;
    resImg = document.createElement("img");
    resImg.className = "resident";
    resImg.alt = "バグリン";
    resImg.src = face("niyari");
    resBub = document.createElement("div");
    resBub.className = "resident-bub";
    document.body.appendChild(resImg);
    document.body.appendChild(resBub);
    resImg.addEventListener("click", function () {
      say(IDLE[Math.floor(Math.random() * IDLE.length)], "pupu");
    });
  }
  function say(text, f, ms) {
    if (load().defeated) return;
    if (!resImg) { document.dispatchEvent(new CustomEvent("bugrin:say", { detail: { text: text, face: f, ms: ms } })); return; }
    resImg.src = face(f || "niyari");
    resBub.textContent = text;
    resBub.classList.add("show");
    clearTimeout(bubTimer);
    bubTimer = setTimeout(function () {
      resBub.classList.remove("show");
      resImg.src = face("niyari");
    }, ms || 3500);
  }

  // ---------- 問題（ロックの🔒を押すと出る） ----------
  const TAUNT = ["ぷぷっ、解けるもんなら解いてみな", "これはむずかしいよ〜", "ボクの自信作だよ", "ヒント？ あげないよ〜"];
  function puzzleOf(lock) {
    const p = PUZZLES[lock.id] || {};
    return {
      title: p.title || lock.label,
      body: p.body || '<p class="pz-tbd">（問題はあとで入れる）</p>'
    };
  }
  function puzzleHTML(lock, st) {
    const p = puzzleOf(lock);
    const done = !!st.solved[lock.id];
    return '<div class="pz-head"><span class="pz-no">' + (lock.final ? "最後のロック " : "ロック") + lock.id + '</span>' +
      '<span class="pz-title">' + p.title + '</span>' +
      '<span class="pz-state ' + (done ? "ok" : "ng") + '">' + (done ? "解除済み" : "ロック中") + "</span></div>" +
      '<div class="pz-body">' + p.body + "</div>";
  }
  function showPuzzle(id) {
    const lock = findLock(id);
    if (!lock) return;
    const st = load();
    const first = !st.seen[lock.id];
    st.seen[lock.id] = st.seen[lock.id] || Date.now();
    save(st);
    let ov = document.getElementById("pz-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "pz-overlay";
      ov.className = "pz-overlay";
      ov.addEventListener("click", function (e) { if (e.target === ov || e.target.closest(".pz-close")) ov.classList.remove("show"); });
      document.body.appendChild(ov);
    }
    ov.innerHTML = '<div class="pz-card">' + puzzleHTML(lock, st) +
      '<div class="pz-foot">' + (first ? "📋 この問題は「修理手順書」の下にまとめておいたよ。" : "📋 この問題は「修理手順書」の下でも見られます。") +
      '<button class="pz-close dodgy" type="button">とじる ✕</button></div>' +
      '<img class="pz-bug" src="' + face("niyari") + '" alt=""><div class="pz-bub">' + TAUNT[Math.floor(Math.random() * TAUNT.length)] + "</div></div>";
    ov.classList.add("show");
  }
  // 修理手順書の下：一度見た問題の一覧
  function renderPuzzleList(st) {
    const box = document.getElementById("pz-items");
    if (!box) return;
    const list = LOCKS.filter(function (l) {
      return st.seen[l.id] || (l.final && progress(l.sec, st).finalOpen);
    });
    box.innerHTML = list.length ? list.map(function (l) {
      return '<div class="pz-item' + (st.solved[l.id] ? " solved" : "") + '">' + puzzleHTML(l, st) + "</div>";
    }).join("") : '<p class="pz-empty">まだ確認した問題はありません。サイトのあちこちにある「🔒 ロック」を押すと、問題がここに集まります。</p>';
  }
  document.addEventListener("click", function (e) {
    const m = e.target.closest(".lockmark");
    if (!m) return;
    const host = m.closest("[data-lock]");
    if (!host) return;
    e.preventDefault(); e.stopPropagation();
    showPuzzle(host.getAttribute("data-lock"));
    renderPuzzleList(load());
  }, true);
  document.addEventListener("keydown", function (e) {
    const ov = document.getElementById("pz-overlay");
    if (e.key === "Escape" && ov) ov.classList.remove("show");
  });

  // ---------- 謎のある写真をモザイクにする ----------
  function mosaic(img, block) {
    const c = document.createElement("canvas");
    c.className = "mosaic-canvas";
    function draw() {
      const w = Math.max(4, Math.round((img.naturalWidth || 800) / block));
      const h = Math.max(3, Math.round((img.naturalHeight || 600) / block));
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
    }
    if (img.complete) draw(); else img.addEventListener("load", draw);
    img.insertAdjacentElement("afterend", c);
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderChrome();
    makeResident();
    document.querySelectorAll("img[data-mosaic]").forEach(function (img) { mosaic(img, Number(img.getAttribute("data-mosaic")) || 40); });
    apply();
    if (load().defeated && resImg) { resImg.remove(); resBub.remove(); }
  });

  window.Bugrin = {
    LOCKS: LOCKS, CONFIG: CONFIG, load: load, save: save, reset: reset, normalize: normalize,
    findLock: findLock, progress: progress, tryUnlock: tryUnlock, staffReset: staffReset,
    apply: apply, say: say, face: face, ratio: ratio, getItem: getItem, setItem: setItem, LOGKEY: LOGKEY, showPuzzle: showPuzzle
  };
})();
