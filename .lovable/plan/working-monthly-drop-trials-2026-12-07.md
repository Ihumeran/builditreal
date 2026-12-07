# Working Monthly Drop trials

## What you’ll get
- A **3D/CAD Studio** that turns a plain-English design into a real, rotatable 3D model, with validated dimensions and STL/OpenSCAD-style export.
- A **Video AI Studio** that submits a real video prompt, shows job progress, and saves the finished clip to the user’s private files for replay and download.
- A **Virtual Science Lab** with working projectile-motion, DC-circuit, and acid–base titration experiments, calculated graphs/results, and live AI analysis of the actual measurements.
- The existing six assistants stay on live AI, with clearer output contracts for consistent, honest answers and no placeholder fallbacks.

## Trial and account rules
- Keep checkout off. Use the existing signed-in 7-day wallet and credit ledger.
- Charge transparently per new attempt: CAD 5 credits, video 5 credits, AI science analysis 3 credits. Interactive science controls remain free to explore.
- Keep every job, result, and video private to its owner. Prevent a second video job while one is active; never automatically retry a charged generation.

## Technical approach
- Add an authenticated Drop Studio and link the relevant Monthly Drop cards to it.
- Use the existing live text model for assistants, CAD specifications, and science analysis; use the available Gemini Omni video model for clips.
- Validate CAD output before rendering it with browser-safe 3D geometry. Add focused tests for pricing rules and science calculations.
- Add owner-only database records and private storage for generation jobs/videos, with explicit grants and row-level security.
- Test the signed-in flows, credit deductions, persistence, responsive layouts, and error states before finishing.
