<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Idea Giver and Researcher use live web search and return cited sources; others answer from model knowledge.
- AI tools run live via `runAiTool` server fn (src/lib/ai.functions.ts); no canned fallbacks (user asked for live AI). Failures return a friendly `{ error }` so the UI never hangs.
- Workspace data (projects, milestones, activity_days, certificates) is per-user with RLS; streak days and certificates are written only by DB triggers on milestone completion, so clients cannot forge them. Streak math: src/lib/streak.ts (tested).
- Drop Studios (/studios) run live CAD, Video AI and science-analysis previews charged via begin_drop_job; other Monthly Drops stay Coming Soon with trial reservations only. Stale video jobs expire after 30 minutes in begin_drop_job, and a 'saving' job stuck over 5 minutes is reclaimed by pollVideo instead of wedging the account.
- Failed charged attempts (AI tools, CAD, science, video submit/save) are refunded idempotently: spend_builder_credit returns the credit_events id and refund_credit_event / refund_drop_job are service_role-only RPCs that can refund each charge at most once.
- Free Idea Giver/Researcher calls are guarded by begin_free_ai_calls (15/day/account, migration 0010); smart routing lives in ai.server.ts routeTextModel (search tools and Jarvis stay on the top model, short spec/coach/planner inputs use the mini model) with per-call AbortSignal timeouts, output-token caps and maxRetries: 0 on charged calls.
- Pricing waitlist rows live in plan_waitlist (migration 0011; insert as yourself, plans config in src/lib/plans.ts). startVideo persists provider_job_id via service_role with an owner-client fallback (0011 grants that column on own rows).
- Signup checks hash IP + persistent device id + browser signals with SIGNUP_CHECK_HASH_SECRET (server-only table signup_checks). Duplicates flag status='review' for manual owner review; spend_builder_credit/begin_drop_job refuse unconfirmed emails and reviewed accounts with distinct messages. Raw IPs are never stored.
- Referral rule lives in src/lib/credits.ts (10 credits per 4 verified invites), tested in src/test/credits.test.ts.
- Display names live in public.profiles (auto-created by an auth.users trigger); certificates snapshot recipient_name at issue time so later renames don't rewrite issued certificates.
- Problems and hackathons are public read-only tables (no app writes); hackathons page hides events whose end date has passed.

- Builder settings, wallets, evidence, invitations and feed use typed Cloud tables with RLS; shared read access goes through can_access_build to avoid recursive membership policies.
- Wallet credits are changed only through database functions; credit tools debit atomically before a live attempt, so unknown AI outcomes are never silently refunded or replayed.
- Private files use the build-evidence bucket with user-prefixed paths and short-lived signed downloads. Evidence records cannot be edited after creation.
- Owner metrics verify the caller’s protected role before loading privileged clients; never infer privileges from browser or profile values.
- Device and network checks store keyed hashes only in a server-only table; device IDs are signals, not proof of identity or automatic bans.
- Drop Studios live at /_authenticated/studios; server fns in src/lib/drops.functions.ts debit via begin_drop_job before any model call.
- Teams are project-scoped: a team = a project owner + project_members; team challenges link builder_challenges.project_id, rosters come from build_team() (security definer, members only).
