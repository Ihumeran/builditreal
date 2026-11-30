export const AI_TOOL_IDS = ["idea", "research", "spec", "coach", "planner"] as const;
export type AiToolId = (typeof AI_TOOL_IDS)[number];

export const AI_TOOLS: Record<AiToolId, { name: string; tagline: string; placeholder: string; free: boolean }> = {
  idea: { name: "Idea Giver", tagline: "Project, research and startup ideas", placeholder: "e.g. clean water access in rural schools", free: true },
  research: { name: "Researcher", tagline: "Angles, existing approaches, key questions", placeholder: "e.g. low-cost soil moisture sensing", free: true },
  spec: { name: "Doc & Spec Writer", tagline: "Rough notes → structured brief", placeholder: "Paste rough notes about your project…", free: false },
  coach: { name: "Concept & Q&A Coach", tagline: "Step-by-step explanations", placeholder: "e.g. how does a PID controller work?", free: false },
  planner: { name: "Planner & Pitch Outliner", tagline: "Milestones and pitch structure", placeholder: "e.g. a solar-powered phone charger kiosk", free: false },
};
