import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  KnitwearPrototype,
  MintKnitwearPrototype,
  type MintTextureMode,
} from "@/components/knitwear-prototype";
import { yarns, pixels, motifNames, type Motif, type Yarn } from "@/lib/sweater";
import "./prototype-3d.css";

type PixelMotif = Exclude<Motif, "text">;
type PreviewMode = "mint" | "procedural";

export const Route = createFileRoute("/prototype-3d")({
  head: () => ({
    meta: [
      { title: "The Knit Wool Study — Open 3D prototype" },
      {
        name: "description",
        content: "A standalone browser preview of a CC0 knitted sweater model.",
      },
    ],
  }),
  component: KnitwearStudy,
});

function KnitwearStudy() {
  const [baseColor, setBaseColor] = useState<Yarn>("cream");
  const [motif, setMotif] = useState<PixelMotif>("snowflake");
  const [motifColor, setMotifColor] = useState<Yarn>("berry");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("mint");
  const [textureMode, setTextureMode] = useState<MintTextureMode>("current");
  const motifOptions = Object.keys(pixels) as PixelMotif[];

  return (
    <main className="knit-prototype">
      <div className="prototype-intro">
        <h1>The knit wool study.</h1>
        <p>A first look at a CC0 garment model in the browser.</p>
      </div>

      <div className="prototype-layout">
        <section className="prototype-render" aria-label="Three-dimensional sweater preview">
          {previewMode === "mint" ? (
            <MintKnitwearPrototype baseColor={baseColor} textureMode={textureMode} />
          ) : (
            <KnitwearPrototype baseColor={baseColor} motif={motif} motifColor={motifColor} />
          )}
          <div className="render-caption">
            <span>DRAG TO ROTATE</span>
          </div>
        </section>

        <aside className="prototype-controls" aria-label="Prototype controls">
          <div className="control-heading">
            <h2>Choose your preview.</h2>
          </div>
          <label className="motif-label" htmlFor="prototype-preview-mode">
            Preview mode
          </label>
          <select
            id="prototype-preview-mode"
            className="prototype-select"
            value={previewMode}
            onChange={(event) => setPreviewMode(event.target.value as PreviewMode)}
          >
            <option value="mint">Mint Knit Wool Sweater</option>
            <option value="procedural">Procedural fallback</option>
          </select>

          {previewMode === "mint" && (
            <>
              <div className="control-heading motif-heading">
                <h2>A softer detail.</h2>
              </div>
              <label className="motif-label" htmlFor="prototype-texture-mode">
                Knit texture
              </label>
              <select
                id="prototype-texture-mode"
                className="prototype-select"
                value={textureMode}
                onChange={(event) => setTextureMode(event.target.value as MintTextureMode)}
              >
                <option value="current">Current finish</option>
                <option value="subtle">Subtle knit detail</option>
              </select>
            </>
          )}

          <div className="control-heading motif-heading">
            <h2>Choose your wool.</h2>
          </div>
          <div className="prototype-swatches" aria-label="Sweater colour">
            {yarns.map((yarn) => (
              <button
                key={yarn.id}
                type="button"
                className={`prototype-swatch ${baseColor === yarn.id ? "is-selected" : ""}`}
                style={{ backgroundColor: yarn.hex }}
                aria-label={yarn.name}
                aria-pressed={baseColor === yarn.id}
                onClick={() => setBaseColor(yarn.id)}
              />
            ))}
          </div>
          <p className="selected-colour">{yarns.find((yarn) => yarn.id === baseColor)?.name}</p>

          {previewMode === "procedural" && (
            <>
              <div className="control-heading motif-heading">
                <h2>A small detail.</h2>
              </div>
              <label className="motif-label" htmlFor="prototype-motif">
                Knitted motif
              </label>
              <select
                id="prototype-motif"
                className="prototype-select"
                value={motif}
                onChange={(event) => setMotif(event.target.value as PixelMotif)}
              >
                {motifOptions.map((item) => (
                  <option key={item} value={item}>
                    {motifNames[item]}
                  </option>
                ))}
              </select>

              <span className="motif-label motif-colour-label">Motif yarn</span>
              <div className="prototype-swatches motif-swatches" aria-label="Motif yarn colour">
                {yarns.map((yarn) => (
                  <button
                    key={yarn.id}
                    type="button"
                    className={`prototype-swatch ${motifColor === yarn.id ? "is-selected" : ""}`}
                    style={{ backgroundColor: yarn.hex }}
                    aria-label={`${yarn.name} motif yarn`}
                    aria-pressed={motifColor === yarn.id}
                    onClick={() => setMotifColor(yarn.id)}
                  />
                ))}
              </div>
            </>
          )}

          <p className="prototype-note">
            {previewMode === "mint"
              ? textureMode === "current"
                ? "Current finish is the comparison baseline. Try subtle knit detail to gently strengthen the model’s existing normal map; colour and presentation stay unchanged."
                : "Subtle knit detail gently strengthens the existing normal map—no added bump map, colour shift, or geometry change. Switch back to Current finish to compare."
              : "The original procedural sweater remains available here as a 3D fallback. The pattern and download experience is separate."}
          </p>
        </aside>
      </div>
      <p className="prototype-footnote">A visual prototype · not a garment pattern</p>
    </main>
  );
}
