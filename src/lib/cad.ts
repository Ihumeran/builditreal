import { z } from "zod";

const vector3 = (min: number, max: number) =>
  z.tuple([z.number().min(min).max(max), z.number().min(min).max(max), z.number().min(min).max(max)]);

export const cadSpecSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(400),
  units: z.literal("mm"),
  parts: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        shape: z.enum(["box", "cylinder", "sphere", "cone"]),
        size: vector3(0.1, 500),
        position: vector3(-500, 500),
        rotation: vector3(-360, 360),
      }),
    )
    .min(1)
    .max(16),
});

export type CadSpec = z.infer<typeof cadSpecSchema>;
export type CadPart = CadSpec["parts"][number];

export const cadJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "description", "units", "parts"],
  properties: {
    name: { type: "string", minLength: 1, maxLength: 80 },
    description: { type: "string", minLength: 1, maxLength: 400 },
    units: { type: "string", enum: ["mm"] },
    parts: {
      type: "array",
      minItems: 1,
      maxItems: 16,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "shape", "size", "position", "rotation"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 60 },
          shape: { type: "string", enum: ["box", "cylinder", "sphere", "cone"] },
          size: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: { type: "number", minimum: 0.1, maximum: 500 },
          },
          position: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: { type: "number", minimum: -500, maximum: 500 },
          },
          rotation: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: { type: "number", minimum: -360, maximum: 360 },
          },
        },
      },
    },
  },
} as const;

export function cadToOpenScad(spec: CadSpec): string {
  const body = spec.parts
    .map((part) => {
      const [x, y, z] = part.position;
      const [rx, ry, rz] = part.rotation;
      const [a, b, c] = part.size;
      const primitive =
        part.shape === "box"
          ? `cube([${a}, ${b}, ${c}], center=true);`
          : part.shape === "cylinder"
            ? `cylinder(h=${b}, d=${a}, center=true, $fn=64);`
            : part.shape === "sphere"
              ? `sphere(d=${a}, $fn=64);`
              : `cylinder(h=${b}, d1=${a}, d2=0, center=true, $fn=64);`;
      return `// ${part.name}\ntranslate([${x}, ${y}, ${z}]) rotate([${rx}, ${ry}, ${rz}]) ${primitive}`;
    })
    .join("\n\n");
  return `// ${spec.name}\n// Units: millimetres. Additive preview; validate before fabrication.\n\nunion() {\n${body
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n")}\n}\n`;
}
