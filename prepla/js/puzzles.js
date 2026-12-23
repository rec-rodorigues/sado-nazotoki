// =========================================
// 問題の中身（ロックの「🔒」を押すと出る／修理手順書の下にまとまる）
//   title … 問題のタイトル　body … 問題文（HTML）
//   hints … ヒント（順に開く）。12/15 の決定で今は使わない（書けば表示される）
//   open  … 問題を開いたときのバグりんのセリフ　ok … 正解したときのセリフ
//   init  … 問題に動きがあるとき（間違い探しなど）に呼ばれる
//   ※ 答えはここに書かない（答えは locks.js のハッシュで判定）
//   ※ 図は問題ページ「修正版と追加の謎」から書き出したもの
// =========================================
window.BUGRIN_PUZZLES = {
 "0": {
  "title": "修理手順書をもとに戻せ",
  "body": "<p>修理手順書が、バグりんにめちゃくちゃに書き換えられている。手順書を読み解いて、<b>ロック0の解除キー</b>を見つけよう。</p><p class=\"pz-sub\">手順書は上のメニューの「修理手順書」から見られます。</p>",
  "open": "手順書？ ボクがちょっとアレンジしといたよ。おしゃれでしょ？",
  "ok": "え、見えないインク見つけたの？ 目、よすぎない？"
 },
 "1": {
  "title": "光る枠",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q1.jpg\" alt=\"3つの？の文字を7セグメントの枠に入れると、枠の中に3つの文字が重なっている図\"></div><p class=\"pz-ask\">枠の中に重なっている3つの文字を使ってできる単語は？</p>",
  "open": "ピカピカ光ってきれいでしょ。読めるもんなら読んでみな",
  "ok": "そんな言葉、ボクには関係ないね。ぷいっ"
 },
 "2": {
  "title": "3人のふきだし",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q2.jpg\" alt=\"3人のふきだしと、番号のついたマス（11マス・4マス・4マス）。⑥⑤③＝ハート。こたえは④①②\"></div><p class=\"pz-ask\">ふきだしに入る言葉を考えて、④①②を読もう。</p>",
  "open": "3人がなにか言ってるけど、ボクには聞こえな〜い",
  "ok": "ちょ、それ、ボクがされたらイヤなやつ！？"
 },
 "3": {
  "title": "ドードーの箱",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q3.jpg\" alt=\"走る人・ジャンプする人・説明する人・歩く2人と、番号の箱が矢印の輪でつながった図。②①り＝怒り。③①②＝？\"></div><p class=\"pz-ask\">③①②に入る言葉は？</p>",
  "open": "ドードー？ ボクのほうがかわいいもんね",
  "ok": "まさか、あの粉砕機のことじゃないよね…？"
 },
 "4": {
  "title": "プレプラin早稲田",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q4.jpg\" alt=\"マス目の地図。プレプラのアーチ、キャップ、馬、子ども、チューリップ、洗面器、棚、くし。？のマスには何が隠れている？\"></div>",
  "open": "ロドの人気企画？ ボクのほうが人気だもん",
  "ok": "ロドの人気企画？ ボクも入れて！ …だめ？"
 },
 "5": {
  "title": "活動の写真の順番がバラバラ！",
  "body": "<p>What We Do の「活動の様子」の写真8枚が、バグりんにバラバラにされている。<b>正しい順番</b>に並べ替えよう。</p><p class=\"pz-sub\">What We Do のページで、写真を2枚えらぶと入れ替わります。</p>",
  "open": "活動の写真、シャッフルしといた〜。思い出、ぐちゃぐちゃ〜",
  "ok": "ボ、ボクに弱点なんてないもんね！！"
 },
 "6": {
  "title": "いたずらされた Event Blog",
  "body": "<div class=\"pz-fig\"><svg viewBox=\"0 0 380 400\" role=\"img\" aria-label=\"バグりんの5つの発言と、Event Blog の5つの記事\"><rect x=\"6\" y=\"10\" width=\"70\" height=\"40\" rx=\"6\" fill=\"#ffffff\" stroke=\"#141414\" stroke-width=\"2\"></rect><text x=\"41\" y=\"28\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#141414\">早稲田祭</text><text x=\"41\" y=\"43\" text-anchor=\"middle\" font-size=\"10\" fill=\"#6b2fb3\">11月7日</text><rect x=\"80\" y=\"10\" width=\"70\" height=\"40\" rx=\"6\" fill=\"#ffffff\" stroke=\"#141414\" stroke-width=\"2\"></rect><text x=\"115\" y=\"28\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#141414\">センター祭</text><text x=\"115\" y=\"43\" text-anchor=\"middle\" font-size=\"10\" fill=\"#6b2fb3\">10月25日</text><rect x=\"154\" y=\"10\" width=\"70\" height=\"40\" rx=\"6\" fill=\"#ffffff\" stroke=\"#141414\" stroke-width=\"2\"></rect><text x=\"189\" y=\"28\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#141414\">稲門祭</text><text x=\"189\" y=\"43\" text-anchor=\"middle\" font-size=\"10\" fill=\"#6b2fb3\">10月18日</text><rect x=\"228\" y=\"10\" width=\"70\" height=\"40\" rx=\"6\" fill=\"#ffffff\" stroke=\"#141414\" stroke-width=\"2\"></rect><text x=\"263\" y=\"28\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"700\" fill=\"#141414\">ランランひろば</text><text x=\"263\" y=\"43\" text-anchor=\"middle\" font-size=\"10\" fill=\"#6b2fb3\">8月5日</text><rect x=\"302\" y=\"10\" width=\"70\" height=\"40\" rx=\"6\" fill=\"#ffffff\" stroke=\"#141414\" stroke-width=\"2\"></rect><text x=\"337\" y=\"28\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#141414\">交流会</text><text x=\"337\" y=\"43\" text-anchor=\"middle\" font-size=\"10\" fill=\"#6b2fb3\">12月23日</text><circle cx=\"36\" cy=\"96\" r=\"22\" fill=\"#6b2fb3\"></circle><circle cx=\"28\" cy=\"92\" r=\"4\" fill=\"#fff\"></circle><circle cx=\"44\" cy=\"92\" r=\"4\" fill=\"#fff\"></circle><path d=\"M28 104 q8 6 16 0\" stroke=\"#fff\" stroke-width=\"2.5\" fill=\"none\"></path><text x=\"110\" y=\"102\" text-anchor=\"middle\" font-size=\"16\" font-weight=\"900\" fill=\"#6b2fb3\">ぷぷっ</text><circle cx=\"24\" cy=\"150\" r=\"12\" fill=\"#e0402a\"></circle><text x=\"24\" y=\"154.68\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"#fff\">1</text><rect x=\"44\" y=\"136\" width=\"328\" height=\"30\" rx=\"14\" fill=\"#ffffff\" stroke=\"#6b2fb3\" stroke-width=\"2\"></rect><text x=\"52\" y=\"156\" font-size=\"11.8\" fill=\"#141414\">「いたずらしたのは、11月か12月の記事だよ」</text><circle cx=\"24\" cy=\"200\" r=\"12\" fill=\"#e0402a\"></circle><text x=\"24\" y=\"204.68\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"#fff\">2</text><rect x=\"44\" y=\"186\" width=\"328\" height=\"30\" rx=\"14\" fill=\"#ffffff\" stroke=\"#6b2fb3\" stroke-width=\"2\"></rect><text x=\"52\" y=\"206\" font-size=\"11.8\" fill=\"#141414\">「ランランひろばには、いたずらしてないよ」</text><circle cx=\"24\" cy=\"250\" r=\"12\" fill=\"#e0402a\"></circle><text x=\"24\" y=\"254.68\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"#fff\">3</text><rect x=\"44\" y=\"236\" width=\"328\" height=\"30\" rx=\"14\" fill=\"#ffffff\" stroke=\"#6b2fb3\" stroke-width=\"2\"></rect><text x=\"52\" y=\"256\" font-size=\"11.8\" fill=\"#141414\">「いたずらしたのは、センター祭だよ」</text><circle cx=\"24\" cy=\"300\" r=\"12\" fill=\"#e0402a\"></circle><text x=\"24\" y=\"304.68\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"#fff\">4</text><rect x=\"44\" y=\"286\" width=\"328\" height=\"30\" rx=\"14\" fill=\"#ffffff\" stroke=\"#6b2fb3\" stroke-width=\"2\"></rect><text x=\"52\" y=\"306\" font-size=\"11.8\" fill=\"#141414\">「いたずらしたのは、稲門祭かセンター祭だよ」</text><circle cx=\"24\" cy=\"350\" r=\"12\" fill=\"#e0402a\"></circle><text x=\"24\" y=\"354.68\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"#fff\">5</text><rect x=\"44\" y=\"336\" width=\"328\" height=\"30\" rx=\"14\" fill=\"#ffffff\" stroke=\"#6b2fb3\" stroke-width=\"2\"></rect><text x=\"52\" y=\"356\" font-size=\"11.8\" fill=\"#141414\">「交流会にもセンター祭にも、いたずらしてないよ」</text></svg></div><p class=\"pz-ask\">バグりんが、Event Blog の5つの記事のうち1つにいたずらした。バグりんの発言のうち、本当のことは2つだけ。いたずらされた記事は？（記事の名前をひらがなで）</p>",
  "open": "ボク、ウソつかないよ？ …たぶんね",
  "ok": "な、なんでボクのウソがわかったの！？"
 },
 "7": {
  "title": "あるとなし",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q6.jpg\" alt=\"あるとなしの表。ある：無料・コーヒー・昨日・紹介。なし：有料・牛乳・明日・案内。お金・牧場・今日・提示から選ぶ\"></div><p class=\"pz-ask\">「ある」に分類される単語を、ひらがなで答えよう。</p>",
  "open": "あるなしクイズ？ ボクの「ある」は電気、「なし」はごみ箱",
  "ok": "ふん、どうせボクの天下だもんね"
 },
 "8": {
  "title": "漢字の分数",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q7.jpg\" alt=\"分数の計算。分子：培数空晴、分母：攻案否境\"></div>",
  "open": "分数？ ボク、算数はとくいだよ。たぶん",
  "ok": "ボクだって、がんばっていたずらしてるもん"
 },
 "9": {
  "title": "十字の矢印",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q8.jpg\" alt=\"十字に並んだ箱と矢印。右の先に黄色、下の先に黒、上の先は？。こたえは？く\"></div>",
  "open": "矢印がいっぱい。どっちに行けばいいか、ボクもわかんない",
  "ok": "ボクのいたずらの跡、消さないでよね"
 },
 "10": {
  "title": "バグりんの部屋（間違い探し）",
  "body": "<div class=\"spot\"><div class=\"spot-pair\"><img src=\"assets/puzzles/spot_L.jpg\" alt=\"バグりんの部屋（左）\"><div class=\"spot-r\"><img src=\"assets/puzzles/spot_R.jpg\" alt=\"バグりんの部屋（右）。ちがうところを押せる\"><div class=\"spot-key\"></div></div></div><p class=\"spot-n\">右の絵でちがうところを押そう：<b>0</b> / 5 こ見つけた</p></div><p class=\"pz-ask\">左と右で、ちがうところが5つある。ぜんぶ見つけたら…？ ぷぷっ</p>",
  "open": "ボクのお部屋、勝手にのぞかないでよ〜。充電ケーブルなんてないからね",
  "ok": "ボクの弱み、バレちゃった…"
 },
 "F1": {
  "title": "最後の迷路（その1）",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q5.jpg\" alt=\"カタカナの迷路。タイトル ↑←↓→。スタートとゴール、やおや・はなや・さかや・にくや・パンや\"></div>",
  "open": "ここまで来たの！？ で、でもこれだけは絶対に解かせないから！",
  "ok": "そ、それが戻ってきたら困る…！ こっち来ないで〜！"
 },
 "F2": {
  "title": "最後の迷路（その2）",
  "body": "<div class=\"pz-fig pz-img\"><img src=\"assets/puzzles/q9.jpg\" alt=\"秘密の地図「からし〜からあげへ」。全てのものを食べて文字を辿れ！ただし、同じ道は通れない。ひらがなと食べ物が並んだ迷路\"></div>",
  "open": "ここまで来たの！？ で、でも充電ケーブルは絶対に渡さないから！",
  "ok": "ケーブル、見つかっちゃった！？ やめて〜！"
 }
};

