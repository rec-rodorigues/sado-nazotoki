// =========================================
// ホーム：バグりんの説明、ごみ箱と充電ケーブル、バグりん退治
// =========================================
(function () {
  const B = window.Bugrin;

  // ---------- バグりんの説明（オープニングの代わり） ----------
  const INTRO = [
    ["doya", "やあ。ボクはバグりん。<br>この Precious Plastic Waseda のサイトは、ボクがのっとったよ！"],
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

  // ---------- バグりんの部屋 ----------
  const arena = document.getElementById("arena");
  const boss = document.getElementById("boss");
  const bub = document.getElementById("boss-bub");
  const trash = document.getElementById("trash");
  const outlet = document.getElementById("outlet");
  const plug = document.getElementById("plug");
  const cable = document.getElementById("cable");
  const cablePath = document.getElementById("cable-path");
  const battery = document.getElementById("battery");
  const SMALL = window.innerWidth < 700;   // スマホでは小さめ
  const SIZE = SMALL ? 100 : 150;
  const WEAK_MS = 20000;      // 弱っていられる時間
  const DRAIN_MS = 10000;     // ケーブルを抜いてから電池が0になるまで

  const s = {
    x: 600, y: 120, tx: 600, ty: 120, speed: 2.6,
    vx: 0, vy: 0, mode: "move", modeUntil: 0, boost: 1, lastT: 0,
    trashReady: false, cableReady: false,
    plugged: true, replugAt: 0, plugX: 0, plugY: 0, unpluggedAt: 0, battery: 100,
    weak: false, weakUntil: 0, dragging: null, defeated: false,
    sleeping: false, split: false, minis: [], drag: null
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

  // ---------- 進み具合の反映（ごみ箱・ケーブルは最後のロックまで見えない） ----------
  function refresh(st) {
    st = st || B.load();
    s.defeated = !!st.defeated;
    // プレプラ版：F1 を外すとごみ箱、F2 を外すと充電ケーブルが現れる
    s.trashReady = !!st.solved["F1"];
    s.cableReady = !!st.solved["F2"];
    // 最後のロックが外れるまでは完全に見えない（ゲージも名前を出さない）
    trash.classList.toggle("ready", s.trashReady);
    [outlet, cable, plug].forEach(function (el) { el.classList.toggle("ready", s.cableReady); });
  }
  document.addEventListener("bugrin:apply", function (e) { refresh(e.detail); });
  // 全ページ共通のセリフ・居眠り（js/fun.js）をホームのバグりんでも
  document.addEventListener("bugrin:say", function (e) { if (!s.defeated) talk(e.detail.text, e.detail.face, e.detail.ms); });
  document.addEventListener("bugrin:sleep", function () { s.sleeping = true; });
  document.addEventListener("bugrin:wake", function () { s.sleeping = false; faceLock = Math.min(faceLock, Date.now() + 2500); });
  window.BugrinBattle = { busy: function () { return !s.plugged || s.weak || !!s.dragging || s.split; } };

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
    // 時間がたつと、バグりんが自分でケーブルを差し直す
    if (!s.plugged && !s.replugAt && s.weak && now > s.weakUntil && !s.dragging && !s.split) {
      s.replugAt = now;
      talk("じ、自分で差しちゃお〜っと…", "shibushibu", 1500);
    }
    // 移動（加速・減速・ひと休み・ダッシュ・寄り道を混ぜる）
    const dt = Math.min(3, s.lastT ? (now - s.lastT) / 16.7 : 1); s.lastT = now;
    if (!s.dragging) move(now, dt);
    if (s.split) tickMinis(dt);
    s.x = Math.max(0, Math.min(W() - SIZE, s.x));
    s.y = Math.max(0, Math.min(H() - SIZE * 0.7, s.y));
    const v = Math.hypot(s.vx, s.vy);
    let look = "";
    if (s.dragging) look = " rotate(" + Math.sin(now / 60) * 8 + "deg)";
    else if (s.weak) look = " rotate(" + Math.sin(now / 300) * 4 + "deg) scale(1.04,.92)";
    else if (s.mode === "pause") { const b = Math.sin(now / 160) * 0.05; look = " scale(" + (1 + b) + "," + (1 - b) + ")"; }
    else {
      const k = Math.min(0.18, v * 0.025);  // 速いほど横にのびる
      const hop = s.mode === "dash" ? 0 : Math.abs(Math.sin(now / 140)) * -10 * Math.min(1, v / 2);
      look = " translateY(" + hop + "px) rotate(" + Math.max(-14, Math.min(14, s.vx * 3)) + "deg) scale(" + (1 + k) + "," + (1 - k) + ")";
    }
    boss.style.transform = "translate(" + s.x + "px," + s.y + "px)" + look;
    bub.style.transform = "translate(" + Math.min(s.x + 40, W() - 260) + "px," + Math.max(0, s.y - 40) + "px)";
    if (s.split) bub.style.transform = "translate(" + Math.min(Math.max(0, bubAt[0]), W() - 260) + "px," + Math.max(0, bubAt[1] - 40) + "px)";
    if (now > faceLock && !s.dragging) {
      boss.src = B.face(s.weak ? "guttari2" : (!s.plugged ? (s.battery < 40 ? "guttari1" : "aseri") : "niyari"));
    }
    // 電池の表示
    battery.style.display = ((!s.plugged || s.weak) && !s.split) ? "block" : "none";
    battery.style.transform = "translate(" + (s.x + 30) + "px," + (s.y - 22) + "px)";
    battery.firstElementChild.style.width = (s.weak ? 0 : s.battery) + "%";
    battery.classList.toggle("low", s.battery < 40);
    // ケーブル
    const o = outletPoint();
    let px, py;
    if (s.plugged) { px = o[0] - 22; py = o[1] - 20; }
    else if (s.replugAt) {
      // プラグがすーっとコンセントに戻る
      const t = Math.min(1, (now - s.replugAt) / 900), e = t * t * (3 - 2 * t);
      px = s.plugX + (o[0] - 22 - s.plugX) * e; py = s.plugY + (o[1] - 20 - s.plugY) * e;
      if (t >= 1) recharge();
    }
    else { px = s.plugX; py = s.plugY; }
    if (s.dragging !== "plug") { plug.style.left = px + "px"; plug.style.top = py + "px"; }
    const bx = s.x + SIZE * 0.85, by = s.y + SIZE * 0.6;
    const ex = (s.dragging === "plug" ? parseFloat(plug.style.left) : px) + 22;
    const ey = (s.dragging === "plug" ? parseFloat(plug.style.top) : py) + 20;
    cablePath.setAttribute("d", "M" + bx + " " + by + " C" + (bx + 60) + " " + (by + 80) + " " + (ex - 60) + " " + (ey + 60) + " " + ex + " " + ey);
    // ごみ箱の上に来たら光る
    trash.classList.toggle("hot", (s.dragging === "boss" && overTrash(boss)) || (s.dragging === "mini" && s.drag && overTrash(s.drag.el)));
    requestAnimationFrame(tick);
  }

  function move(now, dt) {
    if (s.sleeping) { s.vx *= 0.85; s.vy *= 0.85; s.x += s.vx * dt; s.y += s.vy * dt; return; }
    const power = s.weak ? 0.12 : (s.plugged ? 1 : 0.35 + 0.65 * s.battery / 100);
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
    if (s.mode === "pause") {
      s.vx *= Math.pow(0.8, dt); s.vy *= Math.pow(0.8, dt);
      if (now > s.modeUntil) { s.mode = "move"; newTarget(); }
    } else if (d < 10) {
      // 着いたら、ひと休み・ダッシュ・すぐ次へ のどれか
      const r = Math.random();
      if (!s.weak && r < 0.45) { s.mode = "pause"; s.modeUntil = now + 400 + Math.random() * 1400; }
      else if (!s.weak && r < 0.65) { s.mode = "dash"; s.boost = 2.6; newTarget([s.x + SIZE / 2, s.y + SIZE / 2]); }
      else { s.mode = "move"; s.boost = 0.7 + Math.random() * 0.8; newTarget(); }
    } else {
      // 目的地に向かって加速し、近づくとブレーキ
      const max = s.speed * s.boost * power * Math.min(1, d / 120 + 0.15);
      // ぐねぐね蛇行しながら、ぐっ・ぐっと緩急をつけて進む
      const surge = s.mode === "dash" ? 1 : 0.7 + 0.45 * Math.sin(now / 260);
      const wig = s.mode === "dash" ? 0 : Math.sin(now / 420) * 0.9 * max;
      const ax = (dx / d * max * surge - dy / d * wig) - s.vx, ay = (dy / d * max * surge + dx / d * wig) - s.vy;
      const grip = s.mode === "dash" ? 0.12 : 0.05;
      s.vx += ax * grip * dt; s.vy += ay * grip * dt;
      // ときどき気まぐれに寄り道
      if (!s.weak && Math.random() < 0.004 * dt) { newTarget(); s.boost = 0.7 + Math.random() * 0.8; s.mode = "move"; }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
  }

  function recharge(byPlayer) {
    s.weak = false; s.plugged = true; s.battery = 100; s.replugAt = 0;
    if (byPlayer) talk("え、差してくれるの？ やさし〜♡ 充電完了〜", "wink", 3000);
    else talk("ふっかーつ！ 充電完了〜 ぷぷっ", "doya", 3000);
  }
  function overTrash(el) {
    const t = trash.getBoundingClientRect(), b = (el || boss).getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    return cx > t.left - 20 && cx < t.right + 20 && cy > t.top - 30 && cy < t.bottom + 20;
  }

  // ---------- 指・マウスの操作 ----------
  function local(e) { const r = arena.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  let lastDodge = 0;
  document.addEventListener("pointermove", function (e) {
    const p = local(e);
    if (s.dragging === "boss") { s.x = p[0] - SIZE / 2; s.y = p[1] - SIZE / 2; return; }
    if (s.dragging === "mini") { s.drag.x = p[0] - MINI / 2; s.drag.y = p[1] - MINI / 2; bubAt = [s.drag.x + 30, s.drag.y]; return; }
    if (s.dragging === "plug") { plug.style.left = (p[0] - 22) + "px"; plug.style.top = (p[1] - 20) + "px"; return; }
    // 近づくと逃げる（弱っていなければ）
    if (!s.weak && !s.sleeping && Math.hypot(p[0] - (s.x + SIZE / 2), p[1] - (s.y + SIZE / 2)) < 130 && Date.now() - lastDodge > 600) {
      lastDodge = Date.now();
      newTarget(p);
      // ひょいっとよける（指と反対向きにはじける）
      const ax = s.x + SIZE / 2 - p[0], ay = s.y + SIZE / 2 - p[1], ad = Math.hypot(ax, ay) || 1;
      s.vx = ax / ad * 11; s.vy = ay / ad * 11;
      s.mode = "dash"; s.boost = 2.6;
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
    startBeg();
  });
  plug.addEventListener("pointerdown", function (e) {
    if (!s.cableReady || s.replugAt || s.split) return;
    e.preventDefault();
    s.dragging = "plug";
    arena.setPointerCapture(e.pointerId);
  });
  document.addEventListener("pointerup", function (e) {
    if (s.dragging === "plug") {
      const o = outletPoint();
      const x = parseFloat(plug.style.left) + 22, y = parseFloat(plug.style.top) + 20;
      const near = Math.hypot(x - o[0], y - o[1]) <= 70;
      if (s.plugged && !near) {
        s.plugged = false; s.unpluggedAt = Date.now(); s.plugX = x - 22; s.plugY = y - 20;
        talk("ちょ、充電させて…！", "aseri", 2500);
      } else if (!s.plugged && near) {
        recharge(true);            // 自分で差し直した
      } else if (!s.plugged) {
        s.plugX = x - 22; s.plugY = y - 20;   // 抜いたまま置き直した
      }
    } else if (s.dragging === "boss") {
      boss.classList.remove("dragging");
      faceLock = 0;
      stopBeg();
      if (overTrash(boss) && s.trashReady) { splitUp(); }
      else if (overTrash(boss)) { talk("ぷぷっ、ごみ箱がないと捨てられないよ", "pupu", 2500); }
      else { talk("はぁ…はぁ……", "guttari1", 1500); }
    } else if (s.dragging === "mini") {
      stopBeg();
      const m = s.drag; m.el.classList.remove("dragging");
      if (overTrash(m.el)) throwMini(m);
      else talk(pick(["は、はなしてくれた…？", "いまのうちに逃げろ〜", "ふぅ…あぶなかった"]), null, 1500);
      s.drag = null;
    }
    s.dragging = null;
  });

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- 命乞い（つかまれている間） ----------
  const BEG = [
    "お菓子あげるから！",
    "宿題やってあげるから！",
    "ボクを見逃してくれたら企画長がおごってくれるって！",
    "もういたずらしないから〜！",
    "ごみ箱だけは…ごみ箱だけはやめて…！",
    "このサイト、半分あげるから！"
  ];
  let begTimer, begI = 0;
  function startBeg() {
    clearInterval(begTimer);
    begTimer = setInterval(function () { talk(BEG[begI++ % BEG.length], null, 1500); }, 1400);
  }
  function stopBeg() { clearInterval(begTimer); }

  // ---------- 最後のあがき：分裂 ----------
  const MINI = SMALL ? 56 : 72;
  let bubAt = [0, 0];
  function splitUp() {
    s.split = true;
    s.weakUntil = Infinity;
    const bx = s.x, by = s.y;
    boss.style.display = "none";
    battery.style.display = "none";
    cable.style.display = "none"; plug.style.display = "none";
    const faces = ["aseri", "nigeru", "guttari1"];
    for (let i = 0; i < 3; i++) {
      const el = document.createElement("img");
      el.className = "mini";
      el.alt = "バグりん";
      el.draggable = false;
      el.src = B.face(faces[i]);
      arena.appendChild(el);
      const a = -Math.PI / 2 + (i - 1) * 1.1;
      const m = { el: el, x: bx + SIZE / 2 - MINI / 2, y: by + SIZE / 2 - MINI / 2, vx: Math.cos(a) * 9 + 4, vy: Math.sin(a) * 9, ph: Math.random() * 6 };
      el.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        s.dragging = "mini"; s.drag = m;
        el.classList.add("dragging");
        arena.setPointerCapture(e.pointerId);
        talk("ひぃっ！", null, 1200);
        startBeg();
      });
      s.minis.push(m);
    }
    bubAt = [bx + 40, by];
    talk("ぶ、分裂の術ーっ！ 全部つかまえられるかな！？", "bikkuri", 3500);
  }
  function tickMinis(dt) {
    const now = Date.now();
    s.minis.forEach(function (m) {
      if (s.drag === m) { m.el.style.transform = "translate(" + m.x + "px," + m.y + "px) rotate(" + Math.sin(now / 60) * 10 + "deg)"; return; }
      // ふらふらと逃げ回る（弱っているのでゆっくり）
      m.ph += 0.03 * dt;
      m.vx += (Math.cos(m.ph * 1.3) * 0.08) * dt; m.vy += (Math.sin(m.ph) * 0.08) * dt;
      m.vx *= Math.pow(0.97, dt); m.vy *= Math.pow(0.97, dt);
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 0 || m.x > W() - MINI) { m.vx *= -1; m.x = Math.max(0, Math.min(W() - MINI, m.x)); }
      if (m.y < 0 || m.y > H() - MINI) { m.vy *= -1; m.y = Math.max(0, Math.min(H() - MINI, m.y)); }
      const hop = Math.abs(Math.sin(now / 120 + m.ph)) * -8;
      m.el.style.transform = "translate(" + m.x + "px," + (m.y + hop) + "px)";
    });
  }
  function throwMini(m) {
    const t = trash.getBoundingClientRect(), r = arena.getBoundingClientRect();
    m.el.style.transition = "transform .5s ease-in, opacity .5s";
    m.el.style.transform = "translate(" + (t.left - r.left + 20) + "px," + (t.top - r.top) + "px) scale(.3) rotate(240deg)";
    m.el.style.opacity = 0;
    s.minis = s.minis.filter(function (x) { return x !== m; });
    setTimeout(function () { m.el.remove(); }, 600);
    trash.classList.add("gulp"); setTimeout(function () { trash.classList.remove("gulp"); }, 400);
    bubAt = [t.left - r.left + 40, t.top - r.top - 50];
    if (s.minis.length === 0) { defeat(); return; }
    talk(s.minis.length === 2 ? "ひとり捨てられたー！？" : "あ、あとひとり…！ 逃げろーっ！", "aseri", 2000);
  }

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
    // ごみ箱のふたが一瞬カタッ……
    setTimeout(function () {
      trash.classList.add("rattle");
      bub.textContent = "……";
      bub.classList.add("show");
    }, 2200);
    setTimeout(function () { trash.classList.remove("rattle"); bub.classList.remove("show"); }, 3400);
    setTimeout(function () {
      const st = B.load(); st.defeated = Date.now(); B.save(st);
      restoreShow();
    }, 3800);
  }
  // サイトが端から少しずつ元に戻る → 「修理完了！」 → 10秒ほどして手紙の通知
  function restoreShow() {
    const wipe = document.getElementById("wipe");
    wipe.classList.add("on");          // 乗っ取られた色の幕で画面をおおう（0.4秒でふわっと）
    setTimeout(function () {
      B.apply();                        // 幕の下でサイトを元に戻す
      window.scrollTo(0, 0);
      wipe.classList.add("go");         // 幕が左から右へ消えていく
    }, 450);
    setTimeout(function () {
      wipe.classList.remove("on", "go");
      const t = document.getElementById("done-toast");
      t.classList.add("show");
      setTimeout(function () { t.classList.remove("show"); }, 4500);
    }, 450 + 3300);
    setTimeout(showMail, 450 + 3300 + 800);
  }
  function showMail() {
    const st = B.load();
    if (!st.defeated || st.letterRead) return;
    document.getElementById("mail-note").classList.add("show");
  }
  document.getElementById("mail-note").addEventListener("click", function () {
    this.classList.remove("show");
    const st = B.load(); st.letterRead = Date.now(); B.save(st);
    document.getElementById("ending").classList.add("show");
  });
  document.getElementById("ending-close").addEventListener("click", function () {
    document.getElementById("ending").classList.remove("show");
  });

  // ---------- 退治したあと：月の右からときどきひょこっと出てくる ----------
  function peekLoop() {
    const p = document.getElementById("peek");
    if (!p) return;
    setTimeout(function () {
      if (B.load().letterRead && !document.hidden && !document.getElementById("ending").classList.contains("show")) {
        p.classList.add("out");
        setTimeout(function () { p.classList.remove("out"); }, 1400 + 1800);
      }
      peekLoop();
    }, 15000 + Math.random() * 25000);
  }
  peekLoop();

  // ---------- 乗っ取りの演出（はじめてサイトを開いたときだけ） ----------
  // 正常なサイト → 警告 → バグりんが横切る → 文字化け・ノイズ・画面のゆれ → エラー画面が次々と開く
  // → 正常と乗っ取りが点滅 → 白く光って「のっとり完了！」→ バグりんの説明
  function takeover(done) {
    const body = document.body;
    const T = [];               // あとで止められるように、タイマーをためておく
    function at(ms, fn) { T.push(setTimeout(fn, ms)); }
    let flickT = 0, ended = false;
    window.scrollTo(0, 0);
    body.classList.remove("hacked");
    body.classList.add("tk");

    const layer = document.createElement("div");
    layer.className = "tk-layer";
    layer.innerHTML = '<div class="tk-noise"></div><div class="tk-flash"></div>' +
      '<div class="tk-warn">⚠ 不明なプログラムがサイトに侵入しています…</div>' +
      '<img class="tk-crawl" src="' + B.face("niyari") + '" alt="">' +
      '<button type="button" class="tk-skip">スキップ ▶▶</button>' +
      '<div class="tk-start"><div class="tk-start-card"><p class="tk-start-sub">Precious Plastic Waseda</p>' +
      '<p class="tk-start-t">謎解き</p><button type="button" class="tk-start-btn">スタート</button>' +
      '</div></div>';
    body.appendChild(layer);
    const warn = layer.querySelector(".tk-warn"), crawl = layer.querySelector(".tk-crawl"), flash = layer.querySelector(".tk-flash");

    const targets = Array.prototype.slice.call(document.querySelectorAll(
      ".logo, nav a, .hero, .pp-h, .pp-big, .news .nw, .stat, .card, .catch .c, .contact, .sns img"));
    function glitchSome(n) {
      for (let i = 0; i < n; i++) {
        const el = targets[Math.floor(Math.random() * targets.length)];
        if (!el) continue;
        el.classList.add("tk-glitch");
        setTimeout(function () { el.classList.remove("tk-glitch"); }, 300 + Math.random() * 500);
      }
    }
    const POPS = ["bugrin.exe が応答していません", "ファイル「ごみ箱」を削除できません（こわいので）", "電気の使用量が異常です",
      "サイトの管理者権限が変更されました", "ロックを15個追加しました", "ぷぷっ.exe を実行中…", "修理手順書を書き換えています…", "のっとり 98%…"];
    function popup(i) {
      const p = document.createElement("div");
      p.className = "tk-pop";
      p.style.left = (6 + Math.random() * 60) + "vw";
      p.style.top = (12 + Math.random() * 62) + "vh";
      p.innerHTML = '<div class="bar">⚠ ERROR</div><p>' + POPS[i % POPS.length] + "</p>";
      layer.appendChild(p);
    }

    // 12/23〜「スタート」を押すまでは、正常なサイトの上にスタート画面を出して待つ
    const startBox = layer.querySelector(".tk-start");
    layer.classList.add("waiting");
    layer.querySelector(".tk-start-btn").addEventListener("click", function () {
      startBox.classList.add("out");
      layer.classList.remove("waiting");
      setTimeout(function () { startBox.remove(); }, 400);
      run();
    });
    function run() {
      // 押してから1.5秒：正常なサイトのまま
      at(1500, function () { warn.classList.add("show"); glitchSome(2); });
      at(2100, function () { crawl.classList.add("go"); glitchSome(3); });
      at(2900, function () { glitchSome(4); });
      // 3.5秒〜：ノイズ・ゆれ・エラー画面
      at(3500, function () { body.classList.add("tk-2"); warn.textContent = "⚠⚠ 警告：サイトが のっとられています ⚠⚠"; });
      for (let i = 0; i < 8; i++) at(3700 + i * 190, function () { popup(i); glitchSome(3); });
      // 5.2秒〜：正常と乗っ取りが点滅
      at(5200, function () {
        flickT = setInterval(function () { body.classList.toggle("hacked"); glitchSome(4); }, 140);
      });
      // 6.7秒：白く光って、のっとり完了
      at(6700, finish);
    }
    function finish() {
      if (ended) return;
      ended = true;
      T.forEach(clearTimeout); clearInterval(flickT);
      flash.classList.add("on");
      setTimeout(function () {
        layer.querySelectorAll(".tk-pop, .tk-warn, .tk-crawl, .tk-noise, .tk-skip").forEach(function (e) { e.remove(); });
        body.classList.remove("tk", "tk-2");
        body.classList.add("hacked");
        document.querySelectorAll(".tk-glitch").forEach(function (e) { e.classList.remove("tk-glitch"); });
        const d = document.createElement("div");
        d.className = "tk-done";
        d.textContent = "のっとり完了！";
        layer.appendChild(d);
        flash.classList.remove("on");
      }, 180);
      setTimeout(function () { layer.remove(); done(); }, 1700);
    }
    layer.querySelector(".tk-skip").addEventListener("click", finish);
  }

  // ---------- はじめに ----------
  document.addEventListener("DOMContentLoaded", function () {
    const st = B.load();
    refresh(st);
    newTarget(); s.x = s.tx; s.y = s.ty; newTarget();
    if (!st.defeated) {
      requestAnimationFrame(tick);
      if (!st.introSeen) takeover(showIntro);
    } else if (!st.letterRead) setTimeout(showMail, 800);  // 手紙をまだ開いていなければ、すぐまた届く
    // 文字化けをときどき起こす
    setInterval(function () {
      document.querySelectorAll(".glitch").forEach(function (g) {
        g.classList.add("flick");
        setTimeout(function () { g.classList.remove("flick"); }, 250);
      });
    }, 2500);
  });
})();
