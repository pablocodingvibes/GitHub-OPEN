export const yarns = [
  { id: "berry", name: "Christmas red", hex: "#A92D36" },
  { id: "forest", name: "Forest green", hex: "#244C3C" },
  { id: "cream", name: "Warm white", hex: "#F5F0DC" },
  { id: "pink", name: "Candy pink", hex: "#ECAAB9" },
  { id: "gold", name: "Golden yellow", hex: "#E3B64B" },
  { id: "blue", name: "Winter blue", hex: "#88B9C7" },
] as const;
export type Yarn = (typeof yarns)[number]["id"];
export const pixels = {
  snowflake: [
    "00010001000",
    "01001010010",
    "00101110100",
    "10011111001",
    "01111111110",
    "00011111000",
    "01111111110",
    "10011111001",
    "00101110100",
    "01001010010",
    "00010001000",
  ],
  tree: [
    "00000100000",
    "00001110000",
    "00011111000",
    "00001110000",
    "00111111100",
    "00011111000",
    "01111111110",
    "00111111100",
    "11111111111",
    "00001110000",
    "00001110000",
  ],
  deer: [
    "01000000010",
    "11000000011",
    "01100000110",
    "00110001100",
    "00011111000",
    "00010101000",
    "00011111000",
    "00001110000",
    "00111111100",
    "01111111110",
    "01101110110",
    "01001010010",
    "01001010010",
  ],
  star: [
    "00000100000",
    "00000100000",
    "00001110000",
    "11111111111",
    "01111111110",
    "00111111100",
    "00111111100",
    "01110001110",
    "01100000110",
  ],
  candy: [
    "00111100",
    "01100110",
    "11000011",
    "11000011",
    "00000011",
    "00000011",
    "00000011",
    "00000011",
    "00000011",
    "00000011",
    "00000011",
  ],
  bauble: [
    "00011000",
    "00011000",
    "00111100",
    "01111110",
    "11111111",
    "11111111",
    "11111111",
    "01111110",
    "00111100",
  ],
  gingerbread: [
    "000111000",
    "001111100",
    "001111100",
    "000111000",
    "111111111",
    "111111111",
    "001111100",
    "001111100",
    "011101110",
    "111000111",
    "110000011",
  ],
  lights: [
    "1111111111111",
    "0100001000010",
    "0100001000010",
    "1110011100111",
    "1110011100111",
    "0100001000010",
  ],
  diamond: ["0001000", "0011100", "0111110", "1111111", "0111110", "0011100", "0001000"],
} as const;
export type Motif = keyof typeof pixels | "text";
export const motifNames: Record<Motif, string> = {
  snowflake: "Snowflake",
  tree: "Christmas tree",
  deer: "Reindeer",
  star: "Star",
  candy: "Candy cane",
  bauble: "Bauble",
  gingerbread: "Gingerbread",
  lights: "Fairy lights",
  diamond: "Fair Isle",
  text: "Your words",
};
export type Decoration = {
  id: string;
  kind: Motif;
  x: number;
  y: number;
  size: number;
  rotation: number;
  color: Yarn;
  text?: string;
};
export type Design = { sweaterColor: Yarn; decorations: Decoration[]; name: string };
const sweaterOutline = [
  [238, 55],
  [195, 65],
  [110, 108],
  [42, 334],
  [122, 365],
  [184, 218],
  [184, 485],
  [416, 485],
  [416, 218],
  [478, 365],
  [558, 334],
  [490, 108],
  [405, 65],
  [362, 55],
  ...Array.from({ length: 8 }, (_, index) => {
    const t = (index + 1) / 9;
    const inverse = 1 - t;
    return [
      362 * inverse * inverse + 2 * 300 * inverse * t + 238 * t * t,
      55 * inverse * inverse + 2 * 97 * inverse * t + 55 * t * t,
    ];
  }),
] as const;

