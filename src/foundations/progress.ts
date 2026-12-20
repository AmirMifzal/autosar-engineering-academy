const key = "autosar-progress-v1";
export function validProgress(input: unknown) {
  if (!Array.isArray(input)) return [];
  return [
    ...new Set(
      input.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 13),
    ),
  ];
}
export function loadProgress(): number[] {
  try {
    return validProgress(JSON.parse(localStorage.getItem(key) ?? "[]"));
  } catch {
    return [];
  }
}
export function saveProgress(ids: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(validProgress(ids)));
  } catch {}
}
