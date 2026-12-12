// 答え一覧（JSON）から js/locks.js を作る。答えそのものは出力しない（ハッシュだけ）。
// 使い方: node tools/make_locks.mjs <answers.json>
import { readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const normalize = (text) => {
  let t = String(text || "").normalize("NFKC").toLowerCase();
  t = t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return t.replace(/[\s・、。,.!！?？「」『』()（）\-]/g, "");
};
const hash = (salt, text) => createHash("sha256").update("bugrin:" + salt + ":" + normalize(text)).digest("hex");

const src = JSON.parse(readFileSync(process.argv[2], "utf8"));
const locks = src.locks.map((l) => ({ id: l.id, sec: l.sec, label: l.label, final: !!l.final, hash: hash(l.id, l.answer) }));
const out = "// tools/make_locks.mjs で自動生成。手で直さない。\nwindow.BUGRIN_LOCKS = " + JSON.stringify(locks, null, 1) +
  ";\nwindow.BUGRIN_STAFF = " + JSON.stringify(hash("staff", src.staff_reset)) + ";\n";
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "js", "locks.js"), out);
console.log("locks:", locks.length);
