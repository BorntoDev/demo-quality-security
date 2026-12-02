/** Route param -> positive integer id, or null for anything else ("abc", "0", "1.5"). */
export function parseRequestId(value: string): number | null {
  if (!/^\d{1,9}$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return id > 0 ? id : null;
}
