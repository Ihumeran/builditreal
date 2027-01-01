export const TRACKS = [
  { id: "startup", name: "Startup / Company", subtitle: "Validate a gap. Build a company." },
  { id: "project", name: "Projects & Challenges", subtitle: "Make things that make a difference." },
  { id: "fun", name: "Here to explore", subtitle: "Follow your curiosity." },
] as const;
export const CHANNELS = [
  "Robotics & Mechatronics",
  "Embedded / IoT / PCB",
  "CAD / 3D / Hardware",
  "Bio / Chem / Science",
  "AgriTech / Climate / Energy",
  "Hackathons & Startup MVPs",
];
export const DROPS = [
  {
    id: "code",
    month: 2,
    title: "Code Studio",
    subtitle: "Software, websites & Project Command Centre",
    cost: 1,
    status: "coming" as const,
  },
  {
    id: "embedded",
    month: 3,
    title: "Embedded Systems Studio",
    subtitle: "Circuits, firmware & connected hardware",
    cost: 2,
    status: "coming" as const,
  },
  {
    id: "science",
    month: 4,
    title: "Virtual Science Lab",
    subtitle: "Experiment design & simulation",
    cost: 3,
    // Interactive lab is live; AI analysis runs as a charged preview.
    status: "live" as const,
  },
  {
    id: "creation",
    month: 5,
    title: "AI Creation Studio",
    subtitle: "Visuals, 3D / CAD & video explainers",
    cost: 5,
    // CAD and Video AI previews are live in Drop Studios.
    status: "live" as const,
  },
  {
    id: "manufacturing",
    month: 6,
    title: "Manufacturing & Part Finder",
    subtitle: "Components, procurement & fabrication",
    cost: 2,
    status: "coming" as const,
  },
  {
    id: "patent",
    month: 7,
    title: "Patent & Impact Lab",
    subtitle: "Patent intelligence & project judging",
    cost: 3,
    status: "coming" as const,
  },
  {
    id: "academy",
    month: 8,
    title: "Peer Academy & Founder Launch",
    subtitle: "Corporate bounties & builder visibility",
    cost: 1,
    status: "coming" as const,
  },
  {
    id: "anomaly",
    month: 8,
    title: "24/7 Anomaly Monitor",
    subtitle: "Always-on project watch: risks, stalls & opportunities flagged early",
    cost: 5,
    status: "coming" as const,
  },
] as const;

export type DropStatus = (typeof DROPS)[number]["status"];
export function rolloverCredits(unused: number, allowance: number) {
  return Math.min(Math.max(0, Math.floor(unused)), Math.floor(Math.max(0, allowance) * 0.25));
}
export function trialActive(start: string, now: number) {
  return now < new Date(start).getTime() + 7 * 86400000;
}
export function safeWebUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — Build It Real` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Build It Real` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
