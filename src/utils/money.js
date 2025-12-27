export function money(n) {
  return `$${Math.round(n).toLocaleString()}`;
}