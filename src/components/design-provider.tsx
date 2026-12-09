import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  constrainDecorationToSweaterOutline,
  initialDesign,
  isLegacyStarterDesign,
  motifNames,
  yarns,
  type Decoration,
  type Design,
  type Motif,
  type Yarn,
} from "@/lib/sweater";
type DesignContextValue = {
  design: Design;
  setDesign: React.Dispatch<React.SetStateAction<Design>>;
  reset: () => void;
};
const DesignContext = createContext<DesignContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isYarn(value: unknown): value is Yarn {
  return typeof value === "string" && yarns.some((yarn) => yarn.id === value);
}

function isMotif(value: unknown): value is Motif {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(motifNames, value);
}

function isDecoration(value: unknown): value is Decoration {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    isMotif(value["kind"]) &&
    typeof value["x"] === "number" &&
    Number.isFinite(value["x"]) &&
    typeof value["y"] === "number" &&
    Number.isFinite(value["y"]) &&
    typeof value["size"] === "number" &&
    Number.isFinite(value["size"]) &&
    typeof value["rotation"] === "number" &&
    Number.isFinite(value["rotation"]) &&
    isYarn(value["color"]) &&
    (value["text"] === undefined || typeof value["text"] === "string")
  );
}

function restoreDesign(value: unknown): Design | undefined {
  const decorations = isRecord(value) ? value["decorations"] : undefined;
  const name = isRecord(value) ? value["name"] : undefined;
  if (
    !isRecord(value) ||
    !Array.isArray(decorations) ||
    !decorations.every(isDecoration) ||
    typeof name !== "string"
  ) {
    return undefined;
  }

  const legacyColors = isRecord(value["colors"]) ? value["colors"] : undefined;
  const sweaterColor = isYarn(value["sweaterColor"])
    ? value["sweaterColor"]
    : isYarn(legacyColors?.["body"])
      ? legacyColors["body"]
      : initialDesign().sweaterColor;

  return {
    sweaterColor,
    decorations: decorations.map(constrainDecorationToSweaterOutline),
    name,
  };
}

export function DesignProvider({ children }: { children: ReactNode }) {
  const [design, setDesign] = useState(initialDesign);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("open-christmas-design");
      if (saved) {
        const restored = restoreDesign(JSON.parse(saved) as unknown);
        if (restored) {
          setDesign(
            isLegacyStarterDesign(restored)
              ? { ...initialDesign(), sweaterColor: restored.sweaterColor, name: restored.name }
              : restored,
          );
        }
      }
    } catch {
      /* Storage is optional. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        sessionStorage.setItem("open-christmas-design", JSON.stringify(design));
      } catch {
        /* Private browsing can disable storage. */
      }
    }
  }, [design, loaded]);
  return (
    <DesignContext.Provider value={{ design, setDesign, reset: () => setDesign(initialDesign()) }}>
      {children}
    </DesignContext.Provider>
  );
}
export function useDesign() {
  const context = useContext(DesignContext);
  if (!context) throw new Error("Design provider is required");
  return context;
}
