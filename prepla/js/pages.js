// =========================================
// 公式サイトのタブ（News・About Us・What We Do・Our Products・Shop・お問い合わせ）のしかけ
//   About Us   … 代表あいさつのくしゃみ（文字がふるえる・くしゃみで画面がゆれる・顔が変わる）
//   Shop       … 「カートに入れる」を押すと、カートの中身がバグりんになる
//   お問い合わせ … 送信ボタンを押そうとすると、左右に逃げる
// どれも乗っ取り中（body.hacked）だけ。退治したあとは普通のページにもどる
// =========================================
(function () {
  const B = window.Bugrin;
  function hacked() { return document.body.classList.contains("hacked"); }

  // ---------- About Us：代表あいさつ ----------
  const greet = document.getElementById("greet");
  if (greet && "IntersectionObserver" in window) {
    const img = document.getElementById("greet-img");
    const io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || !hacked()) return;
        const el = e.target;
        if (el.dataset.face && img) img.src = "assets/bugrin/" + el.dataset.face + ".png";
        if (el.classList.contains("hex")) el.classList.add("go");
        if (el.id === "achoo" && !el.classList.contains("go")) {
          el.classList.add("go");
          document.body.classList.add("quake");
          setTimeout(function () { document.body.classList.remove("quake"); }, 900);
        }
      });
    }, { rootMargin: "0px 0px -35% 0px" });
    greet.querySelectorAll("[data-face], .hex, #achoo").forEach(function (el) { io.observe(el); });
  }

  // ---------- Shop：カート ----------
  const toast = document.getElementById("cart-toast");
  let toastT = 0;
  document.querySelectorAll(".cart").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!toast) return;
      if (hacked()) {
        toast.innerHTML = '<img src="assets/bugrin/kaishime.png" alt=""><b>🛒 カートに入れました</b><span>カートの中身：バグりん × 1（在庫：∞）</span>';
        if (B) B.say("お買い上げありがと〜。返品はできないよ", "pupu", 2500);
      } else {
        toast.innerHTML = "<b>このページでは購入できません</b><span>COMEL は公式のオンラインショップで販売しています。</span>";
      }
      toast.classList.add("show");
      clearTimeout(toastT);
      toastT = setTimeout(function () { toast.classList.remove("show"); }, 3200);
    });
  });

  // ---------- お問い合わせ：逃げる送信ボタン ----------
  const send = document.getElementById("cf-send"), row = document.getElementById("cf-row"), msg = document.getElementById("cf-msg");
  if (send && row) {
    const MAX = 8;            // この回数逃げたら、つかれて押せるようになる
    let n = 0, side = 1;
    const LINES = ["おっと", "ざんねーん", "こっちだよ〜", "おそいおそい", "ぷぷっ", "まだまだ", "はぁ…はぁ…", "つ、つかれた…"];
    function run(e) {
      if (!hacked() || n >= MAX) return false;
      const w = row.clientWidth, bw = send.offsetWidth;
      const room = Math.max(0, (w - bw) / 2 - 8);
      side = -side;
      send.style.transform = "translateX(" + (side * room * (0.6 + Math.random() * 0.4)) + "px)";
      n++;
      if (B && (n === 1 || n === 4 || n === MAX)) B.say(LINES[n - 1], n === MAX ? "hahha" : "pupu", 1800);
      if (n >= MAX) send.textContent = "送信（つかれた）";
      if (e) { e.preventDefault(); e.stopPropagation(); }
      return true;
    }
    send.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") run(e); });
    send.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") run(e); });
    send.addEventListener("click", function (e) {
      if (hacked() && n < MAX) { run(e); return; }
      msg.innerHTML = hacked()
        ? '<img src="assets/bugrin/kyakka.png" alt="">送信しました。<br>――0.1秒後――<br>バグりんより返信：「読んでないけど、却下」'
        : "このページからは送信できません。お問い合わせは、Precious Plastic Waseda 公式サイトのフォームからお願いします。";
      msg.classList.add("show");
    });
  }
})();
