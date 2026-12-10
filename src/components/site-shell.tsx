import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionLink } from "@/components/site-shell";
import { useEffect, useState } from "react";
const steps = [
  { label: "Welcome", to: "/" },
  { label: "Make it yours", to: "/design" },
  { label: "Sweater Wall", to: "/sweater-wall" },
  { label: "Make it IRL", to: "/pattern" },
];

export function Header() {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [step, setStep] = useState(0);
  
  useEffect(() => {
    const findStep = () => {
      if (path === "/") setStep(0);
      else if (path === "/design") setStep(1);
      else if (path === "/sweater-wall") setStep(2);
      else if (path === "/pattern") setStep(3);
      else setStep(0);
    };
    findStep();
  }, [path]);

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
          {steps.map((stepData, i) => (
            <Link
              key={stepData.label}
              to={stepData.to}
              className={
                i === step
                  ? "step-current"
                  : i < step
                  ? "step-complete"
                  : ""
              }
              style={{
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <b>{String(i + 1).padStart(2, "0")}</b>
              <span>{stepData.label}</span>
            </Link>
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
  to:
    | "/"
    | "/design"
    | "/sweater-wall"
    | "/pattern"
    | "/greeting";
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <Button asChild variant={secondary ? "forest" : "festive"} size="festive">
      <Link to={to}>{children}</Link>
    </Button>
  );
}
