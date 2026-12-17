// =========================================
// 修理手順書：6の注意事項に「同意する」まで、7と8は出てこない
//   同意するまでは、修理用画面の unlock も受け付けない（core.js の noagree）
// =========================================
(function () {
  const B = window.Bugrin;
  const box = document.getElementById("agree");
  if (!box) return;
  const doc = box.closest(".doc");
  const msg = document.getElementById("agree-msg");
  function show() { doc.classList.toggle("agreed", !!B.load().agreed); }
  { const st0 = B.load(); if (!st0.firstManual) { st0.firstManual = true; B.save(st0); } }
  document.getElementById("agree-yes").addEventListener("click", function () {
    if (!document.getElementById("agree-chk").checked) {
      msg.textContent = "⚠ チェックボックスにチェックを入れてください。";
      return;
    }
    const st = B.load();
    st.agreed = Date.now();
    B.save(st);
    msg.textContent = "";
    show();
    B.say("ほんとに全部読んだ〜？ ぷぷっ", "hanko", 4000);
  });
  document.getElementById("agree-no").addEventListener("click", function () {
    msg.textContent = "";
    B.say("えっ、読まなかったの？ ぷぷっ", "fukidasu", 3500);
  });
  show();
})();
