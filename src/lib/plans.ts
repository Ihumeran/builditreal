/**
 * Subscription & monetization configuration.
 *
 * Prices marked as draft are display/planning values only. Checkout is not
 * open yet; nothing in this module charges a card. Final prices and credit
 * allowances must be confirmed by the founder before checkout launches.
 */

export const PLANS = [
  {
    id: "free",
    name: "Free",
    monthlyUsd: 0,
    // 7-day / 120-credit trial wallet granted by initialize_builder.
    trialCredits: 120,
    fastLane: false,
    note: "Start with a 7-day, 120-credit trial",
    items: [
      "Free Idea Giver & Researcher (fair-use guarded)",
      "Projects, milestones & certificates",
      "Builder feed & learning resources",
    ],
  },
  {
    id: "student",
    name: "Student",
    monthlyUsd: 10,
    trialCredits: 0,
    fastLane: false,
    note: "Draft estimate",
    items: ["Learning & project tools", "Preview-first workflows", "Credit allowance pending"],
  },
  {
    id: "student-pro",
    name: "Student Pro",
    monthlyUsd: 25,
    trialCredits: 0,
    fastLane: false,
    note: "Draft estimate",
    items: [
      "Deeper project workflows",
      "Monthly Drop previews at release",
      "Credit allowance pending",
    ],
  },
  {
    id: "founder",
    name: "Founder",
    monthlyUsd: 40,
    trialCredits: 0,
    fastLane: false,
    note: "Draft estimate",
    items: [
      "Startup planning & team workspace",
      "Founder Launch eligibility at release",
      "Project Manager & monitor planned",
    ],
  },
  {
    id: "ultra-founder",
    name: "Ultra Founder",
    monthlyUsd: 75,
    trialCredits: 0,
    // Priority fast-lane queue metadata for AI/drop jobs at launch.
    fastLane: true,
    note: "Draft estimate",
    items: [
      "Advanced founder workflows",
      "Monthly Drops at release",
      "Priority fast-lane queue",
      "Project Manager & monitor planned",
    ],
  },
] as const;

export type PlanId = (typeof PLANS)[number]["id"];

/** Annual billing: two months free (10 x monthly). Toggle defaults to annual. */
export function annualPriceUsd(monthlyUsd: number): number {
  return Math.max(0, monthlyUsd) * 10;
}

export function monthlyEquivalentUsd(monthlyUsd: number, annual: boolean): number {
  return annual ? annualPriceUsd(monthlyUsd) / 12 : monthlyUsd;
}

/** Hibernate Mode keeps an account paused between builds. */
export const HIBERNATE = {
  name: "Hibernate Mode",
  monthlyUsd: 3.99,
  note: "Planned. Keeps your workspace, streaks and evidence paused between builds. Not charged yet.",
} as const;

/** Team seat add-ons, USD per seat/month (final price inside this range). */
export const TEAM_SEAT_USD = { min: 8, max: 12 } as const;

/** Sponsor This Build: platform fee taken on confirmed sponsorships. */
export const SPONSOR_FEE_RATE = 0.1;

export function sponsorFeeUsd(amountUsd: number): number {
  return roundMoney(Math.max(0, amountUsd) * SPONSOR_FEE_RATE);
}

/** Blueprint Store revenue split: creator receives 70%, platform 30%. */
export const BLUEPRINT_CREATOR_SHARE = 0.7;

export function blueprintCreatorPayoutUsd(priceUsd: number): number {
  return roundMoney(Math.max(0, priceUsd) * BLUEPRINT_CREATOR_SHARE);
}

/** Verified Defense Badge review fee range, USD. */
export const DEFENSE_BADGE_USD = { min: 15, max: 29 } as const;

/**
 * Regional PPP display multipliers (draft).
 * Display-only: final region pricing is set at checkout launch.
 */
export const PPP_REGIONS = [
  { code: "US", label: "United States (USD)", multiplier: 1 },
  { code: "OM", label: "Oman / GCC (USD)", multiplier: 1 },
  { code: "IN", label: "India (PPP display)", multiplier: 0.45 },
  { code: "EG", label: "Egypt (PPP display)", multiplier: 0.4 },
  { code: "NG", label: "Nigeria (PPP display)", multiplier: 0.4 },
  { code: "ID", label: "Indonesia (PPP display)", multiplier: 0.5 },
  { code: "PK", label: "Pakistan (PPP display)", multiplier: 0.35 },
  { code: "BD", label: "Bangladesh (PPP display)", multiplier: 0.35 },
] as const;

export function pppDisplayUsd(usd: number, multiplier: number): number {
  return roundMoney(Math.max(0, usd) * Math.max(0, multiplier));
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Lab Packs for schools, universities and districts (annual, institutional).
 * Range only: final scope and pricing are confirmed with each institution
 * before checkout opens. Nothing is charged today.
 */
export const LAB_PACK_ANNUAL_USD = { min: 2400, flagship: 25000 } as const;

export const LAB_PACK_EXAMPLES = [
  {
    name: "Classroom Lab Pack",
    annualFromUsd: 2400,
    detail: "One classroom lab — shared workspaces, Evidence Vaults and educator view.",
  },
  {
    name: "District / University Lab Pack",
    annualFromUsd: 25000,
    detail: "Multi-lab rollout with procurement support and founder-led onboarding.",
  },
] as const;

/** Plan ids captured by the launch waitlist (see plan_waitlist table). */
export const WAITLIST_PLAN_IDS = [
  "student",
  "student-pro",
  "founder",
  "ultra-founder",
  "lab-pack",
] as const;
export type WaitlistPlanId = (typeof WAITLIST_PLAN_IDS)[number];

/** Queue priority metadata carried with AI/drop jobs for paid plans. */
export function queuePriority(planName: string | null | undefined): "fast-lane" | "standard" {
  return planName === "Ultra Founder" ? "fast-lane" : "standard";
}