function isInsideSweaterOutline(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = sweaterOutline.length - 1; i < sweaterOutline.length; j = i++) {
    const current = sweaterOutline[i];
    const previous = sweaterOutline[j];
    if (!current || !previous) continue;
    if (
      current[1] > y !== previous[1] > y &&
      x < ((previous[0] - current[0]) * (y - current[1])) / (previous[1] - current[1]) + current[0]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function decorationBounds(decoration: Decoration) {
  if (decoration.kind === "text") {
    return {
      width: Math.min(
        560,
        Math.max(decoration.size, (decoration.text?.length ?? 8) * decoration.size * 0.56),
      ),
      height: decoration.size * 1.35,
    };
  }
  const matrix = pixels[decoration.kind];
  const columns = matrix[0]?.length ?? 1;
  const rows = matrix.length;
  const longestSide = Math.max(columns, rows);
  return {
    width: (decoration.size * columns) / longestSide,
    height: (decoration.size * rows) / longestSide,
  };
}

export function isDecorationWithinSweaterOutline(decoration: Decoration) {
  const { width, height } = decorationBounds(decoration);
  const angle = (decoration.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (const xRatio of [-0.5, 0, 0.5]) {
    for (const yRatio of [-0.5, 0, 0.5]) {
      const x = decoration.x + xRatio * width * cos - yRatio * height * sin;
      const y = decoration.y + xRatio * width * sin + yRatio * height * cos;
      if (!isInsideSweaterOutline(x, y)) return false;
    }
  }
  return true;
}

export function constrainDecorationToSweaterOutline(decoration: Decoration) {
  if (isDecorationWithinSweaterOutline(decoration)) return decoration;

  function findNearestValid(candidate: Decoration) {
    for (let radius = 2; radius <= 600; radius += 2) {
      for (let offset = -radius; offset <= radius; offset += 2) {
        const positions = [
          [candidate.x + offset, candidate.y - radius],
          [candidate.x + offset, candidate.y + radius],
          [candidate.x - radius, candidate.y + offset],
          [candidate.x + radius, candidate.y + offset],
        ];
        for (const [x, y] of positions) {
          if (x === undefined || y === undefined || x < 0 || x > 600 || y < 0 || y > 560) {
            continue;
          }
          const positioned = { ...candidate, x, y };
          if (isDecorationWithinSweaterOutline(positioned)) return positioned;
        }
      }
    }
    return undefined;
  }

  let size = decoration.size;
  while (size >= 1) {
    const candidate = findNearestValid({ ...decoration, size });
    if (candidate) return candidate;
    size *= 0.8;
  }
  return { ...decoration, x: 300, y: 280, size: 1 };
}
export function hex(color: Yarn): string {
  return yarns.find((y) => y.id === color)?.hex ?? yarns[0].hex;
}
function legacyStarterMotifs(): Decoration[] {
  const decorations: Decoration[] = [];
  for (const y of [155, 385])
    for (const x of [212, 256, 300, 344, 388])
      decorations.push({
        id: `snow-${x}-${y}`,
        kind: "snowflake",
        x,
        y,
        size: 31,
        rotation: 0,
        color: "cream",
      });
  for (const x of [235, 300, 365])
    decorations.push({
      id: `tree-${x}`,
      kind: "tree",
      x,
      y: 268,
      size: 63,
      rotation: 0,
      color: "cream",
    });
  for (const x of [105, 495])
    for (const y of [205, 270])
      decorations.push({
        id: `sleeve-${x}-${y}`,
        kind: "snowflake",
        x,
        y,
        size: 37,
        rotation: 0,
        color: "cream",
      });
  for (const y of [190, 346, 420])
    for (let x = 201; x <= 400; x += 22)
      decorations.push({
        id: `fair-${x}-${y}`,
        kind: "diamond",
        x,
        y,
        size: 12,
        rotation: 0,
        color: "cream",
      });
  return decorations;
}
export function initialDesign(): Design {
  return { sweaterColor: "berry", decorations: [], name: "" };
}
export function welcomeExampleDesign(): Design {
  const colors: Yarn[] = ["cream", "gold", "pink", "blue", "forest"];
  let treeIndex = 0;
  const motifs = legacyStarterMotifs().map((decoration, index) => {
    const kind =
      decoration.kind === "tree"
        ? ((["tree", "deer", "gingerbread"] as const)[treeIndex++ % 3] ?? "tree")
        : decoration.kind;
    return { ...decoration, kind, color: colors[(index * 3 + 1) % colors.length] ?? "cream" };
  });
  motifs.push({
    id: "welcome-words",
    kind: "text",
    x: 300,
    y: 319,
    size: 24,
    rotation: 0,
    color: "pink",
    text: "OH DEER",
  });
  return { sweaterColor: "berry", decorations: motifs, name: "" };
}
export function isLegacyStarterDesign(design: Design): boolean {
  const motifs = legacyStarterMotifs();
  return (
    design.decorations.length === motifs.length &&
    design.decorations.every((decoration, index) => {
      const previous = motifs[index];
      return (
        previous !== undefined &&
        decoration.id === previous.id &&
        decoration.kind === previous.kind &&
        decoration.x === previous.x &&
        decoration.y === previous.y &&
        decoration.size === previous.size &&
        decoration.rotation === previous.rotation &&
        decoration.color === previous.color &&
        decoration.text === previous.text
      );
    })
  );
}
export function surpriseDesign(): Design {
  const pick = <T>(list: readonly T[]): T => {
    const value = list[Math.floor(Math.random() * list.length)];
    if (value === undefined) throw new Error("Empty options");
    return value;
  };

  // Start from a base design but randomize everything for dramatic variety
  const base = welcomeExampleDesign();

  // 1. Randomize sweater color
  base.sweaterColor = pick(yarns).id;

  // 2. Randomize motif color (different from sweater color)
  const availableYarns = yarns.filter((y) => y.id !== base.sweaterColor);
  const motifColor = pick(availableYarns).id;

  // 3. Randomize motif kind (type of decoration)
  const motifKinds = ["deer", "gingerbread", "tree", "bauble", "star"] as const;
  const motifKind = pick(motifKinds);

  // 4. Keep 50% of existing decorations randomly, replace the rest
  const keptDecorations = base.decorations.filter(
    (_, index) => Math.random() > 0.5
  );

  // Build new decorations with random properties
  const newDecorations: Decoration[] = [];

  // Add kept decorations with new color and random placement/rotation
  keptDecorations.forEach((d) => {
    newDecorations.push({
      id: d.id,
      kind: d.kind,
      // Randomize position slightly across the sweater
      x: d.x + (Math.random() - 0.5) * 150,
      y: d.y + (Math.random() - 0.5) * 150,
      // Randomize size slightly
      size: Math.max(10, d.size + (Math.random() - 0.5) * 20),
      // Randomize rotation
      rotation: (d.rotation + Math.random() * 60) % 360,
      color: motifColor,
      text: d.kind === "text" ? (d.text ?? "OH DEER") : undefined,
    });
  });

  // Add new random decorations (1-4 additional)
  const newMotifKinds = ["deer", "gingerbread", "tree", "bauble", "star"] as const;
  const numNewDecorations = Math.floor(Math.random() * 4) + 1; // 1-4 new decorations

  for (let i = 0; i < numNewDecorations; i++) {
    const newKind = pick(newMotifKinds);
    const newColor = pick(yarns.filter((y) => y.id !== base.sweaterColor).id);
    const size = Math.floor(Math.random() * 40) + 20; // 20-60
    const x = Math.random() * 500; // spread across the sweater width
    const y = Math.random() * 400; // spread down the sweater
    const rotation = Math.random() * 360;

    newDecorations.push({
      id: `surprise-${Math.random().toString(36).slice(2)}`,
      kind: newKind,
      x,
      y,
      size,
      rotation,
      color: newColor,
      text: newKind === "text" ? pick(["OH DEER", "SLEIGH ALL DAY", "JOY", "PEACE"]) : undefined,
    });
  }

  // Combine kept + new decorations, ensuring unique IDs
  const allDecorations = [...keptDecorations, ...newDecorations];
  base.decorations = Array.from(new Set(allDecorations)).map((d) => ({
    id: d.id,
    kind: d.kind,
    x: d.x,
    y: d.y,
    size: d.size,
    rotation: d.rotation % 360,
    color: d.color,
    text: d.text,
  }));

  return base;
}
export const silhouette =
  "M238 55 L195 65 L110 108 L42 334 L122 365 L184 218 L184 485 L416 485 L416 218 L478 365 L558 334 L490 108 L405 65 L362 55 Q300 97 238 55Z";
export function escapeXml(value: string) {
  return value.replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );
}
export function motifSvg(d: Decoration): string {
  if (d.kind === "text")
    return `<text text-anchor="middle" dominant-baseline="middle" font-family="Arial,sans-serif" font-size="${d.size}" font-weight="900" fill="${hex(d.color)}">${escapeXml(d.text ?? "HO HO HO")}</text>`;
  const matrix = pixels[d.kind];
  const unit = d.size / Math.max(matrix.length, matrix[0].length);
  return matrix
    .map((row, y) =>
      [...row]
        .map((v, x) =>
          v === "1"
            ? `<rect x="${(x - row.length / 2) * unit}" y="${(y - matrix.length / 2) * unit}" width="${unit}" height="${unit}" fill="${hex(d.color)}"/>`
            : "",
        )
        .join(""),
    )
    .join("");
}
export function decorationSvg(d: Decoration) {
  return `<g data-decoration="${d.id}" transform="translate(${d.x} ${d.y}) rotate(${d.rotation})">${motifSvg(d)}</g>`;
}
export function sweaterSvg(
  design: Design,
  options: { selected?: string; artworkOnly?: boolean; texture?: boolean } = {},
): string {
  const base = options.artworkOnly
    ? ""
    : `<path d="${silhouette}" fill="${hex(design.sweaterColor)}"/><path d="M195 65 L110 108 L42 334 L122 365 L184 218 L202 100Z" fill="${hex(design.sweaterColor)}"/><path d="M405 65 L490 108 L558 334 L478 365 L416 218 L398 100Z" fill="${hex(design.sweaterColor)}"/><path d="M42 320 L129 350 L119 377 L30 346Z" fill="${hex(design.sweaterColor)}"/><path d="M471 350 L558 320 L570 346 L481 377Z" fill="${hex(design.sweaterColor)}"/><path d="M184 448 H416 V490 H184Z" fill="${hex(design.sweaterColor)}"/><path d="M235 45 Q300 82 365 45 L371 77 Q300 136 229 77Z" fill="${hex(design.sweaterColor)}"/><path d="M241 51 Q300 85 359 51 Q300 119 241 51" fill="${hex(design.sweaterColor)}"/>`;
  const selected = design.decorations.find((d) => d.id === options.selected);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="560" viewBox="0 0 600 560" role="img" aria-label="Your personalised Christmas sweater"><defs><clipPath id="sweater-clip"><path d="${silhouette}"/></clipPath><pattern id="knit-stitch" width="7" height="8" patternUnits="userSpaceOnUse"><path d="M1 1 L3.5 5 L6 1" fill="none" stroke="${hex("cream")}" stroke-opacity=".2" stroke-width=".65"/><path d="M1 2 L3.5 6 L6 2" fill="none" stroke="${hex("forest")}" stroke-opacity=".18" stroke-width=".6"/></pattern></defs><g clip-path="url(#sweater-clip)">${base}${design.decorations.map(decorationSvg).join("")}${options.texture === false || options.artworkOnly ? "" : `<path d="${silhouette}" fill="url(#knit-stitch)"/>`}</g>${selected ? `<g transform="translate(${selected.x} ${selected.y}) rotate(${selected.rotation})"><rect x="${-selected.size / 2 - 7}" y="${-selected.size / 2 - 7}" width="${selected.size + 14}" height="${selected.size + 14}" fill="none" stroke="${hex("blue")}" stroke-width="2" stroke-dasharray="5 3"/></g>` : ""}</svg>`;
}
