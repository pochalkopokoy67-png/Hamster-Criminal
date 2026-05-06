/** "1 234 567" вместо "1234567". */
export function formatCoins(value: number): string {
  const v = Math.floor(value);
  return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** "1.2K" / "3.4M" / "2.1B" — для коротких подписей. */
export function formatCompact(value: number): string {
  const v = Math.floor(value);
  if (v < 1000) return v.toString();
  if (v < 1_000_000) return (v / 1000).toFixed(v < 10_000 ? 2 : 1).replace(/\.0$/, "") + "K";
  if (v < 1_000_000_000)
    return (v / 1_000_000).toFixed(v < 10_000_000 ? 2 : 1).replace(/\.0$/, "") + "M";
  return (v / 1_000_000_000).toFixed(2).replace(/\.0+$/, "") + "B";
}
