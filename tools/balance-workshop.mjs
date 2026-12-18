// Печать баланса сундуков. Запуск: node tools/balance-workshop.mjs
import { NODES, nodePool, nodeBalance, catalogCovers, POOL_MIN } from "../assets/js/core/workshop.js";
import { MUSEUM_PAINTINGS } from "../assets/js/catalog/index.js";

const rows = NODES.filter((n, i, all) => n.id === "heart" || all.findIndex((x) => x.step === n.step && x.family) === i || n.family === "elements");
const seen = new Set();
let outside = 0;
console.log("id\tfamily\tstep\tslots\tguarantee\tprice\tinput\treward\tratio\tpool\tcover");
for (const node of NODES) {
  if (node.id !== "heart" && node.family !== "elements") continue;
  if (seen.has(node.step + ":" + (node.family || "heart"))) continue;
  seen.add(node.step + ":" + (node.family || "heart"));
  const b = nodeBalance(node);
  const pool = nodePool(MUSEUM_PAINTINGS, node).length;
  const cover = catalogCovers(node, MUSEUM_PAINTINGS);
  const pct = Math.round(b.ratio * 1000) / 10;
  const flag = b.ratio < 0.55 || b.ratio > 0.75 ? " OUT" : "";
  if (flag) outside++;
  const slots = node.slots.map((sl) => {
    const who = sl.aspect || sl.family || "?";
    const bits = [who];
    if (sl.minRarity) bits.push(sl.minRarity);
    if (sl.main) bits.push("main");
    return bits.join(":");
  }).join(" | ");
  console.log([node.id, node.family || "—", node.step, slots, node.guarantee, b.price, b.input, b.reward, pct + "%" + flag, pool, cover ? "ok" : "FAIL"].join("\t"));
}
console.log("nodes " + NODES.length + ", pool floor " + POOL_MIN + ", outside band " + outside);
void rows;
