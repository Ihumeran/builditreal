import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { Download } from "lucide-react";
import type { CadPart, CadSpec } from "@/lib/cad";
import { cadToOpenScad } from "@/lib/cad";
import { Button } from "@/components/ui/button";

function themeColor(token: string): THREE.Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const match = value.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  if (!match) return new THREE.Color(value);
  const lightness = Number(match[1]);
  const chroma = Number(match[2]);
  const hue = (Number(match[3]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return new THREE.Color().setRGB(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    THREE.LinearSRGBColorSpace,
  );
}

function geometryFor(part: CadPart): THREE.BufferGeometry {
  const [width, height, depth] = part.size;
  if (part.shape === "box") return new THREE.BoxGeometry(width, height, depth);
  if (part.shape === "cylinder") return new THREE.CylinderGeometry(width / 2, depth / 2, height, 48);
  if (part.shape === "sphere") return new THREE.SphereGeometry(width / 2, 48, 32);
  return new THREE.ConeGeometry(width / 2, height, 48);
}

function download(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function CadViewer({ spec }: { spec: CadSpec }) {
  const mount = useRef<HTMLDivElement>(null);
  const model = useRef<THREE.Group | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = mount.current;
    if (!container) return;
    setReady(false);
    const scene = new THREE.Scene();
    scene.background = themeColor("--background");
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-label", `Interactive 3D model of ${spec.name}`);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 10000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;

    const group = new THREE.Group();
    const signal = themeColor("--signal");
    const accent = themeColor("--accent-foreground");
    for (const [index, part] of spec.parts.entries()) {
      const mesh = new THREE.Mesh(
        geometryFor(part),
        new THREE.MeshStandardMaterial({
          color: index % 3 === 1 ? accent : signal,
          metalness: 0.18,
          roughness: 0.48,
        }),
      );
      mesh.position.set(...part.position);
      mesh.rotation.set(...part.rotation.map((angle) => (angle * Math.PI) / 180) as [number, number, number]);
      mesh.name = part.name;
      group.add(mesh);
    }
    scene.add(group);
    model.current = group;

    const bounds = new THREE.Box3().setFromObject(group);
    const centre = bounds.getCenter(new THREE.Vector3());
    const dimensions = bounds.getSize(new THREE.Vector3());
    const extent = Math.max(dimensions.x, dimensions.y, dimensions.z, 10);
    controls.target.copy(centre);
    camera.position.set(centre.x + extent * 1.25, centre.y + extent * 0.9, centre.z + extent * 1.4);
    camera.near = Math.max(0.05, extent / 1000);
    camera.far = extent * 100;
    camera.updateProjectionMatrix();

    const grid = new THREE.GridHelper(extent * 5, 40, signal, themeColor("--border"));
    grid.position.y = bounds.min.y - Math.max(0.05, extent * 0.002);
    scene.add(grid);
    scene.add(new THREE.HemisphereLight(accent, themeColor("--secondary"), 2.2));
    const keyLight = new THREE.DirectionalLight(accent, 3.2);
    keyLight.position.copy(camera.position);
    scene.add(keyLight);

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    let frame = 0;
    const render = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();
    setReady(true);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      model.current = null;
    };
  }, [spec]);

  return (
    <div>
      <div ref={mount} className="h-[360px] overflow-hidden rounded-md border border-border bg-blueprint sm:h-[460px]" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!ready}
          onClick={() => {
            if (!model.current) return;
            const output = new STLExporter().parse(model.current);
            download(output, "model/stl", `${spec.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.stl`);
          }}
        >
          <Download /> Download STL
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!ready}
          onClick={() =>
            download(
              cadToOpenScad(spec),
              "text/plain;charset=utf-8",
              `${spec.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.scad`,
            )
          }
        >
          <Download /> Download OpenSCAD
        </Button>
        <span className="text-xs text-muted-foreground">Drag to orbit · scroll to zoom</span>
      </div>
    </div>
  );
}
