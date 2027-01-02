# Build It Real — Launch & Smoke-Test Runbook

Do these in order. Nothing here needs code changes.

## 0. Prerequisites

1. You are Mohammed Maaz Quadri signed in as the designated owner account
   (the `mohammedmaaz.quadri@gmail.com` account gets the admin role
   automatically once its email is confirmed — migration 0004).
2. Migrations are applied in filename order: `0000`…`0009` (already live),
   then `0010_hardening.sql`, then `0011_waitlist_and_video_provider_grant.sql`.

> **2026-12-27 live-verification update:** the full set 0000–0011 was
> replayed onto the Supabase project **Mmaaz** (`fimguvhukrkxnlnoaddj`)
> and verified there (12 migration records; 25 tables, RLS on everywhere;
> 14 RPCs present; private buckets `build-evidence` + `drop-media`
> created; Auth site URL/redirects set, email confirmations ON;
> rolled-back SQL smokes passed for wallet start, spend, idempotent
> refund, CAD debit, free-AI 15/day guard, 4-referral +10 grant,
> self-spark/review/unconfirmed blocks; zero residue). **Caution:** the
> app's hosting env still points at the Lovable backend
> (`neyzsgspnhtlgopjvjew`), so the live site does not use Mmaaz yet —
> either repoint the hosting env (see §2) or apply 0010+0011 to the
> Lovable backend below. Do not do both blindly: pick one backend.
>
> **Path A chosen (same day):** founder supplied the Mmaaz publishable +
> secret keys; the sandbox `.env` (untracked, gitignored) now points at
> `https://fimguvhukrkxnlnoaddj.supabase.co` and the preview boots
> against it. Sandbox egress cannot reach `*.supabase.co` (TLS reset),
> so DB-backed pages could only be verified structurally here — the
> browser-side fetch path is what matters and is founder-testable.
> **Still required in Lovable hosting secrets:** the same `SUPABASE_*` /
> `VITE_SUPABASE_*` values, `SUPABASE_SERVICE_ROLE_KEY`, and a
> founder-generated `SIGNUP_CHECK_HASH_SECRET` (any long random string).

## 1. Apply the migrations (exact commands)

**Preferred (Lovable):** in your Lovable project, open the Cloud/SQL view,
paste the full contents of `drizzle/migrations/0010_hardening.sql`, run it,
then paste and run `0011_waitlist_and_video_provider_grant.sql`. Copy from
the repo files — no edits.

**Alternative (psql, direct database connection):**

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/migrations/0010_hardening.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/migrations/0011_waitlist_and_video_provider_grant.sql
```

`DATABASE_URL` is Dashboard → Project Settings → Database → Connection
string (session pooler). **Alternative (Supabase CLI, linked project):**
`supabase db push` after `supabase link --project-ref <ref>` — only if your
linked history matches the drizzle journal; do not run both methods.

Verify:

```sql
select column_name from information_schema.columns
 where table_schema='public' and table_name='signup_checks' and column_name in ('status','signals_hash');
select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and proname in ('begin_free_ai_call','refund_credit_event','refund_drop_job');
select count(*) from information_schema.tables
 where table_schema='public' and table_name in ('free_ai_calls','post_votes','plan_waitlist');
-- expect: 3 rows, 3 functions, 3 tables
```

## 2. Required secrets (hosting secret store — never git)

| Variable | Required for | If missing |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Auth + all data | App cannot load data (hard error) |
| `SUPABASE_SERVICE_ROLE_KEY` | Owner metrics, signup checks, video save, credit refunds | Owner page shows "unavailable"; refunds don't fire (failures logged); video falls back to owner-client save (0011) |
| `SIGNUP_CHECK_HASH_SECRET` | Signup IP/device/browser HMAC hashes | Checks record nothing; wallet states this honestly |
| `LOVABLE_API_KEY` | AI gateway (injected by Lovable hosting) | AI tools return friendly errors, charged attempts refunded |

Template: `.env.example`. Rotate the hash secret only with a plan — old
hashes become incomparable.

## 3. Auth settings (Supabase Dashboard → Authentication)

1. **Email confirmations ON**: Providers → Email → "Confirm email" enabled.
   (Spend functions require a confirmed email; OAuth accounts unaffected.)
2. **Site URL**: `https://builditreal.lovable.app`
3. **Redirect URLs** (add each):
   - `https://builditreal.lovable.app/**`
   - `https://builditreal.lovable.app/auth**`
   - `https://lovable.dev/**` plus your Lovable preview origin `https://*.lovable.app/**` if shown in your dashboard preview URL.
4. Sign-up path check: create a throwaway account, confirm via email, and
   confirm you land back on `/auth` → `/dashboard`.

## 4. Storage buckets (must be PRIVATE)

Dashboard → Storage: `build-evidence` and `drop-media`, both **non-public**.
Verify / create via SQL:

```sql
select id, public from storage.buckets where id in ('build-evidence','drop-media');
-- expect both rows, public = false
insert into storage.buckets (id, name, public)
values ('build-evidence','build-evidence',false),('drop-media','drop-media',false)
on conflict (id) do nothing;
```

Upload policies already ship in migrations 0003/0006/0007/0010 (owner-prefix
paths; Shorts media follows post visibility).

