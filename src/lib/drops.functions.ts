import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cadJsonSchema, cadSpecSchema } from "./cad";
import {
  CAD_MAX_OUTPUT_TOKENS,
  SCIENCE_MAX_OUTPUT_TOKENS,
  STRUCTURED_MODEL,
  STRUCTURED_TIMEOUT_MS,
  VIDEO_TIMEOUT_MS,
  friendlyAiError,
  refundDropJob,
  timeoutSignal,
} from "./ai.server";
import { videoTrialRequest } from "./drops";
import {
  scienceInputSchema,
  scienceReportJsonSchema,
  scienceReportSchema,
  simulateExperiment,
} from "./science";

function friendlyStartError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("Email not confirmed"))
    return "Confirm your email to unlock trial credits for Monthly Drop previews.";
  if (message.includes("Account under review"))
    return "Your account is under a quick review, so preview spending is paused for now.";
  if (message.includes("Trial expired") || message.includes("insufficient credits"))
    return "Your trial has ended or you need more credits for this preview.";
  if (message.includes("active video"))
    return "Finish your active video before starting another one.";
  return "The trial could not start. Please try again without submitting a duplicate attempt.";
}

async function collectText(stream: AsyncIterable<unknown>): Promise<string> {
  let text = "";
  for await (const event of stream) {
    if (
      typeof event === "object" &&
      event !== null &&
      "type" in event &&
      event.type === "response.output_text.delta" &&
      "delta" in event &&
      typeof event.delta === "string"
    )
      text += event.delta;
  }
  if (!text.trim()) throw new Error("The model returned an empty response");
  return text;
}

export const getDropStudio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const initialized = await context.supabase.rpc("initialize_builder", {});
    if (initialized.error) throw new Error("Your trial wallet could not be opened.");
    const [wallet, jobs] = await Promise.all([
      context.supabase.from("builder_wallets").select("balance,plan,trial_started_at").single(),
      context.supabase
        .from("drop_jobs")
        .select("id,kind,status,prompt,progress,result,file_path,error,created_at,updated_at")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    if (wallet.error || jobs.error)
      throw new Error("Your Monthly Drop trials could not be loaded.");
    return { wallet: wallet.data, jobs: jobs.data ?? [] };
  });

export const generateCad = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ prompt: z.string().trim().min(8).max(2000) }).parse(data))
  .handler(async ({ data, context }) => {
    const started = await context.supabase.rpc("begin_drop_job", {
      job_kind: "cad",
      job_prompt: data.prompt,
    });
    if (started.error || !started.data) return { error: friendlyStartError(started.error) };
    const jobId = started.data;
    try {
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const timeout = timeoutSignal(STRUCTURED_TIMEOUT_MS);
      let raw: string;
      try {
        const stream = await streamResponse(
          {
            model: STRUCTURED_MODEL,
            instructions:
              "You are a precise parametric CAD assistant. Convert the request into one physically coherent additive assembly of 1 to 16 primitive parts. Units are millimetres and Y is up. For every shape, size is [width or diameter, height, depth]; position is the part centre [x,y,z]; rotation is degrees [x,y,z]. Use matching diameter values in size[0] and size[2] for cylinders, spheres and cones. Keep dimensions feasible, align touching parts intentionally, and do not claim holes, threads, tolerances, or manufacturing validation that the primitives cannot represent.",
            input: data.prompt,
            max_output_tokens: CAD_MAX_OUTPUT_TOKENS,
            text: {
              format: {
                type: "json_schema",
                name: "cad_design",
                schema: cadJsonSchema,
                strict: true,
              },
            },
          },
          { signal: timeout.signal, maxRetries: 0 },
        );
        raw = await collectText(stream);
      } finally {
        timeout.cancel();
      }
      const parsed = cadSpecSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) throw new Error("The model returned invalid CAD geometry");
      const saved = await context.supabase
        .from("drop_jobs")
        .update({
          status: "ready",
          progress: 100,
          result: parsed.data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId);
      if (saved.error) throw new Error("The generated CAD design could not be saved");
      return { jobId, spec: parsed.data };
    } catch (error) {
      const message = friendlyAiError(error);
      await context.supabase
        .from("drop_jobs")
        .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
        .eq("id", jobId);
      const refunded = await refundDropJob(jobId);
      console.error("CAD trial failed", error);
      return { error: message + (refunded ? " Your 5 credits were refunded." : "") };
    }
  });

