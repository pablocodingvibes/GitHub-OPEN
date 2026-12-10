import { describe, expect, it } from "vitest";
import { buildChart, chartDimensions, rowRuns } from "@/lib/chart";
import {
  constrainDecorationToSweaterOutline,
  initialDesign,
  isDecorationWithinSweaterOutline,
  sweaterSvg,
  welcomeExampleDesign,
} from "@/lib/sweater";
describe("Personalised duplicate-stitch mathematics", () => {
  it("reduces actual artwork to no more than five yarn colours", () => {
    const pixels = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255, 255, 0, 255, 255, 0, 255,
      255, 255,
    ]);
    const chart = buildChart(pixels, 6, 1);
    expect(chart.palette).toHaveLength(5);
    expect(chart.cells).toHaveLength(6);
    expect(chart.counts.reduce((a, b) => a + b, 0)).toBe(6);
  });
  it("represents one cell per stitch and leaves blank artwork unstitched", () => {
    const chart = buildChart(
      new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0, 255, 0, 0, 255, 0, 0, 0, 0]),
      2,
      2,
    );
    expect(chart.cells).toEqual([0, -1, 0, -1]);
    expect(chart.counts).toEqual([2]);
  });
  it("preserves supplied yarn RGB colours without inventing antialiasing shades", () => {
    const chart = buildChart(new Uint8ClampedArray([245, 240, 220, 255, 245, 240, 220, 255]), 2, 1);
    expect(chart.palette).toEqual(["#f5f0dc"]);
    expect(chart.counts).toEqual([2]);
  });
  it("generates mathematically consistent row-by-row instructions bottom up, right to left", () => {
    const chart = {
      width: 4,
      height: 2,
      cells: [0, 0, 1, -1, 1, 1, 1, 0],
      palette: ["#ff0000", "#00ff00"],
      counts: [3, 4],
    };
    expect(rowRuns(chart, 1)).toEqual([
      { symbol: "A", count: 1 },
      { symbol: "B", count: 3 },
    ]);
    expect(rowRuns(chart, 2)).toEqual([
      { symbol: "-", count: 1 },
      { symbol: "B", count: 1 },
      { symbol: "A", count: 2 },
    ]);
    for (let row = 1; row <= chart.height; row++)
      expect(rowRuns(chart, row).reduce((sum, r) => sum + r.count, 0)).toBe(4);
  });
  it("resizes the chart to a suitable stitch count with consistent row dimensions", () => {
    expect(chartDimensions(60)).toEqual({ width: 60, height: 70 });
    expect(chartDimensions(10).width).toBe(24);
    expect(chartDimensions(150).width).toBe(100);
  });
  it("starts with a blank sweater and keeps the welcome example separate", () => {
    const design = initialDesign();
    const example = welcomeExampleDesign();
    expect(design.decorations).toHaveLength(0);
    expect(example.decorations.length).toBeGreaterThan(0);
    design.decorations.push({
      id: "test-star",
      kind: "star",
      x: 300,
      y: 300,
      size: 40,
      rotation: 0,
      color: "cream",
    });
    expect(example.decorations.some((decoration) => decoration.id === "test-star")).toBe(false);
  });
  it("uses one selected colour for every sweater part while preserving motif colours", () => {
    const design = initialDesign();
    design.sweaterColor = "blue";
    const svg = sweaterSvg(design, { texture: false });
    expect(svg.match(/fill="#88B9C7"/g)).toHaveLength(8);
    const exampleSvg = sweaterSvg(welcomeExampleDesign(), { texture: false });
    expect(exampleSvg).toContain('fill="#F5F0DC"');
    expect(exampleSvg).toContain('fill="#244C3C"');
  });
  it("keeps moved and transformed motifs in the shared design artwork", () => {
    const design = initialDesign();
    design.decorations.push({
      id: "moved-star",
      kind: "star",
      x: 342,
      y: 251,
      size: 72,
      rotation: 45,
      color: "cream",
    });
    const svg = sweaterSvg(design, { artworkOnly: true, texture: false });
    expect(svg).toContain('data-decoration="moved-star"');
    expect(svg).toContain('transform="translate(342 251) rotate(45)"');
  });
  it("keeps full motifs on the sweater outline and clamps saved edge positions", () => {
    const edgeSnowflake = {
      id: "edge-snowflake",
      kind: "snowflake" as const,
      x: 557,
      y: 322,
      size: 52,
      rotation: 0,
      color: "cream" as const,
    };
    expect(isDecorationWithinSweaterOutline(edgeSnowflake)).toBe(false);
    const clamped = constrainDecorationToSweaterOutline(edgeSnowflake);
    expect(isDecorationWithinSweaterOutline(clamped)).toBe(true);
    expect(clamped.x).toBeGreaterThan(450);
    expect(clamped.x).toBeLessThan(edgeSnowflake.x);
    expect(welcomeExampleDesign().decorations.every(isDecorationWithinSweaterOutline)).toBe(true);
  });
});
