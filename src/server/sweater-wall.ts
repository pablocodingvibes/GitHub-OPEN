import { createServerFn } from "@tanstack/react-start";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  type SweaterWallSubmission,
  validateName,
  validateMessage,
  checkRateLimit,
  submissionToSweater,
} from "@/lib/sweater-wall";

const DATA_FILE = join(process.cwd(), "src", "data", "sweater-wall.json");

function ensureDataFile() {
  const dir = join(process.cwd(), "src", "data");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  if (!existsSync(DATA_FILE)) {
    writeFileSync(DATA_FILE, "[]", "utf8");
  }
}

function readSubmissions(): SweaterWallSubmission[] {
  ensureDataFile();
  const raw = readFileSync(DATA_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as SweaterWallSubmission[];
    return [];
  } catch {
    return [];
  }
}

function writeSubmissions(submissions: SweaterWallSubmission[]) {
  ensureDataFile();
  writeFileSync(DATA_FILE, JSON.stringify(submissions, null, 2), "utf8");
}

export const getSweaters = createServerFn({ method: "GET" }).handler(async () => {
  const submissions = readSubmissions();
  // Newest first
  return [...submissions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
});

export const publishSweater = createServerFn({ method: "POST" }).handler(async (args) => {
  // Get the design data from the arguments
  // TanStack Start may wrap input in .data, so we handle both cases
  let designData = args.data || args || {};
  const design = designData.design;
  const name = designData.name;
  const message = designData.message;

  // Rate limiting
  if (ip) {
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      throw new Error(
        `Too many submissions. Please wait ${Math.ceil(
          (limit.retryAfter ?? 0) / 1000
        )} seconds before posting again.`
      );
    }
  }

  // Validate design
  if (
    !design ||
    typeof design !== "object" ||
    Array.isArray(design)
  ) {
    throw new Error("Invalid sweater design.");
  }

  const d = design as {
    sweaterColor?: unknown;
    decorations?: unknown;
    name?: unknown;
  };

  if (
    typeof d.sweaterColor !== "string" ||
    !Array.isArray(d.decorations)
  ) {
    throw new Error("Invalid sweater design structure.");
  }

  // Validate optional fields
  const validatedName = validateName(name);
  const validatedMessage = validateMessage(message);

  const submission: SweaterWallSubmission = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    design: {
      sweaterColor: d.sweaterColor as any,
      decorations: d.decorations as any,
      name: typeof d.name === "string" ? d.name : "",
    },
    name: validatedName,
    message: validatedMessage,
  };

  const submissions = readSubmissions();
  submissions.push(submission);
  writeSubmissions(submissions);

  return { id: submission.id, createdAt: submission.createdAt };
});