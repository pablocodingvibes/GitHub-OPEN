export type Chart = {
  width: number;
  height: number;
  cells: number[];
  palette: string[];
  counts: number[];
};
export function chartDimensions(width: number) {
  const safe = Math.max(24, Math.min(100, Math.round(width)));
  return { width: safe, height: Math.round(((safe * 560) / 600) * 1.25) };
}
export function buildChart(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors = 5,
): Chart {
  const frequencies = new Map<string, number>();
  for (let i = 0; i < data.length; i += 4)
    if ((data[i + 3] ?? 0) > 100) {
      const key = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0].join(",");
      frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
    }
  const palette = [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(1, Math.min(5, maxColors)))
    .map(
      ([key]) =>
        "#" +
        key
          .split(",")
          .map((v) => Math.min(255, Number(v)).toString(16).padStart(2, "0"))
          .join(""),
    );
  const rgb = palette.map((c) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ]);
  const cells: number[] = [];
  const counts = palette.map(() => 0);
  for (let i = 0; i < width * height; i++) {
    const offset = i * 4;
    if ((data[offset + 3] ?? 0) <= 100 || !palette.length) {
      cells.push(-1);
      continue;
    }
    let best = 0;
    let distance = Infinity;
    rgb.forEach((color, index) => {
      const d = color.reduce(
        (sum, v, channel) => sum + (v - (data[offset + channel] ?? 0)) ** 2,
        0,
      );
      if (d < distance) {
        best = index;
        distance = d;
      }
    });
    cells.push(best);
    counts[best] = (counts[best] ?? 0) + 1;
  }
  return { width, height, palette, cells, counts };
}
export function rowRuns(chart: Chart, rowFromBottom: number): { symbol: string; count: number }[] {
  const y = chart.height - rowFromBottom;
  const runs: { symbol: string; count: number }[] = [];
  for (let x = chart.width - 1; x >= 0; x--) {
    const cell = chart.cells[y * chart.width + x] ?? -1;
    const symbol = cell < 0 ? "-" : String.fromCharCode(65 + cell);
    const last = runs.at(-1);
    if (last?.symbol === symbol) last.count++;
    else runs.push({ symbol, count: 1 });
  }
  return runs;
}
