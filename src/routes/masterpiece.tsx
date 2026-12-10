import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ArrowRight, Pencil } from "lucide-react";
import { useDesign } from "@/components/design-provider";
import { MintKnitwearPrototype } from "@/components/knitwear-prototype";
import { ActionLink } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { deliverFile, sweaterPng } from "@/lib/exports";
export const Route = createFileRoute("/masterpiece")({
  head: () => ({
    meta: [
      { title: "Your Christmas masterpiece — Open" },
      {
        name: "description",
        content:
          "Your own Christmas fashion moment. Download your personalised sweater or turn your design into a duplicate-stitch pattern.",
      },
      { property: "og:title", content: "Your Christmas masterpiece — Open" },
      { property: "og:description", content: "Well, look at you. A true Christmas fashion icon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Masterpiece,
});
function Masterpiece() {
  const { design, reset } = useDesign();
  const [png, setPng] = useState<Blob>();
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  useEffect(() => {
    let active = true;
    setPng(undefined);
    setError("");
    setDownloaded(false);
    sweaterPng(design)
      .then((blob) => {
        if (active) setPng(blob);
      })
      .catch(() => {
        if (active)
          setError(
            "We couldn’t prepare your sweater image just now. Refresh the page or click “Keep tinkering” to try again.",
          );
      });
    return () => {
      active = false;
    };
  }, [design]);
  return (
    <main>
      <div className="page-title">
        <h1>
          A true Christmas
          <br />
          fashion icon.
        </h1>
        <p>Your masterpiece is ready. The catwalk probably isn’t.</p>
      </div>
      <section className="reveal">
        <div className="reveal-art">
          <span>✳</span>
          <MintKnitwearPrototype
            baseColor={design.sweaterColor}
            design={design}
            textureMode="current"
            fallbackMessage="The 3D preview is unavailable. Your saved design is still intact."
          />
          <span>✦</span>
        </div>
        <div className="download-actions">
          <Button
            variant="festive"
            size="festive"
            disabled={!png}
            onClick={() => {
              if (png)
                void deliverFile(png, "my-open-christmas-sweater.png")
                  .then(() => setDownloaded(true))
                  .catch(() =>
                    setError(
                      "Your download didn’t start. Please click “Download my sweater” again or check your browser’s download settings.",
                    ),
                  );
            }}
          >
            <Download />
            {png ? "DOWNLOAD MY SWEATER" : "PREPARING YOUR SWEATER…"}
          </Button>
          <ActionLink to="/design" secondary>
            <Pencil /> KEEP TINKERING
          </ActionLink>
        </div>
        {downloaded && (
          <p role="status" className="status-message">
            Your sweater PNG is downloaded! Share your masterpiece or turn it into a real stitch
            pattern below.
          </p>
        )}
        {error && (
          <p role="alert" className="status-message">
            {error}
          </p>
        )}
        <Button asChild variant="link" className="text-action" onClick={() => reset()}>
          <Link to="/design">Start again</Link>
        </Button>
      </section>
      <section className="reveal-irl">
        <h2>Love it? Make it IRL.</h2>
        <p>
          Take your creation off the screen and onto a real sweater.
          <br />
          Your very own duplicate-stitch pattern is waiting.
        </p>
        <ActionLink to="/pattern" secondary>
          MAKE IT IRL <ArrowRight />
        </ActionLink>
      </section>
    </main>
  );
}
