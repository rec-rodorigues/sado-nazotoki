// =========================================
// ホーム：バグリンの説明、ごみ箱と充電ケーブル、バグリン退治
// =========================================
(function () {
  const B = window.Bugrin;

  // ---------- バグリンの説明（オープニングの代わり） ----------
  const INTRO = [
    ["doya", "やあ。ボクはバグリン。<br>この REC のサイトは、ボクがのっとったよ！"],
    ["niyari", "サイトのあちこちに、ボクがロックをかけておいた。<br>なぞを解いて答えがわかったら、ロックを外せる…らしいよ。"],
    ["shibushibu", "答えを入れる「修理用画面」の使い方は、「修理手順書」に書いてある。<br>…けど、ちょっとだけ書き換えといた。ぷぷっ"],
    ["pupu", "ロックをぜんぶ外したら、ボクを追い出せる…かもね。<br>まあ、ムリだけど！"],
    ["wink", "困ったら、画面のボクに話しかけてみな。<br>じゃ、せいぜいがんばって〜"]
  ];
  let introStep = 0;
  function showIntro() {
    introStep = 0;
    drawIntro();
    document.getElementById("intro").classList.add("show");
  }
  function drawIntro() {
    const s = INTRO[introStep];
    document.getElementById("intro-img").src = B.face(s[0]);
    document.getElementById("intro-text").innerHTML = s[1];
    document.getElementById("intro-next").textContent = introStep === INTRO.length - 1 ? "クリックでとじる ✕" : "クリックで次へ ▶";
  }
  document.getElementById("intro").addEventListener("click", function () {
    introStep++;
    if (introStep >= INTRO.length) {
      document.getElementById("intro").classList.remove("show");
      const st = B.load(); st.introSeen = true; B.save(st);
      return;
    }
    drawIntro();
  });
  document.getElementById("replay-intro").addEventListener("click", showIntro);

  // ---------- バグリンの部屋 ----------
  const arena = document.getElementById("arena");
  const boss = document.getElementById("boss");
  const bub = document.getElementById("boss-bub");
  const trash = document.getElementById("trash");
  const outlet = document.getElementById("outlet");
  const plug = document.getElementById("plug");
  const cable = document.getElementById("cable");
  const cablePath = document.getElementById("cable-path");
  const battery = document.getElementById("battery");
  const SIZE = 150;
  const WEAK_MS = 20000;      // 弱っていられる時間
  const DRAIN_MS = 10000;     // ケーブルを抜いてから電池が0になるまで

  const s = {
    x: 600, y: 120, tx: 600, ty: 120, speed: 2.2,
    trashReady: false, cableReady: false,
    plugged: true, plugX: 0, plugY: 0, unpluggedAt: 0, battery: 100,
    weak: false, weakUntil: 0, dragging: null, defeated: false
  };
  let bubTimer, faceLock = 0;

  function W() { return arena.clientWidth; }
  function H() { return arena.clientHeight; }
  function talk(text, face, ms) {
    if (face) { boss.src = B.face(face); faceLock = Date.now() + (ms || 2500); }
    bub.textContent = text;
    bub.classList.add("show");
    clearTimeout(bubTimer);
    bubTimer = setTimeout(function () { bub.classList.remove("show"); }, ms || 2500);
  }
  function newTarget(far) {
    const pad = 20;
    if (far && far.length) {
      // 指から遠い方へ逃げる
      let best = null, bd = -1;
      for (let i = 0; i < 8; i++) {
        const x = pad + Math.random() * (W() - SIZE - pad * 2);
        const y = pad + Math.random() * (H() - SIZE - pad * 2);
        const d = Math.hypot(x + SIZE / 2 - far[0], y + SIZE / 2 - far[1]);
        if (d > bd) { bd = d; best = [x, y]; }
      }
      s.tx = best[0]; s.ty = best[1];
    } else {
      s.tx = pad + Math.random() * (W() - SIZE - pad * 2);
      s.ty = pad + Math.random() * (H() - SIZE - pad * 2);
    }
  }
  function outletPoint() { return [W() - 24 - 27, H() - 40 - 37]; }

  // ---------- 進み具合の反映（ごみ箱・ケーブルが少しずつ見えてくる） ----------
  function refresh(st) {
    st = st || B.load();
    s.defeated = !!st.defeated;
    const p1 = B.progress(1, st), p2 = B.progress(2, st);
    s.trashReady = p1.finalSolved;
    s.cableReady = p2.finalSolved;
    const o1 = s.trashReady ? 1 : 0.06 + 0.6 * (p1.done / Math.max(1, p1.total));
    const o2 = s.cableReady ? 1 : 0.06 + 0.6 * (p2.done / Math.max(1, p2.total));
    trash.style.opacity = o1; trash.classList.toggle("ready", s.trashReady);
    [outlet, cable, plug].forEach(function (el) { el.style.opacity = o2; el.classList.toggle("ready", s.cableReady); });
    document.getElementById("trash-gauge").textContent = s.trashReady ? "ごみ箱：使える！" : "ごみ箱 " + p1.done + "/" + p1.total;
    document.getElementById("cable-gauge").textContent = s.cableReady ? "充電ケーブル：見えた！" : "？？？ " + p2.done + "/" + p2.total;
  }
  document.addEventListener("bugrin:apply", function (e) { refresh(e.detail); });

  // ---------- 毎フレームの動き ----------
  function tick() {
    if (s.defeated) return;
    const now = Date.now();
    // 電池
    if (!s.plugged && !s.weak) {
      s.battery = Math.max(0, 100 - (now - s.unpluggedAt) / DRAIN_MS * 100);
      if (s.battery <= 0) {
        s.weak = true; s.weakUntil = now + WEAK_MS;
        talk("もう…うごけない……", "guttari2", 3000);
      }
    }
    if (s.weak && now > s.weakUntil && !s.dragging) recharge();
    // 移動
    if (!s.dragging) {
      const sp = s.weak ? 0.25 : s.speed * (s.plugged ? 1 : 0.35 + 0.65 * s.battery / 100);
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
      if (d < 4) newTarget(); else { s.x += dx / d * Math.min(sp, d); s.y += dy / d * Math.min(sp, d); }
    }
    s.x = Math.max(0, Math.min(W() - SIZE, s.x));
    s.y = Math.max(0, Math.min(H() - SIZE * 0.7, s.y));
    boss.style.transform = "translate(" + s.x + "px," + s.y + "px)" + (s.weak ? " rotate(" + Math.sin(now / 300) * 4 + "deg)" : "");
    bub.style.transform = "translate(" + Math.min(s.x + 40, W() - 260) + "px," + Math.max(0, s.y - 40) + "px)";
    if (now > faceLock && !s.dragging) {
      boss.src = B.face(s.weak ? "guttari2" : (!s.plugged ? (s.battery < 40 ? "guttari1" : "aseri") : "niyari"));
    }
    // 電池の表示
    battery.style.display = (!s.plugged || s.weak) ? "block" : "none";
    battery.style.transform = "translate(" + (s.x + 30) + "px," + (s.y - 22) + "px)";
    battery.firstElementChild.style.width = (s.weak ? 0 : s.battery) + "%";
    battery.classList.toggle("low", s.battery < 40);
    // ケーブル
    const o = outletPoint();
    let px, py;
    if (s.plugged) { px = o[0] - 22; py = o[1] - 20; }
    else { px = s.plugX; py = s.plugY; }
    if (s.dragging !== "plug") { plug.style.left = px + "px"; plug.style.top = py + "px"; }
    const bx = s.x + SIZE * 0.85, by = s.y + SIZE * 0.6;
    const ex = (s.dragging === "plug" ? parseFloat(plug.style.left) : px) + 22;
    const ey = (s.dragging === "plug" ? parseFloat(plug.style.top) : py) + 20;
    cablePath.setAttribute("d", "M" + bx + " " + by + " C" + (bx + 60) + " " + (by + 80) + " " + (ex - 60) + " " + (ey + 60) + " " + ex + " " + ey);
    // ごみ箱の上に来たら光る
    trash.classList.toggle("hot", s.dragging === "boss" && overTrash());
    requestAnimationFrame(tick);
  }

  function recharge() {
    s.weak = false; s.plugged = true; s.battery = 100;
    talk("ふっかーつ！ 充電完了〜 ぷぷっ", "doya", 3000);
  }
  function overTrash() {
    const t = trash.getBoundingClientRect(), b = boss.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    return cx > t.left - 20 && cx < t.right + 20 && cy > t.top - 30 && cy < t.bottom + 20;
  }

  // ---------- 指・マウスの操作 ----------
  function local(e) { const r = arena.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  let lastDodge = 0;
  arena.addEventListener("pointermove", function (e) {
    const p = local(e);
    if (s.dragging === "boss") { s.x = p[0] - SIZE / 2; s.y = p[1] - SIZE / 2; return; }
    if (s.dragging === "plug") { plug.style.left = (p[0] - 22) + "px"; plug.style.top = (p[1] - 20) + "px"; return; }
    // 近づくと逃げる（弱っていなければ）
    if (!s.weak && Math.hypot(p[0] - (s.x + SIZE / 2), p[1] - (s.y + SIZE / 2)) < 130 && Date.now() - lastDodge > 600) {
      lastDodge = Date.now();
      newTarget(p);
      s.x += (s.tx - s.x) * 0.25; s.y += (s.ty - s.y) * 0.25; // ひょいっとよける
      if (Math.random() < 0.5) talk(["さわらせないよ〜", "おっと、あぶない", "ぷぷっ、おそーい", "そっちじゃないよ"][Math.floor(Math.random() * 4)], "nigeru", 1500);
    }
  });
  boss.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (!s.weak) {
      talk(s.trashReady ? "元気なうちはつかまらないよ〜" : "なにする気？ 捨てる場所もないくせに", "pupu", 2000);
      newTarget(local(e));
      return;
    }
    s.dragging = "boss";
    boss.classList.add("dragging");
    boss.src = B.face("bikkuri");
    faceLock = Date.now() + 100000;
    arena.setPointerCapture(e.pointerId);
    talk("ちょ、はなせー！", null, 1500);
  });
  plug.addEventListener("pointerdown", function (e) {
    if (!s.cableReady || !s.plugged) return;
    e.preventDefault();
    s.dragging = "plug";
    arena.setPointerCapture(e.pointerId);
  });
  arena.addEventListener("pointerup", function (e) {
    if (s.dragging === "plug") {
      const o = outletPoint();
      const x = parseFloat(plug.style.left) + 22, y = parseFloat(plug.style.top) + 20;
      if (Math.hypot(x - o[0], y - o[1]) > 70) {
        s.plugged = false; s.unpluggedAt = Date.now(); s.plugX = x - 22; s.plugY = y - 20;
        talk("ちょ、充電させて…！", "aseri", 2500);
      }
    } else if (s.dragging === "boss") {
      boss.classList.remove("dragging");
      faceLock = 0;
      if (overTrash() && s.trashReady) { defeat(); }
      else if (overTrash()) { talk("ぷぷっ、ごみ箱がないと捨てられないよ", "pupu", 2500); }
      else { talk("はぁ…はぁ……", "guttari1", 1500); }
    }
    s.dragging = null;
  });

  // ---------- 退治 ----------
  function defeat() {
    s.defeated = true;
    const t = trash.getBoundingClientRect(), r = arena.getBoundingClientRect();
    boss.src = B.face("taiji");
    boss.style.transition = "transform 1.2s ease-in, opacity 1.2s";
    boss.style.transform = "translate(" + (t.left - r.left - 20) + "px," + (t.top - r.top - 30) + "px) scale(.5) rotate(200deg)";
    bub.style.transform = "translate(" + (t.left - r.left + 40) + "px," + (t.top - r.top - 90) + "px)";
    bub.textContent = "お、覚えてろーーー！！";
    bub.classList.add("show");
    battery.style.display = "none";
    setTimeout(function () { boss.style.opacity = 0; }, 900);
    setTimeout(function () {
      const st = B.load(); st.defeated = Date.now(); B.save(st);
      B.apply();
      document.getElementById("ending").classList.add("show");
    }, 2200);
  }
  document.getElementById("ending-close").addEventListener("click", function () {
    document.getElementById("ending").classList.remove("show");
  });

  // ---------- はじめに ----------
  document.addEventListener("DOMContentLoaded", function () {
    const st = B.load();
    refresh(st);
    newTarget(); s.x = s.tx; s.y = s.ty; newTarget();
    if (!st.defeated) {
      requestAnimationFrame(tick);
      if (!st.introSeen) showIntro();
    }
    // 文字化けをときどき起こす
    setInterval(function () {
      document.querySelectorAll(".glitch").forEach(function (g) {
        g.classList.add("flick");
        setTimeout(function () { g.classList.remove("flick"); }, 250);
      });
    }, 2500);
  });
})();