export const analyzeScience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ experiment: scienceInputSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const calculated = simulateExperiment(data.experiment);
    const prompt = JSON.stringify({ experiment: data.experiment, calculated });
    const started = await context.supabase.rpc("begin_drop_job", {
      job_kind: "science",
      job_prompt: prompt,
    });
    if (started.error || !started.data) return { error: friendlyStartError(started.error) };
    const jobId = started.data;
    try {
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const timeout = timeoutSignal(STRUCTURED_TIMEOUT_MS);
      let raw: string;
      try {
        const stream = await streamResponse(
          {
            model: STRUCTURED_MODEL,
            instructions:
              "You are a careful virtual lab analyst. Use only the supplied inputs and computed results; do not recalculate them into different values or invent observations. Explain what the idealized model shows, not what physically happened. Return three concise observations, one useful next experiment, and a practical safety note. Explicitly respect the supplied assumption.",
            input: prompt,
            max_output_tokens: SCIENCE_MAX_OUTPUT_TOKENS,
            text: {
              format: {
                type: "json_schema",
                name: "science_analysis",
                schema: scienceReportJsonSchema,
                strict: true,
              },
            },
          },
          { signal: timeout.signal, maxRetries: 0 },
        );
        raw = await collectText(stream);
      } finally {
        timeout.cancel();
      }
      const parsed = scienceReportSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) throw new Error("The model returned an invalid lab analysis");
      const saved = await context.supabase
        .from("drop_jobs")
        .update({
          status: "ready",
          progress: 100,
          result: { experiment: data.experiment, calculated, report: parsed.data },
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId);
      if (saved.error) throw new Error("The lab analysis could not be saved");
      return { jobId, report: parsed.data, calculated };
    } catch (error) {
      const message = friendlyAiError(error);
      await context.supabase
        .from("drop_jobs")
        .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
        .eq("id", jobId);
      const refunded = await refundDropJob(jobId);
      console.error("Science analysis failed", error);
      return { error: message + (refunded ? " Your 3 credits were refunded." : "") };
    }
  });

export const startVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        prompt: z.string().trim().min(8).max(2000),
        aspectRatio: z.enum(["16:9", "9:16"]),
        duration: z.union([z.literal(4), z.literal(6), z.literal(8)]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const started = await context.supabase.rpc("begin_drop_job", {
      job_kind: "video",
      job_prompt: data.prompt,
    });
    if (started.error || !started.data) return { error: friendlyStartError(started.error) };
    const jobId = started.data;
    try {
      const { generateVideo } = await import("@lovable.dev/ai-gateway");
      const timeout = timeoutSignal(VIDEO_TIMEOUT_MS);
      let job: Awaited<ReturnType<typeof generateVideo>>;
      try {
        job = await generateVideo(videoTrialRequest(data), {
          signal: timeout.signal,
          maxRetries: 0,
        });
      } finally {
        timeout.cancel();
      }
      const status =
        job.status === "failed"
          ? "failed"
          : job.status === "completed"
            ? "in_progress"
            : job.status;
      const message = job.error?.message
        ? "The video model could not complete this request."
        : null;
      const jobUpdate = {
        provider_job_id: job.id,
        status,
        progress: Math.round(job.progress),
        error: message,
        updated_at: new Date().toISOString(),
      };
      // Prefer the service-role client; if it is not configured, fall back
      // to the owner's own client (migration 0011 grants provider_job_id
      // updates on their own rows). Losing the provider id would strand a
      // job the user already paid for, so both paths are attempted before
      // declaring failure.
      let savedOk = false;
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const saved = await supabaseAdmin
          .from("drop_jobs")
          .update(jobUpdate)
          .eq("id", jobId)
          .eq("user_id", context.userId);
        savedOk = !saved.error;
      } catch {
        savedOk = false;
      }
      if (!savedOk) {
        const fallback = await context.supabase
          .from("drop_jobs")
          .update(jobUpdate)
          .eq("id", jobId)
          .eq("user_id", context.userId);
        if (fallback.error) throw new Error("The video job could not be saved");
      }
      return message
        ? { jobId, status, progress: Math.round(job.progress), error: message }
        : { jobId, status, progress: Math.round(job.progress) };
    } catch (error) {
      const message = friendlyAiError(error);
      await context.supabase
        .from("drop_jobs")
        .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
        .eq("id", jobId);
      const refunded = await refundDropJob(jobId);
      console.error("Video generation failed", error);
      return { error: message + (refunded ? " Your 5 credits were refunded." : "") };
    }
  });

const remoteVideoSchema = z.object({
  status: z.enum(["queued", "in_progress", "completed", "failed"]),
  progress: z.number().optional(),
  error: z.object({ message: z.string() }).optional(),
});

