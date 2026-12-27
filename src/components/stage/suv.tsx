"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { stage } from "./state";

export const SUV_URL = "/models/concept-suv.glb";
const AMBER = new THREE.Color("#ffb46b");
const WHITE = new THREE.Color("#ffffff");

/** Studio materials for the named parts of the model. Its panels are single sheets with mixed winding, so both faces are drawn. */
function materials(simple: boolean) {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...p });
  const paint = simple
    ? std({ color: "#2b2e33", metalness: 0.9, roughness: 0.2 })
    : new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: "#3a3e45", metalness: 0.88, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04 });
  const trim = std({ color: "#d9dce0", metalness: 1, roughness: 0.16, emissive: "#ff2a12", emissiveIntensity: 0 });
  // The rear blades double as tail lamps; the same material trims the glasshouse, so only the tail glows.
  trim.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vTail;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTail = smoothstep(-2.0, -2.3, (modelMatrix * vec4(position, 1.0)).z);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTail;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vTail;");
  };
  return {
    paint, trim,
    glass: std({ color: "#07080a", metalness: 0.4, roughness: 0.03, transparent: true, opacity: 0.86 }),
    interior: std({ color: "#1a1a1c", roughness: 0.8 }),
    cladding: std({ color: "#17181b", metalness: 0.6, roughness: 0.5 }),
    skirt: std({ color: "#565b62", metalness: 1, roughness: 0.24 }),
    panel: std({ color: "#0b0c0e", metalness: 0.2, roughness: 0.08 }),
    roof: std({ color: "#101114", metalness: 0.7, roughness: 0.25 }),
    tyre: std({ color: "#0c0c0d", metalness: 0.1, roughness: 0.62 }),
    rim: std({ color: "#8f959c", metalness: 1, roughness: 0.22 }),
    hub: std({ color: "#1d1e21", metalness: 0.8, roughness: 0.3 }),
    lamp_front: std({ color: "#ffffff", emissive: WHITE, emissiveIntensity: 1, toneMapped: false }),
  } satisfies Record<string, THREE.Material>;
}

/** Soft round falloff used by lamp glows and ground shadows. */
export function radialTexture(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => r.addColorStop(o, col));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const beamShader = {
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 vUv; uniform float uPower; uniform vec3 uColor; void main(){ float along = vUv.y; float side = 1.0 - abs(vUv.x - 0.5) * 2.0; float a = pow(along, 2.6) * smoothstep(1.0, 0.82, along) * smoothstep(0.0, 0.7, side); gl_FragColor = vec4(uColor, a * uPower); }",
};

export function Suv({ simple }: { simple: boolean }) {
  const { scene } = useGLTF(SUV_URL, false, true);
  const root = useRef<THREE.Group>(null);
  const mats = useMemo(() => materials(simple), [simple]);
  const { model, wheels } = useMemo(() => {
    const model = scene.clone(true);
    const wheels: THREE.Object3D[] = [];
    model.traverse((o) => {
      if (o.name.startsWith("wheel_")) wheels.push(o);
      if (o instanceof THREE.Mesh) o.material = mats[(o.material as THREE.Material).name as keyof typeof mats] ?? mats.interior;
    });
    return { model, wheels };
  }, [scene, mats]);
  const glow = useMemo(() => radialTexture([[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,255,255,.42)"], [0.5, "rgba(255,255,255,.1)"], [1, "rgba(255,255,255,0)"]]), []);
  const shadow = useMemo(() => radialTexture([[0, "rgba(0,0,0,1)"], [0.5, "rgba(0,0,0,.86)"], [0.78, "rgba(0,0,0,.3)"], [1, "rgba(0,0,0,0)"]]), []);
  const beam = useMemo(() => new THREE.ShaderMaterial({ ...beamShader, uniforms: { uPower: { value: 0 }, uColor: { value: new THREE.Color("#fff1dd") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), []);
  const front = useRef<THREE.Group>(null);
  const speed = useRef(0);
  const lamps = useRef(0);

  useFrame(({ clock, camera }, dt) => {
    const g = root.current;
    if (!g) return;
    const p = stage.pose;
    const step = Math.min(dt, 0.05);
    g.visible = p.show < 0.98;
    if (!g.visible) return;
    speed.current = THREE.MathUtils.damp(speed.current, p.drive, 2.4, step);
    lamps.current = THREE.MathUtils.damp(lamps.current, p.lamps, 4, step);
    const t = clock.elapsedTime;
    for (const w of wheels) w.rotation.x += speed.current * step * 24;
    // Road texture through the suspension, and the car leaving the set as the showroom opens.
    g.position.y = speed.current * (Math.sin(t * 17) * 0.004 + Math.sin(t * 5.3) * 0.007);
    g.rotation.z = speed.current * Math.sin(t * 1.7) * 0.004;
    g.position.z = p.show * p.show * 16;
    const l = lamps.current;
    mats.lamp_front.emissive.lerpColors(WHITE, AMBER, p.dusk * 0.25);
    mats.lamp_front.emissiveIntensity = 0.15 + l * 2.6;
    mats.trim.emissiveIntensity = l * 1.5;
    beam.uniforms.uPower.value = l * (0.1 + p.dusk * 0.12);
    // Glows fade when the lamp faces away from the camera.
    const facing = THREE.MathUtils.smoothstep(camera.position.z - g.position.z, 1.4, 5);
    front.current?.children.forEach((s) => { ((s as THREE.Sprite).material as THREE.SpriteMaterial).opacity = l * facing * 0.5; });
  });

  return (
    <group ref={root}>
      <primitive object={model} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, -0.03]} scale={[3.1, 6.3, 1]} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={front}>
        {[-0.72, 0, 0.72].map((x) => (
          <sprite key={x} position={[x, 0.95, 2.5]} scale={x ? [1.9, 0.62, 1] : [3.2, 0.34, 1]}>
            <spriteMaterial map={glow} color="#ffe9cf" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        ))}
      </group>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x * 1.25, 0.5, 5.1]} rotation={[-Math.PI / 2 + 0.09, 0, x * 0.09]} material={beam}>
          <planeGeometry args={[2.1, 5.2]} />
        </mesh>
      ))}
    </group>
  );
}
useGLTF.preload(SUV_URL, false, true);
