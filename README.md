# Builditreal

Build a responsive launch prototype website for "Build It Real" — a builder-first ecosystem where students, makers, researchers, and founders move from real-world problems to projects, hackathons, courses, and low-cost AI assistants on Launch Day, with heavy compute features (3D/CAD, Video AI, Virtual Science Lab, Embedded Studio, Patent/Judge AI) shown as upcoming Monthly Drops.

TECH & AI SCOPE RULES:
- Use Lovable AI / Lovable Cloud edge functions ONLY for the lightweight Launch-Day AI tools:
  1. Idea Giver AI (free tier hook — generates project/research/startup ideas)
  2. Researcher AI (free tier hook — generates research angles, existing approaches, and key questions)
  3. Document & Spec Writer AI (turns rough notes into structured briefs/specs)
  4. Concept & Q&A Coach AI (step-by-step explanations)
  5. Project Planner & Pitch Outliner AI (milestones & pitch structure)
- Do NOT wire real 3D generation, video generation, or heavy simulation APIs on Launch Day. Display those as "Monthly Drop — Coming Soon (1-Time Trial at Launch)" cards/badges to keep Launch Day API costs low.
- Include a clean UI preview of the credit & trial model (7-day / 120-credit trial, Student ~$10/mo, Student Pro $25/mo, Founder $40/mo, Ultra Founder $75/mo, plus referral milestone UI: 10 credits per 4 verified invites).

EXECUTION & PREVIEW STABILITY RULES (CRITICAL):
- Work strictly in 5 sequential stages inside this build. Do NOT skip stages or leave half-written files.
- After completing EACH stage, verify there are zero TypeScript/import/runtime errors and ensure the live preview renders cleanly before moving to the next stage.
- If an AI API key or edge function isn't configured yet, include a clean deterministic fallback response so the interactive demo never crashes or hangs on a blank/loading screen.
- Keep components modular, well-typed, and fast to compile so the preview always loads visibly.

STAGES TO COMPLETE IN ORDER:
Stage 1 (Design System & Layout Shell): Set up typography, color palette, navigation bar, footer, and responsive page/section structure with a working live preview.
Stage 2 (Landing Experience & 3 Visitor Tracks): Build the hero section, Challenge Atlas ("Problems of the World") preview, interactive tabs/cards for Startup Builders, Project/Challenge Builders, and "Just Here for Fun" visitors, plus the Launch Day vs. Monthly Drops roadmap.
Stage 3 (Launch-Day AI Playground & Project Workspace): Build the interactive AI workspace tab/drawer for the 5 low-cost AIs (Idea Giver, Researcher, Doc/Spec Writer, Concept Coach, Project Planner) backed by a Lovable AI edge function (with safe fallback if unconfigured), plus a basic Project Workspace & Streak/Certificate preview.
Stage 4 (Pricing, Credits & Referral Preview): Build the tiers/credits comparison section, 1–5 credit preview vs. full-render gate explanation, and interactive referral progress widget (4 invites = 10 credits).
Stage 5 (Final Polish & Preview Check): Audit all routes/tabs, remove dead links or broken images, verify zero console/build errors, and confirm the full live preview renders completely.

At the end of your response, list which of Stages 1–5 are complete and confirm the live preview is ready.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://builditreal.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c7e62f7-1138-44dc-a289-0b8eca704f6c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
