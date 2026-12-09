import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
const steps = ["Welcome", "Make it yours", "The big reveal", "Make it IRL"];
export function Header() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const step = path === "/" ? 0 : path === "/design" ? 1 : path === "/masterpiece" ? 2 : 3;
  return (
    <header className="site-header">
      <a href="https://weareopen.eu/" aria-label="Open website home" className="brand">
        <img src="/assets/brand/open-logo.png" alt="Open" />
      </a>
      <a href="https://weareopen.eu/contact" className="agency-link">
        Contact Us <ArrowUpRight size={15} />
      </a>
      {path !== "/" && path !== "/greeting" && path !== "/prototype-3d" && (
        <nav aria-label="Your progress" className="step-nav">
          {steps.map((label, i) => (
            <span key={label} className={i === step ? "current" : i < step ? "complete" : ""}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <span>{label}</span>
            </span>
          ))}
        </nav>
      )}
    </header>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <span>Open Communication</span>
      <a href="https://weareopen.eu/contact">
        Contact Open <ArrowUpRight size={13} />
      </a>
    </footer>
  );
}
export function ActionLink({
  to,
  children,
  secondary = false,
}: {
  to: "/" | "/design" | "/masterpiece" | "/pattern" | "/greeting";
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <Button asChild variant={secondary ? "forest" : "festive"} size="festive">
      <Link to={to}>{children}</Link>
    </Button>
  );
}
