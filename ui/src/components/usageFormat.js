// Shared formats for model use: counts, money and time.
export const count = v => Number(v || 0).toLocaleString();

// "$0.0042" for small sums, "$1.27" once over a dollar.
export function money(v) {
  if (v == null) return "";
  const x = Number(v);
  return `$${x.toFixed(x !== 0 && Math.abs(x) < 1 ? 4 : 2)}`;
}

// "850 ms", "12.4 s", "3 m 05 s", "1 h 02 m"
export function duration(ms) {
  const x = Number(ms || 0);
  if (x < 1000) return `${Math.round(x)} ms`;
  const s = x / 1000;
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60), h = Math.floor(m / 60);
  if (h) return `${h} h ${String(m % 60).padStart(2, "0")} m`;
  return `${m} m ${String(Math.round(s % 60)).padStart(2, "0")} s`;
}

// One message's model use, as a short line: "2 calls · 8,448 in / 310 out · $0.0123 · 4.2 s".
export function usageLine(t) {
  const parts = [`${t.calls} call${t.calls === 1 ? "" : "s"}`, `${count(t.input)} in / ${count(t.output)} out`];
  if (t.cost_usd != null) parts.push(money(t.cost_usd) + (t.unpriced ? ` (+${t.unpriced} unpriced)` : ""));
  if (t.ms != null) parts.push(duration(t.ms));
  return parts.join(" · ");
}
