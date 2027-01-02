import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { clerkUserIdFromToken, decodeJwtPayload, getClerkToken } from "./clerk-token";
export async function currentUser() {
  const token = await getClerkToken();
  const id = clerkUserIdFromToken(token);
  if (!id) throw new Error("Sign in to continue.");
  const payload = token ? decodeJwtPayload(token) : null;
  const email = typeof payload?.["email"] === "string" ? payload["email"] : undefined;
  return { id, email };
}
export async function initializeBuilder() {
  const { error } = await supabase.rpc("initialize_builder", {});
  if (error) throw error;
}
export async function uploadEvidence(file: File) {
  const user = await currentUser();
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a file smaller than 20 MB.");
  const path = `${user.id}/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabase.storage.from("build-evidence").upload(path, file);
  if (error) throw error;
  return path;
}
export async function openEvidence(path: string) {
  const { data, error } = await supabase.storage.from("build-evidence").createSignedUrl(path, 300);
  if (error) throw error;
  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}
export function showError(error: unknown) {
  toast.error(error instanceof Error ? error.message : "Could not save. Please try again.");
}
