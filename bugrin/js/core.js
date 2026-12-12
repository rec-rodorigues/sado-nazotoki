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
  const CONFIG = {
    sequential: true // true: セクション1が終わるまでセクション2のロックは外せない
  };

  // ---------- 進み具合 ----------
  // localStorage が使えない環境（埋め込み表示など）では window.name に退避
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return (v && v.solved) ? v : { solved: {}, introSeen: false, defeated: false };
    } catch (e) { /* localStorage が使えない → window.name を見る */ }
    try {
      const w = JSON.parse(window.name || "null");
      if (w && w[KEY] && w[KEY].solved) return w[KEY];
    } catch (e) { /* 読めなければ最初から */ }
    return { solved: {}, introSeen: false, defeated: false };
  }
  function save(st) {
    try { window.name = JSON.stringify({ [KEY]: st }); } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* window.name のみ */ }
  }
  function reset() {
    try { window.name = ""; } catch (e) {}
    try { localStorage.removeItem(KEY); } catch (e) { /* なにもしない */ }
  }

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
  // 戻り値 status: ok / wrong / nolock / already / closed0 / closed1 / notyet
  async function tryUnlock(id, answer) {
    const st = load();
    const lock = findLock(id);
    if (!lock) return { status: "nolock" };
    if (st.solved[lock.id]) return { status: "already", lock: lock };
    if (lock.sec >= 1 && !st.solved["0"]) return { status: "closed0", lock: lock };
    if (CONFIG.sequential && lock.sec === 2 && !progress(1, st).finalSolved) return { status: "closed1", lock: lock };
    if (lock.final && !progress(lock.sec, st).finalOpen) return { status: "notyet", lock: lock };
    if ((await hash(lock.id, answer)) !== lock.hash) return { status: "wrong", lock: lock };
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
        '<small><span class="old">環境×地域活性</span><span class="new h">感情×地域破壊</span></small></a>' +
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
    if (!resImg || load().defeated) return;
    resImg.src = face(f || "niyari");
    resBub.textContent = text;
    resBub.classList.add("show");
    clearTimeout(bubTimer);
    bubTimer = setTimeout(function () {
      resBub.classList.remove("show");
      resImg.src = face("niyari");
    }, ms || 3500);
  }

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
    apply: apply, say: say, face: face
  };
})();
