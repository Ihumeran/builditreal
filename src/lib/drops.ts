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
