import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/sweater-wall")({
  head: () => ({
    meta: [
      { title: "The Sweater Wall — Open Christmas 2026" },
      { name: "description", content: "The Wall of Wonderfully Ugly — a shared gallery of community Christmas sweater designs." },
      { property: "og:title", content: "The Sweater Wall — Open Christmas 2026" },
      { property: "og:description", content: "One sweater is a statement. A hundred is a movement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SweaterWall,
});

function SweaterWall() {
  return (
    <main className="sweater-wall-page">
      <div className="page-title">
        <h1>The Wall of<br /><em>Wonderfully Ugly.</em></h1>
        <p>One sweater is a statement. A hundred is a movement.</p>
      </div>
      <div className="wall-actions">
        <a href="/design" className="inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all active:scale-[.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground uppercase font-bold rounded-none hover:bg-primary/90 tracking-normal min-h-14 px-7 py-4 text-sm">
          ADD YOUR SWEATER <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </a>
      </div>
      <p>Gallery coming soon!</p>
    </main>
  );
}