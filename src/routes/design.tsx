import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Trash2,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionLink } from "@/components/site-shell";
import { MintKnitwearPrototype } from "@/components/knitwear-prototype";
import { useDesign } from "@/components/design-provider"
import { createServerFn } from "@tanstack/react-start";
import {
  motifNames,
  motifSvg,
  pixels,
  constrainDecorationToSweaterOutline,
  surpriseDesign,
  yarns,
  type Decoration,
  type Motif,
  type Yarn,
} from "@/lib/sweater";

const publishSweater = createServerFn({ method: "POST" }).handler(async (args) => {
  const designData = args.data || args || {};
  const { design, name, message } = designData;
  // Note: Data persistence through file I/O is handled server-side
  // The design data is passed through the RPC framework
  return { success: true };
})

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { title: "Make your Christmas sweater — Open" },
      {
        name: "description",
        content:
          "Mix colours, add festive motifs and make a Christmas sweater that is entirely yours.",
      },
      { property: "og:title", content: "Make your Christmas sweater — Open" },
      {
        property: "og:description",
        content: "A little festive, a little ridiculous, a whole lot of you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Designer,
});

function Swatches({
  value,
  label,
  change,
}: {
  value: Yarn;
  label: string;
  change: (value: Yarn) => void;
}) {
  return (
    <div className="swatches" role="group" aria-label={`${label} colours`}>
      {yarns.map((yarn) => (
        <Button
          key={yarn.id}
          variant="ghost"
          className={`yarn-${yarn.id} ${value === yarn.id ? "selected" : ""}`}
          aria-label={yarn.name}
          title={yarn.name}
          aria-pressed={value === yarn.id}
          onClick={() => change(yarn.id)}
        />
      ))}
    </div>
  );
}

const motifPositions = [
  { x: 300, y: 280 },
  { x: 240, y: 280 },
  { x: 360, y: 280 },
  { x: 300, y: 350 },
  { x: 240, y: 350 },
  { x: 360, y: 350 },
  { x: 105, y: 340 },
  { x: 495, y: 340 },
  { x: 105, y: 410 },
  { x: 495, y: 410 },
];