## 5. Deploy this branch, then run the 7 founder tests

Deploy order matters: **migrations (§1) → secrets (§2) → code.** Most
features degrade gracefully if 0010 is late; the free-AI guard fails closed
with an explicit "finishing launch configuration" message.

### Test 1 — 120 trial credits on signup
Sign up with a fresh confirmed email → open `/wallet`.
**Pass:** balance 120, plan Free, "7-day trial active", ledger empty.

### Test 2 — Refund on charged failure
Deterministic check in SQL editor (a live gateway failure is not
deterministic): spend 1 credit (any paid AI tool), note the event id:
`select id, amount, reason from public.credit_events order by created_at desc limit 1;`
then run as service role: `select public.refund_credit_event('<id>');`
**Pass:** returns `true`, balance +1, a `Refund: …` ledger row appears;
running it again returns `false` and changes nothing. (In-app: any failed
paid call shows "…credits were refunded.")

### Test 3 — 16th free Idea Giver call blocked
Seed the guard quickly instead of 15 slow calls:
`insert into public.free_ai_calls (user_id, tool) select auth.uid(), 'idea' from generate_series(1,15);`
(use your user id from Dashboard → Authentication → Users). Then run Idea
Giver once more in `/playground`.
**Pass:** "reached today's free AI limit" error; no model call, no charge.
Clean up: `delete from public.free_ai_calls where user_id = '<id>';`

### Test 4 — Drop spends: CAD 5 · Science 3 · Video 5
In `/studios`: run one CAD (prompt ≥ 8 chars), one Science AI analysis
(simulation itself is free), one Video (4s, 16:9).
**Pass:** balance drops by exactly 5, 3, 5 with matching ledger reasons;
video shows progress, saves to private files, and plays back; starting a
second video while one is active is refused with a clear message.

### Test 5 — 4 referrals = +10 credits (idempotent)
Copy your invite link from `/wallet`; sign up a second account through it,
confirm email, create a project, complete one milestone. Repeat ×4
(if you have 4 testers/accounts).
**Pass:** inviter ledger shows one `+10 4 verified active invitees` per 4;
toggling a milestone off/on does not double-grant; self-referral earns 0.

### Test 6 — Hibernated builder leaves the directory
On any public-profile account: `/profile` → make profile public → confirm
it appears at `/builders`. Then `/wallet` → Enable Hibernate Mode.
**Pass:** account disappears from `/builders` and its Shorts media is no
longer viewable by others; Resume restores both.

### Test 7 — Owner Intelligence flags
Sign in as the designated owner → `/owner`.
**Pass:** cards show Accounts, New trials (30d), Drop jobs (30d), Failed AI
jobs, credit burn/refunds (30d). Simulate a flag:
`update public.signup_checks set status='review', review_reason='manual test' where user_id = '<test-user>';`
Open that test user's `/wallet` → amber "Account under review" banner;
paid AI/CAD/video now refuse with that message while free tools still work.
Reset: `update public.signup_checks set status='clear', review_reason=null where user_id = '<test-user>';`

## 6. If something breaks

- Free tools say "finishing launch configuration" → migration 0010 not applied yet (see §1 verify query).
- Owner page "unavailable" → `SUPABASE_SERVICE_ROLE_KEY` missing/wrong.
- Wallet shows no review banner ever → `SIGNUP_CHECK_HASH_SECRET` missing.
- Rollback: migrations are additive (new tables/columns/functions); redeploy
  the previous build. Do not edit applied migration files — add a new one.

## Clerk auth (added after migration 0012)

Auth is Clerk; Supabase only stores data. Identity in Postgres is the
Clerk user id (JWT `sub`, text) via `public.app_user_id()`, and the
email-verification gate reads the JWT `email_verified` claim via
`public.app_email_verified()` (fails closed when absent).

### Clerk dashboard (dashboard.clerk.com)
1. Create/select the Build It Real application.
2. Authentication → enable Email and, if wanted, Google/Apple social.
3. JWT Templates → New template named exactly `supabase` with claims:
   - `email` = the user's primary email address
     (template expression for `user.primary_email_address.email_address`)
   - `email_verified` = the primary email's verification status
     (must read `verified` — or boolean true — after the user verifies)
   - optional `name` for display names (`initialize_builder` falls back
     to the email prefix when absent).
4. Copy the publishable key (`VITE_CLERK_PUBLISHABLE_KEY`, public) and
   secret key (`CLERK_SECRET_KEY`, server-only) into hosting secrets.

### Supabase dashboard (Mmaaz project)
1. Authentication → Sign In / Providers (third-party auth): register
   Clerk as an auth provider and paste Clerk's JWKS URL
   (`https://<your-clerk-frontend-api>/.well-known/jwks.json`).
2. Authentication → URL Configuration: `https://*.lovable.app/**` and
   the production origin are already allowlisted; Clerk handles auth
   emails now (Supabase SMTP is no longer needed for auth).
3. Until the two steps above are done, signed-in requests are rejected
   by design (fail-closed) while public pages keep working.

### Owner access
`initialize_builder` grants the `admin` role automatically when a
verified JWT email equals mohammedmaaz.quadri@gmail.com — sign in with
that exact email in Clerk and owner access is restored on first load.
