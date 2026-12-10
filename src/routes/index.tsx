import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { MintKnitwearPrototype } from "@/components/knitwear-prototype";
import { ActionLink } from "@/components/site-shell";
import { welcomeExampleDesign } from "@/lib/sweater";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digital meets analogue — Open Christmas 2026" },
      {
        name: "description",
        content:
          "An ugly Christmas sweater experiment from Open. Get offline, get creative and design something wonderfully human.",
      },
      { property: "og:title", content: "Digital meets analogue — Open Christmas 2026" },
      {
        property: "og:description",
        content:
          "Less prompting. More making. Design an exceptionally ugly Christmas sweater with Open.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
const exampleDesign = welcomeExampleDesign();
function Index() {
  return (
    <main className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <h1>
            Digital
            <br />
            meets <em>analogue.</em>
          </h1>
          <p className="hero-lede">
            AI can do a lot. This one’s yours. Make an exceptionally ugly Christmas sweater — no
            prompts, no perfect answers, just you and your imagination.
          </p>
          <div className="hero-actions">
            <ActionLink to="/design">
              GET OFFLINE. GET UGLY. <ArrowRight />
            </ActionLink>
            <span>Free to make. Impossible to get wrong.</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="sweater-stage">
            <MintKnitwearPrototype
              baseColor={exampleDesign.sweaterColor}
              design={exampleDesign}
              textureMode="subtle"
            />
          </div>
          <span className="visual-spark" aria-hidden="true">
            ✳
          </span>
        </div>
        <a className="scroll-cue" href="#why-analogue" aria-label="Scroll to the next section">
          <ArrowDown size={15} />
        </a>
      </section>

      <section className="manifesto-section" id="why-analogue">
        <div className="manifesto-copy">
          <h2>
            The more digital our lives become, the more we value what’s <em>real.</em>
          </h2>
          <p>
            AI is moving fast. And alongside it, people are finding their way back to board games,
            books, knitting, pens and paper — and getting together in a room to make something.
          </p>
          <p>
            At Open, we don’t think it’s a choice between the two. We love what technology can
            enable, and the human creativity, curiosity and connection it should amplify.
          </p>
          <p className="manifesto-bold">The digital workplace needs an analogue counterbalance.</p>
        </div>
        <div className="trend-note">
          <div className="trend-stat">
            <strong>+136%</strong>
            <span>
              searches for “analogue hobbies”<small>in six months</small>
            </span>
          </div>
          <div className="trend-stat">
            <strong>+1,200%</strong>
            <span>
              searches for yarn kits<small>as people make time to make</small>
            </span>
          </div>
          <div className="trend-sources">
            <a
              href="https://education.ucr.edu/news/2026/01/22/tired-ai-people-are-committing-analog-lifestyle-2026"
              target="_blank"
              rel="noreferrer"
            >
              Source: UC Riverside <ArrowUpRight size={13} />
            </a>
            <a
              href="https://qz.com/analog-experiences-screens-smartphone-fatigue"
              target="_blank"
              rel="noreferrer"
            >
              Quartz <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </section>

      <section className="making-section">
        <div className="making-copy">
          <h2>
            Sometimes friction
            <br />
            is a <em>feature.</em>
          </h2>
          <p>
            We set out to wear ugly Christmas sweaters to dinner. Most of us didn’t own one, so we
            decided to make our own. Now it’s your turn.
          </p>
          <p>
            Design one on screen, then take the idea off-screen. Print the chart, pick up a pen,
            play a board game, cook something complicated. Give your brain a little room to
            recharge.
          </p>
          <ActionLink to="/design" secondary>
            MAKE YOUR SWEATER <ArrowRight />
          </ActionLink>
        </div>
        <div className="making-card">
          <p>
            Put everyone’s designs on the office noticeboard. Turn the winning one into a knitting
            pattern.
          </p>
          <div className="card-rule" />
          <span className="card-signoff">
            THE FUTURE IS DIGITAL.
            <br />
            <strong>HUMANS AREN’T.</strong>
          </span>
          <span className="card-doodle" aria-hidden="true">
            ✳
          </span>
        </div>
      </section>
      <section className="closing-band">
        <p>
          Here’s to a little less scrolling
          <br />
          and a lot more <em>making.</em>
        </p>
        <span className="closing-note">Wishing you a wonderfully human Christmas.</span>
      </section>
    </main>
  );
}
