// Scarcity-shaded, seat-aware deterministic BotArena bidder.
//
// Short note — how it chooses a bid:
//   * Pass whenever no valid bid exists (size > capacity left, or the ceiling
//     is not above the cost of 3 points per capacity unit).
//   * Otherwise price the capacity it would spend. Capacity is scarce when
//     what is left is small against the orders still to come, so the bid
//     takes a larger share of the room between cost+1 and the ceiling the
//     scarcer capacity is: about 22% of the room when capacity is plentiful,
//     up to about 78% when it is tight. Rich orders (high margin per unit)
//     are shaded a little lower to win them; thin orders early in the duel,
//     while capacity is already tight, are passed to keep units for better
//     orders later.
//   * Seat 2 loses equal bids, so from seat 2 it bids one point lower than
//     the same moment in seat 1 (never below cost+1).
//   * The result is always clamped into [cost+1, ceiling], so every bid is a
//     whole number above cost, not above the ceiling, with capacity to pay.
//   * Pure function of the input line: no randomness, no clock, no state
//     carried between lines — two runs write identical bytes.
//
// Input:  /input/<id>.in  (MAKEFUN_INPUT_DIR overrides /input locally)
//         line 1 is N, then N lines "order size ceiling capacity seat".
// Output: /output/<id>.out (MAKEFUN_OUTPUT_DIR overrides /output locally)
//         N lines, each "pass" or the integer bid.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

function decide(order: number, size: number, ceiling: number, capacity: number, seat: number): string {
  const cost = 3 * size;
  const lo = cost + 1;
  if (size > capacity || lo > ceiling) return 'pass';

  const ordersLeft = Math.max(1, 31 - order);
  const marginPerUnit = (ceiling - cost) / size;

  // Keep scarce capacity for richer orders: pass thin ones early.
  if (order <= 22 && capacity <= 14 && marginPerUnit < 1.6) return 'pass';

  // Shadow price of capacity: scarcer capacity -> take more of the room.
  const perOrder = capacity / ordersLeft;
  let share = perOrder < 0.7 ? 0.78 : perOrder < 1.2 ? 0.55 : perOrder < 2 ? 0.36 : 0.22;
  // Win the rich orders: shade down when the margin per unit is high.
  if (marginPerUnit >= 4) share -= 0.1;
  else if (marginPerUnit >= 3) share -= 0.05;

  let bid = lo + Math.floor((ceiling - lo) * share);
  if (seat === 2) bid -= 1; // seat 1 wins ties, so seat 2 must undercut
  if (bid < lo) bid = lo;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(inputDir)) {
  if (!name.endsWith('.in')) continue;
  const text = readFileSync(join(inputDir, name), 'utf8');
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  const n = Number(lines[0]);
  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const [order, size, ceiling, capacity, seat] = lines[i + 1].trim().split(/\s+/).map(Number);
    answers.push(decide(order, size, ceiling, capacity, seat));
  }
  writeFileSync(join(outputDir, name.replace(/\.in$/, '.out')), answers.join('\n') + '\n');
}
