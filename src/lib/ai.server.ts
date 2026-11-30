import type { AiToolId } from "./ai-tools";

export const SYSTEM_PROMPTS: Record<AiToolId, string> = {
  idea: "You are Idea Giver for Build It Real. Given a topic, give 3 concrete ideas: one project, one research question, one startup. Each with a title, one-line pitch, and a first step. Use short markdown.",
  research: "You are Researcher. Given a topic, list: 3 research angles, existing approaches (general, no fake citations), and 5 key open questions. Short markdown.",
  spec: "You are Document & Spec Writer. Turn the notes into a brief with sections: Problem, Users, Goals, Requirements, Constraints, Success metrics. Short markdown.",
  coach: "You are Concept & Q&A Coach. Explain step by step for a student, with a simple analogy and a quick self-check question at the end. Short markdown.",
  planner: "You are Project Planner & Pitch Outliner. Give a 4-milestone plan (with weeks) and a 6-slide pitch outline. Short markdown.",
};

export function fallbackResponse(tool: AiToolId, input: string): string {
  const t = input.trim().slice(0, 80) || "your topic";
  switch (tool) {
    case "idea":
      return `**Project:** A low-cost prototype that measures and logs ${t}.\n\n**Research:** What is the cheapest reliable way to measure ${t}?\n\n**Startup:** A subscription toolkit helping schools tackle ${t}.\n\n_First step: talk to 3 people affected this week._`;
    case "research":
      return `**Angles:** technical, social, economic.\n\n**Existing approaches:** manual surveys, commercial sensors, community programs.\n\n**Key questions:**\n1. Who is most affected by ${t}?\n2. What has been tried and why did it fail?\n3. What data exists?\n4. What would a 10x cheaper solution look like?\n5. How would you measure success?`;
    case "spec":
      return `**Problem:** ${t}\n\n**Users:** primary builders and their communities\n\n**Goals:** a working prototype in 4 weeks\n\n**Requirements:** core feature, simple UI, data logging\n\n**Constraints:** budget under $50, student time\n\n**Success metrics:** 10 test users, 1 measurable improvement`;
    case "coach":
      return `**Step 1:** Define the core idea behind ${t} in one sentence.\n\n**Step 2:** Break it into inputs, process, outputs.\n\n**Step 3:** Try a tiny example by hand.\n\n_Analogy:_ think of it like a recipe — ingredients, method, dish.\n\n**Self-check:** can you explain it to a 12-year-old?`;
    case "planner":
      return `**Milestones**\n1. Week 1 — Problem interviews\n2. Week 2 — Paper prototype\n3. Week 3 — Working build\n4. Week 4 — Test & demo\n\n**Pitch outline:** Problem · Who hurts · Solution · Demo · Traction · Ask\n\n_Topic: ${t}_`;
  }
}
