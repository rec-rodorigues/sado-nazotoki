// 答え一覧（JSON）から js/locks.js を作る。答えそのものは出力しない。
// 使い方: node tools/make_locks.mjs <answers.json>
//   answer: 文字列 または 配列（先頭がひらがなの正解。2つめ以降は漢字などの別解）
//   mark:   正解の何文字目（0から数える）を「光る文字」にするか
// 出力: 各答えのハッシュと、その答えを鍵にして暗号化した「ひらがなの正解」
//      （正解した人だけが、光る文字の表示に使うひらがなを復元できる）
import { readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const normalize = (text) => {
  let t = String(text || "").normalize("NFKC").toLowerCase();
  t = t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return t.replace(/[\s・、。,.!！?？「」『』()（）\-]/g, "");
};
const sha = (s) => createHash("sha256").update(s).digest();
const hash = (salt, text) => sha("bugrin:" + salt + ":" + normalize(text)).toString("hex");
function enc(id, variant, plain) {
  const pad = sha("bugrin-enc:" + id + ":" + normalize(variant));
  const b = Buffer.from(plain, "utf8");
  if (b.length > 32) throw new Error("answer too long to encrypt: " + plain);
  return Buffer.from(b.map((x, i) => x ^ pad[i])).toString("hex");
}

const src = JSON.parse(readFileSync(process.argv[2], "utf8"));
const locks = src.locks.map((l) => {
  const ans = Array.isArray(l.answer) ? l.answer : [l.answer];
  const canon = normalize(ans[0]);
  return {
    id: l.id, sec: l.sec, label: l.label, final: !!l.final,
    hash: ans.map((a) => hash(l.id, a)),
    enc: ans.map((a) => enc(l.id, a, canon)),
    mark: l.mark || []
  };
});
const out = "// tools/make_locks.mjs で自動生成。手で直さない。\nwindow.BUGRIN_LOCKS = " + JSON.stringify(locks, null, 1) +
  ";\nwindow.BUGRIN_STAFF = " + JSON.stringify(hash("staff", src.staff_reset)) + ";\n";
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "js", "locks.js"), out);
console.log("locks:", locks.length);
