import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionLink } from "@/components/site-shell";
export const Route = createFileRoute("/greeting")({
  head: () => ({
    meta: [
      { title: "A wonderfully creative Christmas — Open" },
      {
        name: "description",
        content:
          "Wishing you a wonderfully creative Christmas and a happy New Year. With love, the Open team.",
      },
      { property: "og:title", content: "A wonderfully creative Christmas — Open" },
      {
        property: "og:description",
        content:
          "A little joy, a little creativity, and a Christmas sweater like no other. With love from Open.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Greeting,
});
function Greeting() {
  return (
    <main className="greeting">
      <div className="big-star">✳</div>
      <h1>THAT’S A WRAP!</h1>
      <p>
        Whether you’ve created a masterpiece or an absolute Christmas disaster,
        <br />
        we hope it brings a little joy.
      </p>
      <p>
        Wishing you a wonderfully creative Christmas
        <br />
        and a happy New Year.
      </p>
      <p className="signature">With love, the Open team.</p>
      <img src="/assets/brand/open-logo.png" className="greeting-logo" alt="Open" />
      <div className="download-actions">
        <Button asChild variant="forest" size="festive">
          <a href="https://www.weareopen.eu" target="_blank" rel="noreferrer">
            WE ARE OPEN <ArrowUpRight />
          </a>
        </Button>
        <ActionLink to="/design">
          ONE MORE SWEATER? <ArrowRight />
        </ActionLink>
      </div>
    </main>
  );
}
