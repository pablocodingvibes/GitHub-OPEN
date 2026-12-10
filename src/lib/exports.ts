import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { sweaterSvg, hex, type Design } from "./sweater";
import { buildChart, chartDimensions, rowRuns, type Chart } from "./chart";
export async function renderSvg(
  source: string,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not create an image.");
    context.drawImage(image, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image export failed."))),
      "image/png",
    ),
  );
}
export async function sweaterPng(design: Design) {
  return canvasBlob(await renderSvg(sweaterSvg(design), 2400, 2240));
}
export async function createChart(design: Design, stitches: number): Promise<Chart> {
  const { width, height } = chartDimensions(stitches);
  const canvas = await renderSvg(
    sweaterSvg(design, { artworkOnly: true, texture: false }),
    width,
    height,
  );
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Chart generation is unavailable.");
  const data = context.getImageData(0, 0, width, height).data;
  const palette = [...new Set(design.decorations.map((d) => hex(d.color)))].map((c) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ]);
  for (let offset = 0; offset < data.length; offset += 4) {
    if ((data[offset + 3] ?? 0) <= 100) continue;
    let closest = palette[0];
    let distance = Infinity;
    for (const candidate of palette) {
      const score = candidate.reduce(
        (sum, v, channel) => sum + (v - (data[offset + channel] ?? 0)) ** 2,
        0,
      );
      if (score < distance) {
        distance = score;
        closest = candidate;
      }
    }
    if (closest)
      closest.forEach((channel, i) => {
        data[offset + i] = channel;
      });
  }
  return buildChart(data, width, height);
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}
export function paintChart(canvas: HTMLCanvasElement, chart: Chart) {
  const unit = 10;
  canvas.width = chart.width * unit;
  canvas.height = chart.height * unit;
  const context = canvas.getContext("2d");
  if (!context) return;
  const colors = getComputedStyle(document.documentElement);
  const background = colors.getPropertyValue("--card");
  const border = colors.getPropertyValue("--border");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  chart.cells.forEach((cell, index) => {
    const x = (index % chart.width) * unit;
    const y = Math.floor(index / chart.width) * unit;
    if (cell >= 0) {
      const fill = chart.palette[cell] ?? "#F5F0DC";
      context.fillStyle = fill;
      context.fillRect(x, y, unit, unit);
      context.fillStyle =
        parseInt(fill.slice(1, 3), 16) +
          parseInt(fill.slice(3, 5), 16) +
          parseInt(fill.slice(5, 7), 16) <
        360
          ? colors.getPropertyValue("--background")
          : colors.getPropertyValue("--foreground");
      context.font = "bold 6px sans-serif";
      context.textAlign = "center";
      context.fillText(String.fromCharCode(65 + cell), x + 5, y + 7);
    }
    context.strokeStyle = border;
    context.lineWidth = 0.4;
    context.strokeRect(x, y, unit, unit);
  });
}
export async function patternPdf(design: Design, chart: Chart): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const cream = rgb(1, 1, 1);
  const forest = rgb(0, 24 / 255, 66 / 255);
  const berry = rgb(0, 24 / 255, 66 / 255);
  const color = (value: string) =>
    rgb(
      parseInt(value.slice(1, 3), 16) / 255,
      parseInt(value.slice(3, 5), 16) / 255,
      parseInt(value.slice(5, 7), 16) / 255,
    );
  let page = pdf.addPage([595.28, 841.89]);
  let y = 760;
  function newPage(title: string, sub: string) {
    page = pdf.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: cream });
    page.drawText("OPEN / CHRISTMAS 2026", { x: 40, y: 801, size: 9, font: bold, color: forest });
    page.drawText(title, { x: 40, y: 756, size: 26, font: bold, color: berry });
    page.drawText(sub, { x: 40, y: 731, size: 10, font: regular, color: forest });
    y = 697;
  }
  function text(line: string, size = 11) {
    const safe = line.replace(/[^\x20-\x7e]/g, "");
    const words = safe.split(" ");
    let current = "";
    for (const word of words) {
      const next = current ? current + " " + word : word;
      if (regular.widthOfTextAtSize(next, size) > 505 && current) {
        if (y < 65)
          newPage("The details, continued.", "Your personalised duplicate-stitch booklet");
        page.drawText(current, { x: 40, y, size, font: regular, color: forest });
        y -= size * 1.55;
        current = word;
      } else current = next;
    }
    if (y < 65) newPage("The details, continued.", "Your personalised duplicate-stitch booklet");
    page.drawText(current, { x: 40, y, size, font: regular, color: forest });
    y -= size * 1.7;
  }
  page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: cream });
  page.drawText("A LITTLE CHRISTMAS GIFT FROM OPEN", {
    x: 40,
    y: 785,
    size: 11,
    font: bold,
    color: forest,
  });
  page.drawText("LOVE IT?", { x: 40, y: 713, size: 55, font: bold, color: berry });
  page.drawText("MAKE IT IRL.", { x: 40, y: 655, size: 55, font: bold, color: forest });
  const png = await sweaterPng(design);
  const image = await pdf.embedPng(await png.arrayBuffer());
  page.drawImage(image, { x: 83, y: 218, width: 430, height: 401 });
  page.drawText(
    design.name
      ? `Made for ${design.name.replace(/[^\x20-\x7e]/g, "").slice(0, 35)}`
      : "Your wonderfully personal Christmas creation.",
    { x: 40, y: 166, size: 17, font: bold, color: forest },
  );
  page.drawText("A duplicate-stitch embroidery pattern. Not a sweater construction pattern.", {
    x: 40,
    y: 126,
    size: 10,
    font: regular,
    color: forest,
  });
  page.drawText(
    `${chart.width} stitches wide x ${chart.height} rows / ${chart.palette.length} yarn colours`,
    { x: 40, y: 103, size: 10, font: regular, color: forest },
  );
  newPage(
    "Your stitch chart.",
    "One square = one knitted stitch. Read from the bottom, right to left.",
  );
  const unit = Math.min(470 / chart.width, 535 / chart.height);
  const left = 62;
  const top = 683;
  for (let row = 0; row < chart.height; row++)
    for (let col = 0; col < chart.width; col++) {
      const cell = chart.cells[row * chart.width + col] ?? -1;
      const fill = chart.palette[cell];
      const x = left + col * unit;
      const bottom = top - (row + 1) * unit;
      page.drawRectangle({
        x,
        y: bottom,
        width: unit,
        height: unit,
        color: fill ? color(fill) : rgb(1, 1, 1),
        borderWidth: 0.2,
        borderColor: rgb(0.78, 0.8, 0.77),
      });
      if (cell >= 0)
        page.drawText(String.fromCharCode(65 + cell), {
          x: x + unit * 0.25,
          y: bottom + unit * 0.22,
          size: unit * 0.52,
          font: bold,
          color:
            fill &&
            parseInt(fill.slice(1, 3), 16) +
              parseInt(fill.slice(3, 5), 16) +
              parseInt(fill.slice(5, 7), 16) <
              360
              ? cream
              : forest,
        });
    }
  for (let row = 1; row <= chart.height; row++)
    if (row === 1 || row % 5 === 0)
      page.drawText(String(row), {
        x: 42,
        y: top - (chart.height - row + 1) * unit + unit * 0.2,
        size: 6,
        font: regular,
        color: forest,
      });
  for (let col = 1; col <= chart.width; col++)
    if (col === 1 || col % 5 === 0)
      page.drawText(String(col), {
        x: left + (col - 1) * unit,
        y: top - chart.height * unit - 12,
        size: 6,
        font: regular,
        color: forest,
      });
  y = top - chart.height * unit - 35;
  text("Blank squares: leave the existing sweater stitch untouched.", 10);
  text(
    "This front-view chart includes the sleeves. Align it with your sweater front; stitch each motif in its corresponding area. Blank shoulder and neck areas are not fabric.",
    9,
  );
  newPage("Meet your yarns.", "Match the colours below with the closest yarn shades you can find.");
  chart.palette.forEach((value, i) => {
    page.drawRectangle({ x: 40, y: y - 8, width: 22, height: 22, color: color(value) });
    page.drawText(
      `${String.fromCharCode(65 + i)}   ${value.toUpperCase()}   /   ${chart.counts[i] ?? 0} stitches`,
      { x: 75, y, size: 12, font: bold, color: forest },
    );
    y -= 38;
  });
  y -= 15;
  text("YOUR MATERIALS", 14);
  text(
    "A plain stocking-stitch knitted sweater; smooth yarn in the shades above, similar in thickness to the sweater yarn; a blunt tapestry needle; scissors; a tape measure; and removable stitch markers.",
  );
  y -= 15;
  text("CHECK YOUR GAUGE", 14);
  text(
    `Measure stitches per 10 cm on your own sweater. Chart width in cm = ${chart.width} / (stitches per 10 cm) x 10. Chart height in cm = ${chart.height} / (rows per 10 cm) x 10. Adjust the chart size before downloading if it does not fit.`,
  );
  text(
    "The chart assumes knit stitches are wider than they are tall (a 1.25 row-to-stitch ratio). Your actual gauge may differ. Stitch counts are exact; yarn quantities depend on yarn, gauge and your tails.",
  );
  newPage("A little stitch of magic.", "A beginner-friendly guide to duplicate stitch embroidery");
  const tutorial = [
    [
      "1. Find your canvas.",
      "Choose a plain stocking-stitch sweater. Each stitch looks like a little V. Wash and dry it first, then lay it flat. Mark the centre of the front and the bottom of your planned artwork.",
    ],
    [
      "2. Plan the placement.",
      "Read the chart from the bottom up. Each square is one existing V stitch. Column numbers run left to right; the written rows run right to left. Blank squares are skipped, not embroidered. The full chart includes sleeves: place these motifs on their matching sleeve rather than across the air between sleeve and body.",
    ],
    [
      "3. Thread your needle.",
      "Use a blunt tapestry needle and a manageable length of yarn, about 40-50 cm. Leave a 10 cm tail inside the sweater. Do not knot or pull the fabric tight.",
    ],
    [
      "4. Trace the V.",
      "Bring the needle from the inside to the bottom point of the V you are covering. Slide it under both legs of the stitch immediately above. Bring the yarn back down through the same bottom point. Your new yarn now covers the original V.",
    ],
    [
      "5. One square at a time.",
      "Follow the symbols for each row. Change yarn colour when the symbol changes. Leave long blank areas untouched; start a fresh yarn length for a separate motif instead of carrying yarn across a long gap. Keep stitches relaxed.",
    ],
    [
      "6. Finish with care.",
      "Weave each tail under nearby stitches on the inside. Check that the fabric still stretches. Gently steam or block according to your sweater care label, without flattening the embroidery. Wear your creation proudly.",
    ],
  ];
  tutorial.forEach(([title, body]) => {
    text(title ?? "", 14);
    text(body ?? "", 10);
    y -= 15;
  });
  newPage(
    "Every row, just for you.",
    "Start at row 1 (the bottom). Work each row from right to left.",
  );
  text(
    "A-E = yarn symbols. - = skip an existing stitch. A run such as 4A means cover 4 stitches with yarn A. Each row adds up to the full chart width.",
    10,
  );
  y -= 12;
  for (let row = 1; row <= chart.height; row++) {
    const runs = rowRuns(chart, row);
    text(`Row ${row}: ${runs.map((run) => `${run.count}${run.symbol}`).join(" / ")}`, 9);
  }
  newPage("That's a wrap.", "A wonderfully creative Christmas, with love from the Open team.");
  text(
    "Whether this is a masterpiece or an absolute Christmas disaster, we hope it brings a little joy.",
    14,
  );
  y -= 25;
  text("weareopen.eu", 14);
  for (const [index, p] of pdf.getPages().entries())
    p.drawText(`${index + 1} / ${pdf.getPageCount()}`, {
      x: 513,
      y: 30,
      size: 8,
      font: regular,
      color: forest,
    });
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}
