import { hex, bytes } from "./engine.ts";
export function crc(data: number[], alg = 0) {
  const width = alg === 2 ? 16 : 8,
    mask = (1 << width) - 1,
    poly = [0x1d, 0x2f, 0x1021, 0x1d][alg],
    steps: string[][] = [];
  let r = alg === 3 ? 0 : mask;
  for (const b of data) {
    r ^= b << (width - 8);
    const row = [hex(b), hex(r, width / 4)];
    for (let n = 0; n < 8; n++) {
      r = ((r << 1) ^ (r & (1 << (width - 1)) ? poly : 0)) & mask;
      row.push(hex(r, width / 4));
    }
    steps.push(row);
  }
  return { value: r ^ (alg < 2 ? mask : 0), steps };
}
export function protect(
  data: number[],
  id: number,
  count: number,
  p2: boolean,
) {
  const body = [count, ...data];
  return [
    crc(p2 ? [...body, id & 255] : [id & 255, id >> 8, ...body], p2 ? 1 : 3)
      .value,
    ...body,
  ];
}
export function segments(a: number[]) {
  if (a.length < 8) return [bytes([a.length, ...a])];
  const lines = [
    bytes([16 + (a.length >> 8), a.length & 255, ...a.slice(0, 6)]),
    "FC ‹ 30 00 00",
  ];
  for (let j = 6; j < a.length; j += 7)
    lines.push(bytes([32 + ((1 + (j - 6) / 7) % 16), ...a.slice(j, j + 7)]));
  return lines;
}
export const parseHex = (v: string) =>
  /^(?:[\da-fA-F]{2}){1,64}$/.test(v.replace(/\s/g, ""))
    ? v
        .replace(/\s/g, "")
        .match(/../g)!
        .map((x) => parseInt(x, 16))
    : [];
