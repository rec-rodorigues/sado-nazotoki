// =========================================
// ロック5：夏合宿の写真の並べ替え
//   写真を2枚えらぶと入れ替わる。8枚とも正しい順番になったときだけ、解除キーが「じわぁ」と出る
//   （正しい順番はファイル名からはわからないようにしてある）
// =========================================
(function () {
  const B = window.Bugrin;
  const grid = document.getElementById("sortgrid");
  if (!grid) return;
  const CAP = {"p_075767": "ビーチクリーン", "p_fa2fe7": "帰りのフェリー", "p_87fdbe": "坂野酒店の前で", "p_abc240": "岩場に登る", "p_c34e27": "フェリーで佐渡へ", "p_28fb5f": "浜焼き", "p_9e08c3": "棚田を見下ろす展望台", "p_509214": "夕暮れの海"};
  const START = ["p_509214", "p_fa2fe7", "p_c34e27", "p_abc240", "p_075767", "p_9e08c3", "p_28fb5f", "p_87fdbe"];
  const OK = "d0cca74cfe33ec352bbffc4c163984a16056752b028e57823f8bef608c0a80b2";
  const KEY = "ce0d15819c0faf9d05e531e4d35c5d5def0531b8a633431c";
  let sel = -1;

  function order() { const st = B.load(); return (st.sort && st.sort.length === START.length) ? st.sort : START.slice(); }
  async function check(o) { return B.hex(await B.sha("bugrin-sortok:" + o.join(","))) === OK; }
  async function render(fresh) {
    const st = B.load();
    const fixed = !!st.solved["5"] || !!st.defeated;
    let o = order();
    const right = await check(o);
    const done = fixed || right;
    const key = done ? Array.from(await B.decrypt(KEY, "bugrin-sort:" + o.join(","))) : [];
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