export const pollVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ jobId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const found = await context.supabase
      .from("drop_jobs")
      .select("id,status,progress,provider_job_id,file_path,error")
      .eq("id", data.jobId)
      .single();
    if (found.error || !found.data)
      return { status: "failed", progress: 0, error: "Video job not found." };
    let job = found.data;
    if (job.status === "ready") {
      if (!job.file_path)
        return { status: "failed", progress: 100, error: "The saved video is unavailable." };
      const signed = await context.supabase.storage
        .from("drop-media")
        .createSignedUrl(job.file_path, 3600);
      if (signed.error)
        return { status: "ready", progress: 100, error: "Your video could not be opened." };
      return { status: "ready", progress: 100, videoUrl: signed.data.signedUrl };
    }
    if (job.status === "failed")
      return {
        status: "failed",
        progress: job.progress,
        error: job.error ?? "Video generation failed.",
      };
    if (job.status === "saving") {
      // A saver that died mid-upload would wedge this job forever. After
      // 5 minutes, reclaim it back to in_progress and fall through so this
      // poll can retry the save exactly once via the claim below.
      const staleBefore = new Date(Date.now() - 5 * 60_000).toISOString();
      const stale = await context.supabase
        .from("drop_jobs")
        .select("updated_at")
        .eq("id", job.id)
        .single();
      if (stale.data && stale.data.updated_at < staleBefore) {
        const reclaimed = await context.supabase
          .from("drop_jobs")
          .update({ status: "in_progress", updated_at: new Date().toISOString() })
          .eq("id", job.id)
          .eq("status", "saving")
          .lt("updated_at", staleBefore)
          .select("id")
          .maybeSingle();
        if (!reclaimed.data) return { status: "saving", progress: 100 };
        job = { ...job, status: "in_progress" };
      } else {
        return { status: "saving", progress: 100 };
      }
    }
    if (!job.provider_job_id) return { status: "queued", progress: job.progress };

    let remote: z.infer<typeof remoteVideoSchema>;
    try {
      const { getVideo } = await import("@lovable.dev/ai-gateway");
      const timeout = timeoutSignal(30_000);
      try {
        remote = remoteVideoSchema.parse(
          await getVideo(job.provider_job_id, { signal: timeout.signal, maxRetries: 0 }),
        );
      } finally {
        timeout.cancel();
      }
    } catch (error) {
      console.error("Video status lookup failed", error);
      return {
        status: job.status,
        progress: job.progress,
        error: "Progress is temporarily unavailable; your existing job has not been restarted.",
      };
    }
    if (remote.status === "failed") {
      let message = "The video model could not complete this request.";
      await context.supabase
        .from("drop_jobs")
        .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
        .eq("id", job.id);
      if (await refundDropJob(job.id)) message += " Your 5 credits were refunded.";
      return {
        status: "failed",
        progress: Math.round(remote.progress ?? job.progress),
        error: message,
      };
    }
    if (remote.status !== "completed") {
      const progress = Math.round(remote.progress ?? job.progress);
      await context.supabase
        .from("drop_jobs")
        .update({ status: remote.status, progress, updated_at: new Date().toISOString() })
        .eq("id", job.id);
      return { status: remote.status, progress };
    }

    const claimed = await context.supabase
      .from("drop_jobs")
      .update({ status: "saving", progress: 100, updated_at: new Date().toISOString() })
      .eq("id", job.id)
      .in("status", ["queued", "in_progress"])
      .select("id")
      .maybeSingle();
    if (claimed.error || !claimed.data) return { status: "saving", progress: 100 };

    try {
      const { downloadVideo } = await import("@lovable.dev/ai-gateway");
      const timeout = timeoutSignal(VIDEO_TIMEOUT_MS);
      let binary: Awaited<ReturnType<typeof downloadVideo>>;
      try {
        binary = await downloadVideo(job.provider_job_id, {
          signal: timeout.signal,
          maxRetries: 0,
        });
      } finally {
        timeout.cancel();
      }
      const blob = await binary.blob();
      if (blob.size > 100 * 1024 * 1024)
        throw new Error("The video exceeds the 100 MB storage limit");
      const contentType = blob.type === "video/webm" ? "video/webm" : "video/mp4";
      const path = `${context.userId}/${job.id}.${contentType === "video/webm" ? "webm" : "mp4"}`;
      const uploaded = await context.supabase.storage.from("drop-media").upload(path, blob, {
        contentType,
        upsert: false,
      });
      if (uploaded.error) throw uploaded.error;
      const saved = await context.supabase
        .from("drop_jobs")
        .update({
          status: "ready",
          progress: 100,
          file_path: path,
          result: { contentType, bytes: blob.size },
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);
      if (saved.error) throw saved.error;
      const signed = await context.supabase.storage.from("drop-media").createSignedUrl(path, 3600);
      if (signed.error) throw signed.error;
      return { status: "ready", progress: 100, videoUrl: signed.data.signedUrl };
    } catch (error) {
      let message =
        "The video was generated, but it could not be saved. No new generation was started.";
      await context.supabase
        .from("drop_jobs")
        .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
        .eq("id", job.id);
      if (await refundDropJob(job.id)) message += " Your 5 credits were refunded.";
      console.error("Video save failed", error);
      return { status: "failed", progress: 100, error: message };
    }
  });
