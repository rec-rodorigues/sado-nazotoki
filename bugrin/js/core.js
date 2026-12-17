// =========================================
// バグりん謎解き：全ページ共通
//   ・進み具合の保存（この端末の localStorage）
//   ・答えの判定（js/locks.js のハッシュと照合）
//   ・ヘッダー／フッターの表示、直った部分の切り替え
//   ・画面の端にいるバグりん
// =========================================
(function () {
  const LOCKS = window.BUGRIN_LOCKS || [];
  const KEY = "bugrin-progress-v1";
  const LOGKEY = "bugrin-console-v1";   // 修理用画面の履歴
  const PUZZLES = window.BUGRIN_PUZZLES || {};
  const CONFIG = {
    sequential: false, // true: セクション1が終わるまでセクション2のロックは外せない（12/15：同時に進められるように false）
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
    st.keys = st.keys || {};
    return st;
  }
  function save(st) { setItem(KEY, st); }
  function reset() { setItem(KEY, null); setItem(LOGKEY, null); }

  // ---------- 答えの判定 ----------
  function normalize(text) {
    let t = String(text || "").normalize("NFKC").toLowerCase();
    return t.replace(/[\s・、。,.!！?？「」『』()（）\-]/g, "");
  }
  async function sha(text) {
    return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  }
  function hex(bytes) { return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  async function hash(salt, text) { return hex(await sha("bugrin:" + salt + ":" + normalize(text))); }
  // 暗号化した文字列を、鍵になる文字列で戻す（正解した人だけが中身を読める）
  async function decrypt(encHex, seed) {
    const pad = await sha(seed);
    const b = new Uint8Array(encHex.length / 2);
    for (let i = 0; i < b.length; i++) b[i] = parseInt(encHex.substr(i * 2, 2), 16) ^ pad[i];
    try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { return ""; }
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
  // 戻り値 status: ok / wrong / nolock / already / noagree / closed0 / closed1 / notyet / jammed
  async function tryUnlock(id, answer) {
    const st = load();
    const lock = findLock(id);
    if (!lock) return { status: "nolock" };
    if (st.solved[lock.id]) return { status: "already", lock: lock };
    if (!st.agreed) return { status: "noagree", lock: lock };
    if (lock.sec >= 1 && !st.solved["0"]) return { status: "closed0", lock: lock };
    if (CONFIG.sequential && lock.sec === 2 && !progress(1, st).finalSolved) return { status: "closed1", lock: lock };
    if (lock.final && !progress(lock.sec, st).finalOpen) return { status: "notyet", lock: lock };
    st.miss = st.miss || {}; st.jam = st.jam || {};
    const now = Date.now();
    if (st.jam[lock.id] && st.jam[lock.id] > now) return { status: "jammed", lock: lock, wait: Math.ceil((st.jam[lock.id] - now) / 1000) };
    const k = lock.hash.indexOf(await hash(lock.id, answer));
    if (k < 0) {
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
    st.keys[lock.id] = await decrypt(lock.enc[k], "bugrin-enc:" + lock.id + ":" + normalize(answer));
    save(st);
    return { status: "ok", lock: lock, key: st.keys[lock.id] };
  }
  // 運営用：指定したロックの直前まで一気に進める（rec29 5 → ロック0〜4を解除済みにして、ロック5から）
  //   順番：0 1 2 3 4 5 F1 6 7 8 9 10 11 12 F2 end（end … バグりんを退治したあと）
  const STAFF_ORDER = ["0", "1", "2", "3", "4", "5", "F1", "6", "7", "8", "9", "10", "11", "12", "F2", "end"];
  async function staffJump(target, pass) {
    if ((await hash("staff", pass)) !== window.BUGRIN_STAFF) return false;
    const upto = STAFF_ORDER.indexOf(String(target).toUpperCase() === "END" ? "end" : String(target).toUpperCase());
    if (upto < 0) return false;
    reset();
    const st = load();
    st.introSeen = true; st.firstManual = true; st.startedAt = Date.now();
    if (upto > 0) st.agreed = Date.now();
    for (let i = 0; i < upto && STAFF_ORDER[i] !== "end"; i++) {
      const id = STAFF_ORDER[i], lock = findLock(id);
      st.solved[id] = Date.now();
      st.keys[id] = await decrypt(lock.staff, "bugrin-enc:staff-" + id + ":" + normalize(pass));
    }
    if (st.solved["12"]) st.spots = [0, 1, 2, 3, 4];
    if (STAFF_ORDER[upto] === "end") st.defeated = Date.now();
    save(st);
    return true;
  }
  async function staffReset(pass) {
    if ((await hash("staff", pass)) !== window.BUGRIN_STAFF) return false;
    reset();
    return true;
  }

  // ---------- 画面 ----------
  const NAV = [
    ["index.html", "ホーム"], ["katsudo.html", "活動記録"], ["gallery.html", "ギャラリー"], ["manual.html", "MANUAL"]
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
          const label = n[1] !== "MANUAL" ? n[1] : (load().solved["0"] ? "修理手順書" : '<span class="n">修理手順書</span><span class="h">見ないでいいやつ</span>');
          return '<a href="' + n[0] + '"' + on + ">" + label + "</a>";
        }).join("") + "</nav></header>";
    }
    const f = document.getElementById("site-footer");
    if (f) {
      f.innerHTML =
        '<footer class="site"><a class="copy" href="repair.html" title="">©</a> 2026 ' +
        '<span class="h">バグりん（無断転載していいよ）</span><span class="n">環境ロドリゲス REC</span></footer>';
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

  // ---------- バグりん ----------
  const FACES = {
    niyari: "niyari", pupu: "pupu", chi: "chi", wink: "wink", doya: "doya", shibushibu: "shibushibu",
    aseri: "aseri", nigeru: "nigeru", bikkuri: "bikkuri", guttari1: "guttari1", guttari2: "guttari2",
    taiji: "taiji", peace: "peace", kime: "kime", hengao: "hengao", neoki: "neoki",
    bikkuri2: "bikkuri2", fukidasu: "fukidasu", furueru: "furueru", nemui: "nemui", tokei: "tokei", ousama: "ousama",
    hanko: "hanko", hetoheto: "hetoheto", juuden: "juuden", naku: "naku", fun: "fun",
    suit: "suit", zou: "zou", kaimono: "kaimono"
  };
  // 同じ気持ちの表情をいくつか用意して、ときどき入れ替える（8秒ごと。毎回変わるとちらつくため）
  const VARIANTS = {
    niyari: ["niyari", "suit"], pupu: ["pupu", "fukidasu"], doya: ["doya", "zou", "ousama"],
    aseri: ["aseri", "furueru"], bikkuri: ["bikkuri", "bikkuri2"], guttari1: ["guttari1", "hetoheto"],
    shibushibu: ["shibushibu", "fun"], chi: ["chi", "fun"], wink: ["wink", "peace"]
  };
  function face(name) {
    const v = VARIANTS[name];
    if (v) { let h = 0; for (const c of name) h += c.charCodeAt(0); name = v[(Math.floor(Date.now() / 8000) + h) % v.length]; }
    return "assets/bugrin/" + (FACES[name] || name || "niyari") + ".png";
  }
  const IDLE = [
    ["ぷぷっ、直せるもんなら直してみな", "pupu"],
    ["このサイト、居心地いいな〜", "ousama"],
    ["修理手順書？ あれはちょっと書き換えといたよ", "suit"],
    ["ボクにさわろうとしても無駄だよ", "doya"],
    ["電気おいしい……", "juuden"],
    ["ヒント？ あげるわけないじゃーん", "fukidasu"],
    ["ちょっとコンビニ行ってくる〜", "kaimono"],
    ["ふわぁ……ねむ……", "nemui"]
  ];
  let resImg, resBub, bubTimer;
  function makeResident() {
    if (document.body.hasAttribute("data-no-resident")) return;
    resImg = document.createElement("img");
    resImg.className = "resident";
    resImg.alt = "バグりん";
    resImg.src = face("niyari");
    resBub = document.createElement("div");
    resBub.className = "resident-bub";
    document.body.appendChild(resImg);
    document.body.appendChild(resBub);
    resImg.addEventListener("click", function () {
      const t = IDLE[Math.floor(Math.random() * IDLE.length)]; say(t[0], t[1]);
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
      body: p.body || '<p class="pz-tbd">（問題はあとで入れる）</p>',
      hints: p.hints || [],
      init: p.init
    };
  }
  // 解除キーを、光る文字つきで表示する
  function keyHTML(lock, st) {
    const k = st.keys[lock.id];
    if (!k) return "";
    return Array.from(k).map(function (c, i) {
      return lock.mark.indexOf(i) >= 0 ? '<b class="glow">' + c + "</b>" : "<span>" + c + "</span>";
    }).join("");
  }
  // 最後のロック用：同じセクションで光った文字を集める
  function lettersHTML(sec, st) {
    const list = LOCKS.filter(function (l) { return l.sec === sec && !l.final; });
    return '<div class="pz-letters"><span class="lbl">これまでに光った文字</span>' + list.map(function (l) {
      const k = st.keys[l.id];
      return l.mark.map(function (i) { return k ? '<b class="glow">' + Array.from(k)[i] + "</b>" : '<b class="empty">？</b>'; }).join("");
    }).join("") + "</div>";
  }
  function puzzleHTML(lock, st) {
    const p = puzzleOf(lock);
    const done = !!st.solved[lock.id];
    const hints = p.hints.map(function (h, i) {
      return '<button type="button" class="pz-hint-btn" data-i="' + i + '">ヒント' + (i + 1) + '</button><p class="pz-hint">' + h + "</p>";
    }).join("");
    return '<div class="pz-head"><span class="pz-no">' + (lock.final ? "最後のロック " : "ロック") + lock.id + '</span>' +
      '<span class="pz-title">' + p.title + '</span>' +
      '<span class="pz-state ' + (done ? "ok" : "ng") + '">' + (done ? "解除済み" : "ロック中") + "</span></div>" +
      '<div class="pz-body" data-pz="' + lock.id + '">' + p.body + "</div>" +
      (lock.final ? lettersHTML(lock.sec, st) : "") +
      (done && st.keys[lock.id] ? '<div class="pz-key"><span class="lbl">解除キー</span>' + keyHTML(lock, st) + "</div>" : "") +
      (!done && hints ? '<div class="pz-hints">' + hints + "</div>" : "");
  }
  // 問題ごとの動き（間違い探しなど）を取りつける
  function initPuzzles(root) {
    root.querySelectorAll(".pz-body[data-pz]").forEach(function (el) {
      const lock = findLock(el.getAttribute("data-pz"));
      const p = lock && PUZZLES[lock.id];
      if (p && typeof p.init === "function") p.init(el, lock);
    });
  }
  const HINTSAY = ["しょうがないなぁ…ちょっとだけだよ", "えー、もうヒント見るの？ ぷぷっ", "これで解けなかったら笑うからね", "ヒント見ても解けないと思うけど〜"];
  document.addEventListener("click", function (e) {
    const b = e.target.closest(".pz-hint-btn");
    if (!b) return;
    b.classList.add("open");
    const t = b.nextElementSibling;
    if (t) t.classList.add("open");
    const line = HINTSAY[Math.floor(Math.random() * HINTSAY.length)];
    const card = b.closest(".pz-card");
    if (card && card.querySelector(".pz-bub")) {
      card.querySelector(".pz-bub").textContent = line;
      card.querySelector(".pz-bug").src = face("shibushibu");
    } else say(line, "shibushibu", 3000);
  });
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
      '<button class="pz-close' + (Math.random() < 1 / 3 ? ' dodgy" id="pzc-' + Date.now() : "") + '" type="button">とじる ✕</button></div>' +
      '<img class="pz-bug" src="' + face("niyari") + '" alt=""><div class="pz-bub">' + ((PUZZLES[lock.id] || {}).open || TAUNT[Math.floor(Math.random() * TAUNT.length)]) + "</div></div>";
    ov.classList.add("show");
    initPuzzles(ov);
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
    initPuzzles(box);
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
    findLock: findLock, progress: progress, tryUnlock: tryUnlock, staffReset: staffReset, staffJump: staffJump,
    apply: apply, say: say, keyHTML: keyHTML, sha: sha, hex: hex, decrypt: decrypt, face: face, ratio: ratio, getItem: getItem, setItem: setItem, LOGKEY: LOGKEY, showPuzzle: showPuzzle
  };
})();
