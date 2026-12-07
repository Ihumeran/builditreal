import { z } from "zod";

const finite = (min: number, max: number) => z.number().finite().min(min).max(max);

export const scienceInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("projectile"),
    speed: finite(1, 100),
    angle: finite(0, 90),
    gravity: finite(1, 25),
    height: finite(0, 50),
  }),
  z.object({
    kind: z.literal("circuit"),
    voltage: finite(0.1, 48),
    resistance1: finite(1, 10000),
    resistance2: finite(1, 10000),
    mode: z.enum(["series", "parallel"]),
  }),
  z.object({
    kind: z.literal("titration"),
    acidConcentration: finite(0.001, 2),
    acidVolume: finite(1, 250),
    baseConcentration: finite(0.001, 2),
  }),
]);

export type ScienceInput = z.infer<typeof scienceInputSchema>;
export type ScienceMetric = { label: string; value: number; unit: string };
export type ScienceResult = {
  kind: ScienceInput["kind"];
  title: string;
  metrics: ScienceMetric[];
  points: { x: number; y: number }[];
  xLabel: string;
  yLabel: string;
  assumption: string;
};

export const scienceReportSchema = z.object({
  summary: z.string().min(1).max(700),
  observations: z.array(z.string().min(1).max(300)).length(3),
  nextStep: z.string().min(1).max(400),
  safetyNote: z.string().min(1).max(300),
});
export type ScienceReport = z.infer<typeof scienceReportSchema>;

export const scienceResultSchema = z.object({
  kind: z.enum(["projectile", "circuit", "titration"]),
  title: z.string(),
  metrics: z.array(z.object({ label: z.string(), value: z.number(), unit: z.string() })),
  points: z.array(z.object({ x: z.number(), y: z.number() })),
  xLabel: z.string(),
  yLabel: z.string(),
  assumption: z.string(),
});

export const savedScienceSchema = z.object({
  experiment: scienceInputSchema,
  calculated: scienceResultSchema,
  report: scienceReportSchema,
});

export const scienceReportJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "observations", "nextStep", "safetyNote"],
  properties: {
    summary: { type: "string" },
    observations: { type: "array", minItems: 3, maxItems: 3, items: { type: "string" } },
    nextStep: { type: "string" },
    safetyNote: { type: "string" },
  },
} as const;

export function simulateExperiment(input: ScienceInput): ScienceResult {
  if (input.kind === "projectile") {
    const theta = (input.angle * Math.PI) / 180;
    const vx = input.speed * Math.cos(theta);
    const vy = input.speed * Math.sin(theta);
    const discriminant = vy * vy + 2 * input.gravity * input.height;
    const flightTime = (vy + Math.sqrt(discriminant)) / input.gravity;
    const range = vx * flightTime;
    const maxHeight = input.height + (vy * vy) / (2 * input.gravity);
    const points = Array.from({ length: 61 }, (_, index) => {
      const t = (flightTime * index) / 60;
      return {
        x: vx * t,
        y: Math.max(0, input.height + vy * t - 0.5 * input.gravity * t * t),
      };
    });
    return {
      kind: input.kind,
      title: "Projectile motion",
      metrics: [
        { label: "Range", value: range, unit: "m" },
        { label: "Flight time", value: flightTime, unit: "s" },
        { label: "Maximum height", value: maxHeight, unit: "m" },
      ],
      points,
      xLabel: "Horizontal distance (m)",
      yLabel: "Height (m)",
      assumption: "No air resistance; flat landing surface; constant gravity.",
    };
  }

  if (input.kind === "circuit") {
    const totalResistance =
      input.mode === "series"
        ? input.resistance1 + input.resistance2
        : 1 / (1 / input.resistance1 + 1 / input.resistance2);
    const current = input.voltage / totalResistance;
    const power = input.voltage * current;
    const points = Array.from({ length: 25 }, (_, index) => {
      const voltage = (input.voltage * index) / 24;
      return { x: voltage, y: (voltage / totalResistance) * 1000 };
    });
    return {
      kind: input.kind,
      title: `${input.mode === "series" ? "Series" : "Parallel"} DC circuit`,
      metrics: [
        { label: "Equivalent resistance", value: totalResistance, unit: "Ω" },
        { label: "Supply current", value: current * 1000, unit: "mA" },
        { label: "Total power", value: power, unit: "W" },
      ],
      points,
      xLabel: "Supply voltage (V)",
      yLabel: "Current (mA)",
      assumption: "Ideal voltage source and two ohmic resistors at constant temperature.",
    };
  }

  const acidMoles = (input.acidConcentration * input.acidVolume) / 1000;
  const equivalenceVolume = (acidMoles * 1000) / input.baseConcentration;
  const finalVolume = Math.max(equivalenceVolume * 2, input.acidVolume * 0.2);
  const volumes = new Set(Array.from({ length: 81 }, (_, index) => (finalVolume * index) / 80));
  volumes.add(equivalenceVolume);
  volumes.add(Math.max(0, equivalenceVolume - 0.01));
  volumes.add(equivalenceVolume + 0.01);
  const points = [...volumes]
    .sort((a, b) => a - b)
    .map((baseVolume) => {
      const baseMoles = (input.baseConcentration * baseVolume) / 1000;
      const litres = (input.acidVolume + baseVolume) / 1000;
      let pH: number;
      if (Math.abs(acidMoles - baseMoles) < 1e-12) pH = 7;
      else if (acidMoles > baseMoles) pH = -Math.log10((acidMoles - baseMoles) / litres);
      else pH = 14 + Math.log10((baseMoles - acidMoles) / litres);
      return { x: baseVolume, y: Math.min(14, Math.max(0, pH)) };
    });
  return {
    kind: input.kind,
    title: "Strong acid–base titration",
    metrics: [
      { label: "Equivalence volume", value: equivalenceVolume, unit: "mL base" },
      { label: "Initial acid amount", value: acidMoles * 1000, unit: "mmol" },
      { label: "pH at equivalence", value: 7, unit: "pH" },
    ],
    points,
    xLabel: "Base added (mL)",
    yLabel: "pH",
    assumption: "Monoprotic strong acid and strong base at 25 °C; complete dissociation.",
  };
}
