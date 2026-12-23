// =========================================
// ロック5：記事の写真の並べ替え（プレプラ版）
//   写真を2枚えらぶと入れ替わる。8枚とも正しい順番になったときだけ、解除キーが「じわぁ」と出る
//   （正しい順番はファイル名からはわからないようにしてある）
// =========================================
(function () {
  const B = window.Bugrin;
  const grid = document.getElementById("sortgrid");
  if (!grid) return;
  const CAP = {"pp_533d65":"成形機でくしづくり","pp_91e42d":"シビックセンターでの出展","pp_5bd059":"できあがった作品","pp_f702c4":"テントで成形体験","pp_dac371":"アイロンで成形体験","pp_e0b0cd":"ストラップを持って","pp_af34d7":"リサイクル体験ブース","pp_ef7e34":"3Rの授業"};
  const START = ["pp_f702c4","pp_af34d7","pp_533d65","pp_ef7e34","pp_5bd059","pp_e0b0cd","pp_91e42d","pp_dac371"];
  const OK = "0cad2051e6d7e99ca6e826b9e085696633c261fd167fb5af6ef26ddc1eaeaba4";
  const KEY = "f8782ebd0a0a703ccac0c376d9afae9623ad0c3cda99aa8a";
  // 答え（8文字）を8枚の写真に1文字ずつ出す：じ／ゃ／く／て／ん／を／つ／け
  const GROUP = [1, 1, 1, 1, 1, 1, 1, 1];
  let sel = -1;

  function order() { const st = B.load(); return (st.sort && st.sort.length === START.length) ? st.sort : START.slice(); }
  async function check(o) { return B.hex(await B.sha("bugrin-sortok:" + o.join(","))) === OK; }
  async function render(fresh) {
    const st = B.load();
    const fixed = !!st.solved["5"] || !!st.defeated;
    let o = order();
    const right = await check(o);
    const done = fixed || right;
    const chars = done ? Array.from(await B.decrypt(KEY, "bugrin-sort:" + o.join(","))) : [];
    let at = 0;
    const key = GROUP.map(function (g) { const s = chars.slice(at, at + g).join(""); at += g; return s; });
    grid.innerHTML = o.map(function (n, i) {
      return '<div class="sortcard' + (i === sel ? " sel" : "") + '" data-i="' + i + '" style="--i:' + i + '">' +
        '<div class="ph"><img src="assets/photos/' + n + '.jpg" alt="" draggable="false"></div>' +
        (right && !fixed ? '<span class="key">' + (key[i] || "") + "</span>" : "") +
        '<p><span class="n">' + CAP[n] + '</span><span class="h">？？？</span></p></div>';
    }).join("");
    grid.classList.toggle("done", done);
    grid.classList.toggle("fresh", !!fresh);
  }
  grid.addEventListener("click", async function (e) {
    const c = e.target.closest(".sortcard");
    if (!c || grid.classList.contains("done")) return;
    const i = Number(c.getAttribute("data-i"));
    if (sel < 0) { sel = i; c.classList.add("sel"); return; }
    if (sel === i) { sel = -1; c.classList.remove("sel"); return; }
    const o = order();
    const t = o[sel]; o[sel] = o[i]; o[i] = t;
    sel = -1;
    const st = B.load(); st.sort = o; B.save(st);
    const ok = await check(o);
    await render(ok);
    if (ok) setTimeout(function () { B.say("あっ、ちょ、それ見ちゃダメ…！", "aseri", 4500); }, 600);
  });
  document.addEventListener("bugrin:apply", function () { render(false); });
  render(false);
})();
