// Deterministic BotArena bidder: scarcity-shaded and seat-aware.
//
// Input file: N, then N lines `order size ceiling capacity seat`.
// Output: N lines, `pass` or an integer bid in (cost, ceiling],
// where cost is 3 points per unit of size.  Capacity is the
// remaining capacity at that order.  No clock, no randomness:
// identical input always writes identical output.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const COST_PER_UNIT = 3;

interface Order {
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

function parse(text: string): Order[] {
  const rows = text.trim().split("\n").filter((r) => r.trim() !== "");
  const count = Number(rows[0]);
  const orders: Order[] = [];
  for (let i = 1; i <= count && i < rows.length; i++) {
    const parts = rows[i].trim().split(/\s+/).map(Number);
    // Line shape: order size ceiling capacity seat.
    const [, size, ceiling, capacity, seat] = parts;
    orders.push({ size, ceiling, capacity, seat });
  }
  return orders;
}

function bidFor(order: Order, index: number, total: number): string {
  const cost = COST_PER_UNIT * order.size;
  if (order.size > order.capacity || order.ceiling <= cost) return "pass";
  const room = order.ceiling - cost;
  // Scarcity: how tight capacity is against the orders still to come.
  const remaining = Math.max(1, total - index);
  const unitsPerOrder = order.capacity / remaining;
  const tightness = Math.min(1, Math.max(0, 1 - unitsPerOrder / 40));
  // Ask a bigger share of the room when capacity is scarce.
  let share = 0.22 + 0.56 * tightness; // 22% plentiful, 78% tight
  // Rich orders are worth shading down a little to actually win.
  const marginPerUnit = room / Math.max(1, order.size);
  if (marginPerUnit > 6) share -= 0.08;
  // Thin early orders while tight: keep units for better ones.
  if (marginPerUnit < 1.5 && tightness > 0.6 && index < total / 2) {
    return "pass";
  }
  let bid = cost + Math.max(1, Math.round(room * share));
  // Seat 2 loses ties, so shade one point lower there.
  if (order.seat === 2) bid -= 1;
  bid = Math.min(order.ceiling, Math.max(cost + 1, bid));
  return String(bid);
}

const name = readdirSync(inputDir)[0];
const orders = parse(readFileSync(`${inputDir}/${name}`, "utf8"));
const lines = orders.map((order, i) => bidFor(order, i, orders.length));
mkdirSync(outputDir, { recursive: true });
writeFileSync(
  `${outputDir}/${name.replace(/\.in$/, ".out")}`,
  lines.join("\n") + "\n",
);
