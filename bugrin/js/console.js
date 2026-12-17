// =========================================
// 修理用画面（コンソール）
//   status            … ロックの一覧と進み具合
//   unlock 番号 答え  … ロックを外す
//   help / clear      … おまけ
//   staffreset 合言葉 … 運営用：この端末の進み具合を消す
//   staffjump 段階 合言葉 … 運営用：進み具合を段階まで一気に進める（0〜4・end。core.js の staffJump）
// =========================================
(function () {
  const B = window.Bugrin;
  // 「サイトにもどる」は3回に1回くらい逃げる
  if (Math.random() < 1 / 3) document.getElementById("back-link").classList.add("dodgy");
  const out = document.getElementById("out");
  const input = document.getElementById("cmd");
  let history = [], hi = 0;

  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  // 画面を閉じても履歴が残るように保存（長くなりすぎたら古い方から捨てる）
  function keep() {
    let html = out.innerHTML;
    if (html.length > 60000) { html = html.slice(html.length - 60000); html = html.slice(html.indexOf("\n") + 1); out.innerHTML = html; }
    B.setItem(B.LOGKEY, { html: html, history: history.slice(-50) });
  }
  function print(html) { out.insertAdjacentHTML("beforeend", html + "\n"); out.scrollTop = out.scrollHeight; keep(); }
  function bar(done, total) { let s = ""; for (let i = 0; i < total; i++) s += i < done ? "■" : "□"; return s; }

  function status() {
    const st = B.load();
    const name = { 0: "修理手順書", 1: "ごみ箱", 2: "充電ケーブル" };
    for (const sec of [0, 1, 2]) {
      const list = B.LOCKS.filter(function (l) { return l.sec === sec; });
      const normal = list.filter(function (l) { return !l.final; });
      const done = normal.filter(function (l) { return st.solved[l.id]; }).length;
      let state;
      if (sec === 0) state = st.solved["0"] ? '<span class="c-ok">解除済み</span>' : '<span class="c-ng">ロック中</span>';
      else if (sec >= 1 && !st.solved["0"]) state = '<span class="c-ng">未開放（先にセクション0）</span>';
      else if (sec === 2 && B.CONFIG.sequential && !B.progress(1, st).finalSolved) state = '<span class="c-ng">未開放（先にセクション1）</span>';
      else state = "ロック " + done + "/" + normal.length + " 解除  " + bar(done, normal.length);
      print('<span class="c-y">[セクション' + sec + "] " + name[sec] + "</span>  " + state);
      if (sec === 0 || st.solved["0"]) {
        list.forEach(function (l) {
          const mark = st.solved[l.id] ? '<span class="c-ok">✓</span>' : (l.final && !B.progress(sec, st).finalOpen ? '<span class="c-dim">…</span>' : '<span class="c-ng">🔒</span>');
          const label = l.final && !B.progress(sec, st).finalOpen ? "？？？（ほかのロックを全部外すと現れる）" : esc(l.label);
          const key = st.solved[l.id] && st.keys[l.id] ? '  <span class="c-dim">解除キー：</span>' + B.keyHTML(l, st) : "";
          print('   ' + mark + " ロック" + esc(l.id) + "  " + label + key);
        });
      }
    }
    if (st.defeated) print('<span class="c-ok">★ バグりんは退治されました。</span>');
  }

  // 進み具合（解いたロックの割合）でバグりんの反応が変わる
  //   正解 … 解けば解くほど焦る ／ まちがい … 追いつめられているほど大喜び
  const SAY = {
    ok: [
      [["ちっ、正解かよ…", "chi"], ["ま、まぐれでしょ", "shibushibu"], ["ふーん、やるじゃん", "chi"]],
      [["な、なんでわかったの！？", "bikkuri"], ["ちょ、ちょっと待って…", "aseri"], ["そ、それ以上はダメ！", "aseri"]],
      [["や、やめて…！ ボクのサイトが…！", "aseri"], ["うそでしょ…もう許して…", "guttari1"], ["こ、こんなはずじゃ…", "guttari1"]]
    ],
    wrong: [
      [["ぷぷっ、ちがいまーす", "pupu"], ["ざんねーん！", "pupu"], ["それ本気で言ってる？", "niyari"]],
      [["あっぶなー！ セーフ！ ぷぷっ", "pupu"], ["ほらね、やっぱりムリなんだって", "doya"], ["おしい…わけないじゃん", "pupu"]],
      [["やったー！ まちがえたー！ ぷぷぷぷっ", "peace"], ["助かった〜！ その調子でまちがえてね♡", "wink"], ["ボクの勝ちが見えてきたな〜", "doya"]]
    ],
    // 連続でまちがえたとき（3回・6回・10回〜）
    streak: { 3: ["3回連続〜！ ぷぷっ", "pupu"], 6: ["…だいじょうぶ？ 手順書読んだ？", "shibushibu"], 10: ["ここまでくると、ちょっとかわいそうになってきた…", "shibushibu"] }
  };
  function okLine(lock) { return ((window.BUGRIN_PUZZLES || {})[lock.id] || {}).ok; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function tier() { const r = B.ratio(); return r < 0.34 ? 0 : (r < 0.7 ? 1 : 2); }
  function react(kind, ms) { const s = pick(SAY[kind][tier()]); B.say(s[0], s[1], ms); }

  // 入力中にのぞき込む（unlock の答えを打って手が止まったとき、ときどき）
  const PEEK = ["ん〜？ それで合ってる？", "ほんとにそれでいいの〜？", "ふーん……", "ドキドキしてきた？ ぷぷっ", "あ、そこ…いや、なんでもない", "それ、ボクも知らないや〜"];
  let peekTimer, peekedLine = "";
  input.addEventListener("input", function () {
    clearTimeout(peekTimer);
    const v = input.value.trim();
    if (!/^unlock\s+\S+\s+\S/i.test(v.normalize("NFKC"))) return;
    peekTimer = setTimeout(function () {
      if (input.value.trim() !== v || peekedLine === v.split(/\s+/)[1]) return;
      if (Math.random() < 0.45) { peekedLine = v.split(/\s+/)[1]; B.say(pick(PEEK), "niyari", 2200); }
    }, 1300);
  });

  async function unlock(args) {
    if (args.length < 2) { print('<span class="c-ng">✕ 書き方がちがいます。</span><span class="c-dim">（手順書を読んだ？）</span>'); B.say("手順書、ちゃんと読んだ？ ぷぷっ", "pupu"); return; }
    const id = args[0], ans = args.slice(1).join("");
    const r = await B.tryUnlock(id, ans);
    const L = r.lock ? "ロック" + esc(r.lock.id) : "";
    switch (r.status) {
      case "nolock": print('<span class="c-ng">✕ ロック' + esc(id) + ' は見つかりません。</span>'); B.say("そんなロック、かけてないよ〜", "niyari"); break;
      case "noagree":
        print('<span class="c-ng">✕ 手順書の注意事項に同意していません</span>');
        B.say("同意もしないで修理する気〜？ ぷぷっ", "pupu", 3500);
        break;
      case "already": print('<span class="c-dim">' + L + " はもう解除されています。</span>"); break;
      case "closed0": print('<span class="c-ng">✕ まずセクション0（修理手順書）のロックを外してください。</span>'); break;
      case "closed1": print('<span class="c-ng">✕ セクション2はまだ開いていません。先にごみ箱を取り戻してください。</span>'); break;
      case "notyet": print('<span class="c-ng">✕ ' + L + " は、同じセクションのほかのロックを全部外すと解除できます。</span>"); B.say("それはまだはやいんじゃない〜", "niyari"); break;
      case "jammed":
        print('<span class="c-ng">✕ ' + L + ' はバグりんにいじられていて、今は受け付けません。（あと ' + r.wait + ' 秒）</span>');
        B.say(pick(["まだいじってる途中だよ〜", "ちょっと待ってて〜 ぷぷっ", "連打するからだよ〜"]), "pupu");
        break;
      case "wrong":
        print('<span class="c-ng">✕ 解除キーがちがいます</span>');
        if (r.jammedNow) {
          print('<span class="c-m">  ⚠ 何度もまちがえたので、バグりんが' + L + 'をいじりました。' + r.wait + ' 秒間、このロックは解除できません。</span>');
          B.say("そんなに連打してもムダだよ〜。しばらく" + L + "はボクがいじっとくね♪", "doya", 5000);
        } else if (SAY.streak[r.streak] || r.streak > 10) {
          const s = SAY.streak[r.streak] || SAY.streak[10]; B.say(s[0], s[1], 4000);
        } else react("wrong");
        break;
      case "ok": {
        print('<span class="c-ok">✓ ' + L + "（" + esc(r.lock.label) + "）を解除しました。サイトの一部が修理されました。</span>");
        const st = B.load();
        if (r.lock.mark.length && st.keys[r.lock.id]) print('<span class="c-dim">  解除キー：</span>' + B.keyHTML(r.lock, st) + '<span class="c-dim">　← 光った文字は、最後のロックで使います</span>');
        if (r.lock.id === "0") print('<span class="c-m">  セクション1・2のロックが外せるようになりました。</span>');
        else if (r.lock.id === "F1") { print('<span class="c-m">  ★ ホームに「ごみ箱」が戻ってきました！</span>'); B.say(okLine(r.lock) || "ご、ごみ箱だけはやめて…！", "aseri", 4000); break; }
        else if (r.lock.id === "F2") { print('<span class="c-m">  ★ ホームでバグりんの「充電ケーブル」が見えるようになりました！</span>'); B.say(okLine(r.lock) || "そ、そのケーブルにはさわらないで！", "aseri", 4000); break; }
        else {
          const sec = r.lock.sec, p = B.progress(sec, st);
          print('<span class="c-dim">  ' + "隠されていたものが少し見えるようになった…気がする。（" + p.done + "/" + p.total + "）</span>");
          if (p.finalOpen && !p.finalSolved) print('<span class="c-y">  ！ 最後のロックが現れました。問題は「修理手順書」の下に追加されています。</span>');
        }
        const line = okLine(r.lock);
        if (line) { const s = pick(SAY.ok[tier()]); B.say(line, s[1], 4000); } else react("ok");
      }
    }
  }

  async function run(line) {
    const raw = line.trim();
    if (!raw) return;
    print('<span class="c-dim">&gt; ' + esc(raw) + "</span>");
    const parts = raw.normalize("NFKC").split(/\s+/);
    const cmd = parts[0].toLowerCase(), args = parts.slice(1);
    if (cmd === "status") status();
    else if (cmd === "unlock") await unlock(args);
    else if (cmd === "help") { print('<span class="c-ng">help は使えません（バグりんに消されました）</span>'); B.say("教えるわけないじゃーん", "pupu"); }
    else if (cmd === "clear") { out.innerHTML = ""; keep(); }
    else if (cmd === "staffjump") {
      const names = { "0": "ロック0まで", "1": "ごみ箱の最後のロックの直前", "2": "ごみ箱を開放", "3": "ケーブルの最後のロックの直前", "4": "ケーブルを開放（対決の直前）", "end": "退治したあと" };
      if (args.length >= 2 && await B.staffJump(args[0].toLowerCase(), args.slice(1).join(""))) {
        history = []; hi = 0; out.innerHTML = "";
        print('<span class="c-ok">進み具合を「' + names[args[0].toLowerCase()] + '」にしました。（運営用）</span>');
      } else print('<span class="c-ng">そんなコマンドはありません。</span>');
    }
    else if (cmd === "staffreset") {
      if (await B.staffReset(args.join(""))) { history = []; hi = 0; out.innerHTML = ""; print('<span class="c-ok">進み具合と画面の履歴を消しました。（運営用）</span>'); }
      else print('<span class="c-ng">そんなコマンドはありません。</span>');
    }
    else if (cmd === "sutats") { print('<span class="c-ng">そんなコマンドはありません。</span>'); B.say("ぷぷっ、ひっかかった〜", "pupu"); }
    else { print('<span class="c-ng">そんなコマンドはありません。</span>'); B.say(pick(["そんなコマンドありませーん", "なにそれ？", "ちゃんと手順書読んだ？"]), "pupu"); }
  }

  document.getElementById("form").addEventListener("submit", function (e) {
    e.preventDefault();
    const v = input.value;
    if (v.trim()) { history.push(v); hi = history.length; keep(); }
    input.value = "";
    clearTimeout(peekTimer); peekedLine = "";
    run(v);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" && hi > 0) { hi--; input.value = history[hi]; e.preventDefault(); }
    if (e.key === "ArrowDown") { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ""; e.preventDefault(); }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest("a, .resident")) input.focus(); });

  const saved = B.getItem(B.LOGKEY);
  if (saved && saved.html) {
    out.innerHTML = saved.html;
    history = saved.history || []; hi = history.length;
    print('<span class="c-dim">──── 再接続しました（前回の続き）────</span>');
  } else {
    print('<span class="c-dim">REC repair console</span>');
    print('<span class="c-dim">（ここにコマンドを入力して Enter）</span>\n');
  }
})();