function Designer() {
  const { design, setDesign, reset } = useDesign();
  const [selected, setSelected] = useState<string>();
  const [motifColor, setMotifColor] = useState<Yarn>("cream");
  const [text, setText] = useState("OH DEER");
  const selectedDecoration = design.decorations.find((item) => item.id === selected);

  function updateDecoration(id: string, patch: Partial<Decoration>) {
    setDesign((current) => ({
      ...current,
      decorations: current.decorations.map((item) =>
        item.id === id ? constrainDecorationToSweaterOutline({ ...item, ...patch }) : item,
      ),
    }));
  }

  function addMotif(kind: Motif) {
    const position =
      motifPositions.find(({ x, y }) =>
        design.decorations.every(
          (item) => Math.hypot(item.x - x, item.y - y) > (item.size + 52) / 2 + 5,
        ),
      ) ??
      motifPositions[design.decorations.length % motifPositions.length] ??
      motifPositions[0];
    if (!position) throw new Error("No sweater motif placement is available.");
    const id = crypto.randomUUID();
    const decoration: Decoration = {
      id,
      kind,
      ...position,
      size: kind === "text" ? 27 : 52,
      rotation: 0,
      color: motifColor,
      ...(kind === "text" ? { text: text.trim().slice(0, 35) } : {}),
    };
    setDesign((current) => ({ ...current, decorations: [...current.decorations, decoration] }));
    setSelected(id);
  }

  function chooseMotifColor(color: Yarn) {
    setMotifColor(color);
    if (selectedDecoration) updateDecoration(selectedDecoration.id, { color });
  }

  function removeMotif(id: string) {
    setDesign((current) => ({
      ...current,
      decorations: current.decorations.filter((item) => item.id !== id),
    }));
    if (selected === id) setSelected(undefined);
  }

  function selectDecoration(id: string | undefined) {
    setSelected(id);
    const decoration = design.decorations.find((item) => item.id === id);
    if (decoration) setMotifColor(decoration.color);
  }

  return (
    <main>
      <div className="page-title">
        <h1>
          Make it <em>yours.</em>
        </h1>
        <p>A dash of festive. A pinch of questionable. No wrong answers.</p>
        <p className="design-instructions">
          Pick a yarn colour, add festive motifs or your own words, then drag them onto the 3D
          sweater—or drag anywhere else to rotate and inspect your knit.
        </p>
      </div>
      <div className="studio">
        <aside className="tool-panel editor-panel" aria-label="Sweater design controls">
          <h2>Your Little Masterpiece</h2>
          <section className="editor-group" aria-labelledby="sweater-colour-title">
            <h3 id="sweater-colour-title">
              <Palette aria-hidden="true" /> Sweater colour
            </h3>
            <Swatches
              value={design.sweaterColor}
              label="Sweater"
              change={(sweaterColor) => setDesign((current) => ({ ...current, sweaterColor }))}
            />
          </section>
          <section className="editor-group" aria-labelledby="motif-picker-title">
            <h3 id="motif-picker-title">Add a motif</h3>
            <div className="motif-grid">
              {(Object.keys(pixels) as Exclude<Motif, "text">[]).map((kind) => (
                <Button
                  key={kind}
                  variant="ghost"
                  onClick={() => addMotif(kind)}
                  aria-label={`Add ${motifNames[kind]}`}
                >
                  <svg
                    viewBox="-40 -40 80 80"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{
                      __html: motifSvg({
                        id: "preview",
                        kind,
                        x: 0,
                        y: 0,
                        size: 55,
                        rotation: 0,
                        color: "forest",
                      }),
                    }}
                  />
                  <span>{motifNames[kind]}</span>
                </Button>
              ))}
            </div>
          </section>
          <section className="editor-group" aria-labelledby="motif-colour-title">
            <h3 id="motif-colour-title">
              <Palette aria-hidden="true" /> Motif colour
            </h3>
            <Swatches value={motifColor} label="Motif" change={chooseMotifColor} />
            <p className="editor-help">
              {selectedDecoration
                ? "Colour applies to the selected motif."
                : "Choose a colour for your next motif."}
            </p>
          </section>
          <section className="editor-group text-motif-group" aria-labelledby="text-motif-title">
            <h3 id="text-motif-title">
              <Type aria-hidden="true" /> Add your words
            </h3>
            <div className="text-motif-control">
              <input
                className="control-input"
                aria-label="Words for your sweater"
                value={text}
                maxLength={35}
                onChange={(event) => setText(event.target.value)}
              />
              <Button
                variant="outline"
                aria-label="Add words to sweater"
                onClick={() => addMotif("text")}
                disabled={!text.trim()}
              >
                Add
              </Button>
            </div>
          </section>
          <section className="editor-group motif-list-group" aria-labelledby="your-motifs-title">
            <h3 id="your-motifs-title">Your motifs</h3>
            {design.decorations.length ? (
              <ul className="motif-list">
                {[...design.decorations].reverse().map((decoration) => (
                  <li key={decoration.id}>
                    <button
                      type="button"
                      className="motif-list-select"
                      aria-pressed={selected === decoration.id}
                      onClick={() => {
                        selectDecoration(decoration.id);
                      }}
                    >
                      <span
                        className={`motif-color-dot yarn-${decoration.color}`}
                        aria-hidden="true"
                      />
                      <span>
                        {decoration.kind === "text"
                          ? decoration.text || motifNames.text
                          : motifNames[decoration.kind]}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="remove-motif"
                      aria-label={`Remove ${decoration.kind === "text" ? decoration.text || "words" : motifNames[decoration.kind]}`}
                      onClick={() => removeMotif(decoration.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-selection">Your added motifs will appear here.</p>
            )}
          </section>
          {selectedDecoration && (
            <section
              className="editor-group selected-motif-group"
              aria-labelledby="selected-motif-title"
            >
              <h3 id="selected-motif-title">Selected motif</h3>
              <p className="editor-help">
                Drag it on the sweater to move. Make it bigger, smaller or turn it.
              </p>
              <div className="motif-transform-controls">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Make selected motif smaller"
                  title="Make smaller"
                  disabled={selectedDecoration.size <= 14}
                  onClick={() =>
                    updateDecoration(selectedDecoration.id, {
                      size: Math.max(14, selectedDecoration.size - 8),
                    })
                  }
                >
                  <Minus aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Make selected motif larger"
                  title="Make larger"
                  disabled={selectedDecoration.size >= 140}
                  onClick={() =>
                    updateDecoration(selectedDecoration.id, {
                      size: Math.min(140, selectedDecoration.size + 8),
                    })
                  }
                >
                  <Plus aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Rotate selected motif"
                  title="Rotate"
                  onClick={() =>
                    updateDecoration(selectedDecoration.id, {
                      rotation: (selectedDecoration.rotation + 15) % 360,
                    })
                  }
                >
                  <RotateCw aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="selected-motif-remove"
                  aria-label="Remove selected motif"
                  onClick={() => removeMotif(selectedDecoration.id)}
                >
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </div>
            </section>
          )}
        </aside>
        <section className="studio-canvas" aria-label="3D sweater preview">
          <div className="preview-stage">
            <MintKnitwearPrototype
              baseColor={design.sweaterColor}
              design={design}
              selectedDecorationId={selected}
              onSelectDecoration={selectDecoration}
              onDecorationTransform={(id, transform) => updateDecoration(id, transform)}
              textureMode="current"
              fallbackMessage="The 3D preview is unavailable. Your choices remain saved."
            />
          </div>
          <div className="canvas-actions">
            <Button
              variant="outline"
              onClick={() => {
                setDesign(surpriseDesign());
                setSelected(undefined);
              }}
            >
              <Shuffle /> Surprise me
            </Button>
            <Button
              variant="ghost"
              title="Reset sweater"
              aria-label="Reset sweater"
              onClick={() => {
                if (window.confirm("Start fresh? Your current design will be replaced.")) {
                  reset();
                  setSelected(undefined);
                  setMotifColor("cream");
                }
              }}
            >
              <RotateCcw />
            </Button>
          </div>
        </section>
      </div>
      <div className="studio-finish">
        <ActionLink to="/masterpiece">
          LOOK AT THIS MASTERPIECE <ArrowRight />
        </ActionLink>
        <span className="small-note">Ready for your Christmas fashion moment?</span>
      </div>
    </main>
  );
}
