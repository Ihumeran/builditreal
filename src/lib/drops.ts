import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

export type DropJobView = {
  id: string;
  kind: string;
  status: string;
  prompt: string;
  progress: number;
  result: Json | null;
  file_path: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export const DROP_KINDS = ["cad", "video", "science"] as const;
export type DropKind = (typeof DROP_KINDS)[number];
export const DROP_CREDIT_COSTS = { cad: 5, video: 5, science: 3 } as const;

export const dropKindSchema = z.enum(DROP_KINDS);

export function dropCreditCost(kind: DropKind): number {
  return DROP_CREDIT_COSTS[kind];
}

export function videoTrialRequest(data: { prompt: string; duration: 4 | 6 | 8; aspectRatio: "16:9" | "9:16" }) {
  return {
    model: "google/gemini-omni-1.2-flash" as const,
    // The video provider rejects a separate system instruction. Keep direction in the shot prompt.
    input: `${data.prompt}\n\nKeep the subject and setting consistent throughout. Do not add captions, logos, or watermarks unless explicitly requested.`,
    response_format: {
      type: "video" as const,
      duration: `${data.duration}s` as const,
      resolution: "720p" as const,
      aspect_ratio: data.aspectRatio,
    },
  };
}
