/** Coin amounts the way the game shows big stacks: 950K, 12.4M, 1.25B. */
export function gp(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const abs = Math.abs(n), sign = n < 0 ? '-' : '';
  for (const [size, u] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (abs >= size) {
      const v = abs / size;
      return `${sign}${Number(v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2))}${u}`;
    }
  }
  return `${sign}${Math.round(abs)}`;
}

export const whole = (n: number | null | undefined) => (n === null || n === undefined ? '—' : n.toLocaleString('en-US'));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function day(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
