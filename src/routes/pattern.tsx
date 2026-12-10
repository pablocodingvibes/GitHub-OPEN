import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, ArrowRight } from "lucide-react";
import { useDesign } from "@/components/design-provider";
import { Button } from "@/components/ui/button";
import { createChart, deliverFile, paintChart, patternPdf } from "@/lib/exports";
import { type Chart } from "@/lib/chart";
export const Route = createFileRoute("/pattern")({
  head: () => ({
    meta: [
      { title: "Make it IRL: your knitting chart — Open" },
      {
        name: "description",
        content:
          "Download a personalised duplicate-stitch embroidery booklet generated from your Christmas sweater artwork, with a chart, yarn legend and row-by-row instructions.",
      },
      { property: "og:title", content: "Make it IRL: your knitting chart — Open" },
      {
        property: "og:description",
        content: "From pixels to purls. A real craft pattern for your digital Christmas creation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pattern,
});
function Pattern() {
  const { design, setDesign } = useDesign();
  const [stitches, setStitches] = useState(60);
  const [chart, setChart] = useState<Chart>();
  const [pdf, setPdf] = useState<Blob>();
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    setPdf(undefined);
    setError("");
    setDownloaded(false);
    createChart(design, stitches)
      .then(async (result) => {
        if (!active) return;
        setChart(result);
        const blob = await patternPdf(design, result);
        if (active) setPdf(blob);
      })
      .catch(() => {
        if (active)
          setError(
            "We couldn’t build your knitting booklet just now. Try adjusting the chart width or refreshing the page.",
          );
      });
    return () => {
      active = false;
    };
  }, [design, stitches]);
  useEffect(() => {
    if (canvas.current && chart) paintChart(canvas.current, chart);
  }, [chart]);
  return (
    <main>
      <div className="page-title">
        <h1>Love it? Make it IRL.</h1>
        <p>Your creativity deserves a life beyond the screen.</p>
      </div>
      <div className="pattern-layout">
        <div className="chart-preview">
          <div className="chart-title">
            <span>{chart ? `${chart.width} × ${chart.height}` : "PREPARING…"}</span>
          </div>
          <canvas
            ref={canvas}
            aria-label="Your decorative artwork as a colour-coded knitting chart"
          />
        </div>
        <aside className="pattern-info">
          <h2>A little stitch of magic.</h2>
          <p>
            A plain sweater. A needle. A few colourful yarns. Your festive creation, one little
            stitch at a time.
          </p>
          <div className="field-group">
            <label className="field-label" htmlFor="pattern-name">
              Made especially for
            </label>
            <input
              id="pattern-name"
              className="control-input"
              value={design.name}
              maxLength={35}
              placeholder="Your name (optional)"
              onChange={(e) => setDesign((d) => ({ ...d, name: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="control-heading" htmlFor="stitch-count">
              Chart width <span>{stitches} stitches</span>
            </label>
            <input
              id="stitch-count"
              type="range"
              min={24}
              max={100}
              step={2}
              value={stitches}
              onChange={(e) => setStitches(Number(e.target.value))}
            />
            <p>{chart?.height ?? 70} rows · up to 5 yarn colours</p>
          </div>
          <span className="field-label">Your yarn palette</span>
          <div className="legend">
            {chart?.palette.map((color, i) => (
              <div className="legend-row" key={color}>
                <svg viewBox="0 0 22 22">
                  <rect width="22" height="22" rx="2" fill={color} />
                </svg>
                <b>{String.fromCharCode(65 + i)}</b>
                <span>{color.toUpperCase()}</span>
                <small>{chart.counts[i]} stitches</small>
              </div>
            ))}
          </div>
          {chart?.palette.length === 0 && (
            <p>Your sweater has no decorative stitches yet. Add a motif to create a chart.</p>
          )}
          <Button
            variant="festive"
            size="festive"
            className="download-button"
            disabled={!pdf || !chart?.palette.length}
            onClick={() => {
              if (pdf)
                void deliverFile(pdf, "my-open-duplicate-stitch-pattern.pdf")
                  .then(() => setDownloaded(true))
                  .catch(() =>
                    setError(
                      "Your PDF download didn’t start. Please click “Download my knitting pattern” again or check your browser’s download settings.",
                    ),
                  );
            }}
          >
            <Download />
            {pdf ? "DOWNLOAD MY KNITTING PATTERN" : "PREPARING YOUR BOOKLET…"}
          </Button>
          {downloaded && (
            <p role="status" className="status-message">
              Your duplicate-stitch booklet is downloaded—grab a tapestry needle and some yarn!
            </p>
          )}
          {error && (
            <p role="alert" className="status-message">
              {error}
            </p>
          )}
          <p className="pattern-disclaimer">
            A duplicate-stitch embroidery pattern for an existing sweater — not a sweater
            construction pattern. Includes a stitch chart, yarn legend, every row and a beginner’s
            guide. Fit depends on your sweater’s gauge.
          </p>
          <Button asChild variant="link" className="mt-4">
            <Link to="/greeting">
              {downloaded ? "THAT’S A WRAP!" : "A CHRISTMAS WISH FROM OPEN"} <ArrowRight />
            </Link>
          </Button>
        </aside>
      </div>
    </main>
  );
}
