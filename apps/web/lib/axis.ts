// At most four round steps from zero up to the highest value.
export function axisTicks(max: number, steps?: number[]): number[] {
  const power = 10 ** Math.floor(Math.log10(max / 4 || 1));
  const choices = steps ?? [1, 2, 2.5, 5, 10].map((n) => n * power);
  const fits = (n: number) => n * 4 >= max && Number.isInteger(n);
  const step = choices.find(fits) ?? Math.max(1, Math.ceil(max / 4));
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
