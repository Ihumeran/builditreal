import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Upload, Copy, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { currentUser, uploadEvidence, openEvidence, showError } from "@/lib/builder-data";
import { toast } from "sonner";
import { z } from "zod";
export function ProjectDetails({ projectId, owner }: { projectId: string; owner: boolean }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("Overview");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const q = useQuery({
    queryKey: ["build-details", projectId],
    queryFn: async () => {
      const [e, i] = await Promise.all([
        supabase
          .from("build_entries")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
        owner
          ? supabase.from("build_invites").select("*").eq("project_id", projectId)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (e.error ?? i.error) throw e.error ?? i.error;
      return { entries: e.data ?? [], invites: i.data ?? [] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["build-details", projectId] });
  const save = useMutation({
    mutationFn: async () => {
      const u = await currentUser();
      const parsed = z
        .object({ title: z.string().trim().min(1).max(200), body: z.string().trim().max(6000) })
        .parse({ title, body });
      const path = file ? await uploadEvidence(file) : null;
      const kind =
        tab === "Tasks"
          ? "task"
          : tab === "Goals"
            ? "goal"
            : tab === "Evidence Vault"
              ? "evidence"
              : tab === "Files"
                ? "file"
                : "note";
      const { error } = await supabase
        .from("build_entries")
        .insert({ ...parsed, user_id: u.id, project_id: projectId, kind, file_path: path });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setBody("");
      setFile(null);
      refresh();
      toast.success("Saved to your project.");
    },
    onError: showError,
  });
  const invite = useMutation({
    mutationFn: async () => {
      const clean = z.string().trim().email().max(255).parse(email);
      const { error } = await supabase
        .from("build_invites")
        .insert({ project_id: projectId, invited_email: clean.toLowerCase() });
      if (error) throw error;
    },
    onSuccess: () => {
      setEmail("");
      refresh();
      toast.success("Invite created — copy the link and send it to your teammate.");
    },
    onError: showError,
  });
  const toggle = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from("build_entries").update({ done }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: showError,
  });
  const kind =
    tab === "Tasks"
      ? "task"
      : tab === "Goals"
        ? "goal"
        : tab === "Evidence Vault"
          ? "evidence"
          : tab === "Files"
            ? "file"
            : "note";
  return (
    <div className="mt-6 border-t border-border pt-5">
      <div className="flex flex-wrap gap-1">
        {["Overview", "Goals", "Tasks", "Notes", "Files", "Team", "Evidence Vault"].map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </div>
      {tab === "Overview" ? (
        <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-muted-foreground">
          <p>{q.data?.entries.filter((e) => e.kind === "task").length ?? 0} tasks</p>
          <p>{q.data?.entries.filter((e) => e.kind === "evidence").length ?? 0} evidence logs</p>
          <p>{q.data?.entries.filter((e) => e.kind === "file").length ?? 0} files</p>
        </div>
      ) : tab === "Team" ? (
        <div className="mt-5">
          {owner ? (
            <>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  invite.mutate();
                }}
              >
                <input
                  aria-label="Teammate email"
                  type="email"
                  maxLength={255}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Teammate’s email"
                  className="min-w-0 flex-1 rounded border border-input bg-background p-2 text-sm"
                />
                <Button size="sm" disabled={invite.isPending}>
                  Create invitation
                </Button>
              </form>
              <p className="mt-3 text-xs text-muted-foreground">
                Send the copied link yourself. Only the invited email can accept within 7 days.
              </p>
              {q.data?.invites.map((i) => (
                <div
                  key={i.id}
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span>
                    {i.invited_email} · {i.accepted_at ? "Accepted" : "Pending"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        `${window.location.origin}/invite?team=${i.token}`,
                      );
                      toast.success("Team invitation link copied");
                    }}
                  >
                    <Copy />
                    Copy link
                  </Button>
                </div>
              ))}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              You’re an accepted teammate. The project owner manages invitations.
            </p>
          )}
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
            className="mt-4 space-y-3"
          >
            <input
              aria-label={`${tab} title`}
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${tab === "Evidence Vault" ? "Evidence" : tab} title`}
              className="w-full rounded border border-input bg-background p-2 text-sm"
            />
            <textarea
              aria-label={`${tab} details`}
              maxLength={6000}
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Details, observations or next steps…"
              className="w-full rounded border border-input bg-background p-2 text-sm"
            />
            {(tab === "Files" || tab === "Evidence Vault") && (
              <label className="flex flex-wrap items-center gap-2 text-xs">
                <Upload className="size-4" />
                Attach file (20 MB max)
                <input
                  type="file"
                  aria-label="Project attachment"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf,text/plain"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null);
                    if (!title) setTitle(e.target.files?.[0]?.name ?? "");
                  }}
                  className="max-w-full"
                />
              </label>
            )}
            <Button size="sm" disabled={save.isPending}>
              <Plus />
              Add {tab === "Evidence Vault" ? "evidence log" : tab.toLowerCase().replace(/s$/, "")}
            </Button>
          </form>
          {q.data?.entries
            .filter((e) => e.kind === kind)
            .map((e) => (
              <div key={e.id} className="mt-4 border-l-2 border-signal/40 pl-3">
                <div className="flex items-center justify-between gap-3">
                  <p
                    className={`text-sm font-semibold ${e.done ? "line-through text-muted-foreground" : ""}`}
                  >
                    {e.title}
                  </p>
                  {e.kind === "task" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Complete task ${e.title}`}
                      onClick={() => toggle.mutate({ id: e.id, done: !e.done })}
                    >
                      <Check />
                    </Button>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">
                  {e.body}
                </p>
                <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                  {new Date(e.created_at).toLocaleString()}
                </p>
                {e.file_path && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => openEvidence(e.file_path ?? "").catch(showError)}
                  >
                    <FileText />
                    Open attachment
                  </Button>
                )}
              </div>
            ))}
        </>
      )}
      {q.isError && (
        <p className="mt-4 text-xs text-destructive">Could not load project details.</p>
      )}
    </div>
  );
}
