import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Box, Clapperboard, FlaskConical, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
import { DROP_CREDIT_COSTS, type DropKind } from "@/lib/drops";
import {
  analyzeScience,
  generateCad,
  getDropStudio,
  pollVideo,
  startVideo,
} from "@/lib/drops.functions";
import { cadSpecSchema, type CadSpec } from "@/lib/cad";
import { simulateExperiment, type ScienceInput, type ScienceReport } from "@/lib/science";
import { ScienceGraph } from "@/components/drops/ScienceGraph";

const CadViewer = lazy(() => import("@/components/drops/CadViewer"));

export const Route = createFileRoute("/_authenticated/studios")({
  head: () =>
    pageHead(
      "Drop Studios",
      "Try the 3D/CAD, Video AI and Virtual Science Lab previews with trial credits.",
    ),
  component: Studios,
});

const TABS: { id: DropKind; label: string; icon: typeof Box }[] = [
  { id: "cad", label: "3D / CAD", icon: Box },
  { id: "video", label: "Video AI", icon: Clapperboard },
  { id: "science", label: "Science Lab", icon: FlaskConical },
];

function Studios() {
  const [tab, setTab] = useState<DropKind>("cad");
  const load = useServerFn(getDropStudio);
  const q = useQuery({ queryKey: ["drop-studio"], queryFn: () => load() });
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">
        Monthly Drop previews
      </p>
      <h1 className="mt-2 text-4xl font-bold">Drop Studios</h1>
      <p className="mt-2 text-muted-foreground">
        Live trial previews. Each run spends credits from your wallet:{" "}
        {q.data ? (
          <strong className="text-foreground">{q.data.wallet.balance} credits left</strong>
        ) : (
          "loading balance…"
        )}
      </p>
      {q.isError && (
        <div className="mt-4 border border-destructive/50 p-4 text-sm" role="alert">
          <p className="text-destructive">
            Your wallet and trial history couldn't be loaded. Previews below may fail until this
            clears.
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => q.refetch()}>
            Try again
          </Button>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <Button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            variant={tab === t.id ? "default" : "outline"}
            onClick={() => setTab(t.id)}
          >
            <t.icon /> {t.label} · {DROP_CREDIT_COSTS[t.id]} credits
          </Button>
        ))}
      </div>
      <div className="mt-8">
        {tab === "cad" && <CadStudio />}
        {tab === "video" && <VideoStudio />}
        {tab === "science" && <ScienceStudio />}
      </div>
      {q.data && q.data.jobs.length > 0 && (
        <section className="mt-12 border-t border-border pt-6">
          <h2 className="font-bold">Recent trials</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {q.data.jobs.slice(0, 8).map((j) => (
              <li
                key={j.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border pb-2"
              >
                <span className="truncate">
                  <span className="font-mono text-xs uppercase text-signal">{j.kind}</span>{" "}
                  {j.kind === "science" ? "Lab analysis" : j.prompt}
                </span>
                <span className="text-xs text-muted-foreground">{j.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function useRefreshStudio() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["drop-studio"] });
}

function CadStudio() {
  const run = useServerFn(generateCad);
  const refresh = useRefreshStudio();
  const [prompt, setPrompt] = useState(
    "A small desk phone stand with a 70 mm wide back plate and a front lip",
  );
  const [spec, setSpec] = useState<CadSpec | null>(null);
  const m = useMutation({
    mutationFn: () => run({ data: { prompt } }),
    onSuccess: (r) => {
      refresh();
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      const parsed = cadSpecSchema.safeParse(r.spec);
      if (parsed.success) setSpec(parsed.data);
    },
    onError: () => toast.error("The CAD trial could not run. Please try again."),
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div>
        <label htmlFor="cad-prompt" className="text-sm font-semibold">
          Describe the part
        </label>
        <textarea
          id="cad-prompt"
          value={prompt}
          maxLength={2000}
          onChange={(e) => setPrompt(e.target.value)}
          rows={6}
          className="mt-2 w-full rounded border border-input bg-card p-3 text-sm"
        />
        <Button
          className="mt-3"
          disabled={m.isPending || prompt.trim().length < 8}
          onClick={() => m.mutate()}
        >
          {m.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate model
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          Primitive-based concept geometry. Not validated for manufacturing.
        </p>
      </div>
      <div>
        {spec ? (
          <>
            <h3 className="mb-2 font-bold">{spec.name}</h3>
            <Suspense fallback={<p>Loading 3D viewer…</p>}>
              <CadViewer spec={spec} />
            </Suspense>
          </>
        ) : (
          <div className="grid h-[360px] place-items-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
            {m.isPending ? "Designing your part…" : "Your 3D model appears here."}
          </div>
        )}
      </div>
    </div>
  );
}

function VideoStudio() {
  const start = useServerFn(startVideo);
  const poll = useServerFn(pollVideo);
  const refresh = useRefreshStudio();
  const [prompt, setPrompt] = useState(
    "A slow push-in on a student soldering a glowing circuit board at night",
  );
  const [aspectRatio, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [duration, setDuration] = useState<4 | 6 | 8>(6);
  const [jobId, setJobId] = useState<string | null>(null);
  const [state, setState] = useState<{
    status: string;
    progress: number;
    videoUrl?: string;
    error?: string;
  } | null>(null);
  const m = useMutation({
    mutationFn: () => start({ data: { prompt, aspectRatio, duration } }),
    onSuccess: (r) => {
      refresh();
      if (!r.jobId) {
        toast.error(r.error);
        return;
      }
      setJobId(r.jobId);
      setState({
        status: String(r.status),
        progress: r.progress,
        ...(r.error ? { error: r.error } : {}),
      });
    },
    onError: () => toast.error("The video trial could not start."),
  });
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const pollAttempts = useRef(0);
  useEffect(() => {
    pollAttempts.current = 0;
  }, [jobId]);
  useEffect(() => {
    if (!jobId || !state || ["ready", "failed"].includes(state.status)) return;
    const t = setTimeout(async () => {
      pollAttempts.current += 1;
      try {
        const r = await poll({ data: { jobId } });
        setState(r);
        if (r.status === "ready" || r.status === "failed") refreshRef.current();
        else if (pollAttempts.current > 60)
          setState((s) =>
            s && !["ready", "failed"].includes(s.status)
              ? {
                  ...s,
                  error:
                    "This is taking longer than usual. Your job is saved — keep this tab open or check Recent trials below; polling continues and a stuck job is reclaimed automatically.",
                }
              : s,
          );
      } catch {
        setState((s) => (s ? { ...s, error: "Checking progress failed; retrying." } : s));
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [jobId, state, poll]);
  const busy = m.isPending || (!!state && !["ready", "failed"].includes(state.status));
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div>
        <label htmlFor="video-prompt" className="text-sm font-semibold">
          Describe the shot
        </label>
        <textarea
          id="video-prompt"
          value={prompt}
          maxLength={2000}
          onChange={(e) => setPrompt(e.target.value)}
          rows={6}
          className="mt-2 w-full rounded border border-input bg-card p-3 text-sm"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {(["16:9", "9:16"] as const).map((a) => (
            <Button
              key={a}
              size="sm"
              variant={aspectRatio === a ? "default" : "outline"}
              onClick={() => setAspect(a)}
            >
              {a}
            </Button>
          ))}
          {([4, 6, 8] as const).map((d) => (
            <Button
              key={d}
              size="sm"
              variant={duration === d ? "default" : "outline"}
              onClick={() => setDuration(d)}
            >
              {d}s
            </Button>
          ))}
        </div>
        <Button
          className="mt-3"
          disabled={busy || prompt.trim().length < 8}
          onClick={() => m.mutate()}
        >
          {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate video
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          Clips take one to a few minutes and stay private to you.
        </p>
      </div>
      <div className="grid min-h-[300px] place-items-center rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        {state?.videoUrl ? (
          <video src={state.videoUrl} controls className="max-h-[480px] w-full rounded" />
        ) : state ? (
          <div className="text-center">
            <p>{state.status === "failed" ? "Failed" : `Generating… ${state.progress}%`}</p>
            {state.error && <p className="mt-2 text-destructive">{state.error}</p>}
          </div>
        ) : (
          "Your video appears here."
        )}
      </div>
    </div>
  );
}

const DEFAULTS: Record<ScienceInput["kind"], ScienceInput> = {
  projectile: { kind: "projectile", speed: 20, angle: 45, gravity: 9.81, height: 0 },
  circuit: { kind: "circuit", voltage: 12, resistance1: 100, resistance2: 220, mode: "series" },
  titration: { kind: "titration", acidConcentration: 0.1, acidVolume: 25, baseConcentration: 0.1 },
};
const FIELDS: Record<
  ScienceInput["kind"],
  { key: string; label: string; min: number; max: number; step: number }[]
> = {
  projectile: [
    { key: "speed", label: "Launch speed (m/s)", min: 1, max: 100, step: 1 },
    { key: "angle", label: "Angle (°)", min: 0, max: 90, step: 1 },
    { key: "gravity", label: "Gravity (m/s²)", min: 1, max: 25, step: 0.01 },
    { key: "height", label: "Launch height (m)", min: 0, max: 50, step: 0.5 },
  ],
  circuit: [
    { key: "voltage", label: "Voltage (V)", min: 0.1, max: 48, step: 0.1 },
    { key: "resistance1", label: "R1 (Ω)", min: 1, max: 10000, step: 1 },
    { key: "resistance2", label: "R2 (Ω)", min: 1, max: 10000, step: 1 },
  ],
  titration: [
    { key: "acidConcentration", label: "HCl concentration (M)", min: 0.001, max: 2, step: 0.001 },
    { key: "acidVolume", label: "HCl volume (mL)", min: 1, max: 250, step: 1 },
    { key: "baseConcentration", label: "NaOH concentration (M)", min: 0.001, max: 2, step: 0.001 },
  ],
};

function ScienceStudio() {
  const run = useServerFn(analyzeScience);
  const refresh = useRefreshStudio();
  const [input, setInput] = useState<ScienceInput>(DEFAULTS.projectile);
  const [report, setReport] = useState<ScienceReport | null>(null);
  const result = useMemo(() => simulateExperiment(input), [input]);
  const m = useMutation({
    mutationFn: () => run({ data: { experiment: input } }),
    onSuccess: (r) => {
      refresh();
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      setReport(r.report);
    },
    onError: () => toast.error("The analysis could not run."),
  });
  const values = input as unknown as Record<string, number | string>;
  const set = (key: string, raw: string) => {
    const f = FIELDS[input.kind].find((x) => x.key === key);
    const n = Number(raw);
    if (!f || !Number.isFinite(n)) return;
    setReport(null);
    setInput({ ...input, [key]: Math.min(f.max, Math.max(f.min, n)) } as ScienceInput);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div>
        <div className="flex flex-wrap gap-2">
          {(["projectile", "circuit", "titration"] as const).map((k) => (
            <Button
              key={k}
              size="sm"
              variant={input.kind === k ? "default" : "outline"}
              onClick={() => {
                setInput(DEFAULTS[k]);
                setReport(null);
              }}
            >
              {k === "projectile"
                ? "Projectile motion"
                : k === "circuit"
                  ? "DC circuits"
                  : "Titration"}
            </Button>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {FIELDS[input.kind].map((f) => (
            <label key={f.key} className="block text-sm">
              {f.label}
              <input
                type="number"
                min={f.min}
                max={f.max}
                step={f.step}
                value={values[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                className="mt-1 w-full rounded border border-input bg-card px-3 py-2"
              />
            </label>
          ))}
          {input.kind === "circuit" && (
            <div className="flex gap-2">
              {(["series", "parallel"] as const).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={input.mode === mode ? "default" : "outline"}
                  onClick={() => {
                    setReport(null);
                    setInput({ ...input, mode });
                  }}
                >
                  {mode}
                </Button>
              ))}
            </div>
          )}
        </div>
        <Button className="mt-4" disabled={m.isPending} onClick={() => m.mutate()}>
          {m.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />} AI analysis
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">Adjusting the controls is free.</p>
      </div>
      <div>
        <ScienceGraph result={result} />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {result.metrics.map((x) => (
            <div key={x.label} className="rounded border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{x.label}</p>
              <p className="font-mono text-lg">
                {Number(x.value.toFixed(3))} {x.unit}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Assumption: {result.assumption}</p>
        {report && (
          <div className="mt-5 rounded border border-signal/40 p-4 text-sm">
            <p>{report.summary}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {report.observations.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
            <p className="mt-3">
              <strong>Next:</strong> {report.nextStep}
            </p>
            <p className="mt-2 text-muted-foreground">
              <strong>Safety:</strong> {report.safetyNote}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