// ---------- ロック10：間違い探し ----------
(function () {
  // 絵の大きさ 1944×1548 のときの位置と半径（窓の星・時計の長い針・ぷぷつ・本の色・バグりんの「！」）
  const SPOTS = [[480, 270, 60], [872, 300, 120], [1168, 876, 70], [1672, 322, 80], [262, 1062, 80]];
  const KEY = "7720dcc2dae4b99e7134b5cfd5972363b2fca31221aecc25c20a72";
  const SAY = ["げっ、見つかった…", "そ、そこはたまたまだよ", "ちょ、見すぎ！", "あと少しとか言わないで…"];
  window.BUGRIN_PUZZLES["10"].init = function (el) {
    const B = window.Bugrin;
    const box = el.querySelector(".spot-r");
    if (!box) return;
    const img = box.querySelector("img");
    function draw() {
      const st = B.load();
      const found = st.spots || [];
      box.querySelectorAll(".spot-ring").forEach(function (r) { r.remove(); });
      found.forEach(function (i) {
        const s = SPOTS[i], r = document.createElement("span");
        r.className = "spot-ring";
        r.style.left = (s[0] / 19.44) + "%"; r.style.top = (s[1] / 15.48) + "%";
        r.style.width = (Math.max(s[2], 70) * 2 / 19.44) + "%";
        box.appendChild(r);
      });
      el.querySelector(".spot-n b").textContent = found.length;
      if (found.length === SPOTS.length) showKey(false);
    }
    async function showKey(fresh) {
      const k = box.querySelector(".spot-key");
      if (k.childNodes.length) return;
      const text = await B.decrypt(KEY, "bugrin-spot:0,1,2,3,4");
      k.innerHTML = Array.from(text).map(function (c, i) { return '<span style="--i:' + i + '">' + c + "</span>"; }).join("");
      k.classList.toggle("fresh", !!fresh);
    }
    img.addEventListener("click", function (e) {
      const rect = img.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * 1944, y = (e.clientY - rect.top) / rect.height * 1548;
      const st = B.load();
      st.spots = st.spots || [];
      const hit = SPOTS.findIndex(function (s, i) {
        return st.spots.indexOf(i) < 0 && Math.hypot(x - s[0], y - s[1]) < Math.max(s[2], 70) * 1.3;
      });
      if (hit < 0) return;
      st.spots.push(hit);
      B.save(st);
      draw();
      if (st.spots.length === SPOTS.length) { showKey(true); B.say("あっ、ちょ、それ見ちゃダメ…！", "aseri", 4000); }
      else B.say(SAY[Math.floor(Math.random() * SAY.length)], "aseri", 2200);
    });
    draw();
  };
})();
