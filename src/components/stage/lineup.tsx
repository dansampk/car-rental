"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { showTone } from "./set";
import { stage, type Slot } from "./state";
import { radialTexture } from "./suv";

const { damp, clamp, lerp } = THREE.MathUtils;

const carShader = {
  vertexShader: `varying vec2 vUv; uniform float uSpeed;
    void main(){ vUv = uv; vec3 p = position; p.z -= sin(uv.x * 3.14159) * uSpeed * 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uLight, uSpeed, uSheen, uAlpha, uTime; uniform vec2 uPointer, uRepeat, uOffset; uniform vec3 uTint;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    void main(){
      vec2 uv = vUv;
      // Moving between cars pulls the picture like liquid; at rest it is untouched.
      float n = noise(uv * vec2(3.0, 7.0) + uTime * 0.6) - 0.5;
      uv.x += n * uSpeed * 0.22; uv.y += (noise(uv * 6.0) - 0.5) * abs(uSpeed) * 0.05;
      vec2 st = uv * uRepeat + uOffset;
      float split = uSpeed * 0.012;
      vec4 c = texture2D(uMap, st);
      vec3 rgb = vec3(texture2D(uMap, st + vec2(split, 0.0)).r, c.g, texture2D(uMap, st - vec2(split, 0.0)).b);
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) c.a = 0.0;
      // Set lighting: darker towards the ground, tinted by the backdrop, with a light following the pointer.
      float ground = smoothstep(-0.1, 0.55, vUv.y);
      vec3 lit = rgb * mix(uTint * 0.62, vec3(1.0), ground);
      float spot = exp(-dot((vUv - uPointer) * vec2(2.6, 2.2), (vUv - uPointer) * vec2(2.6, 2.2)));
      lit *= 0.9 + spot * 0.28;
      float bar = smoothstep(0.13, 0.0, abs(vUv.x + vUv.y * 0.35 - uSheen));
      lit += bar * 0.42 * dot(rgb, vec3(0.333)) + bar * 0.03;
      gl_FragColor = vec4(lit * uLight, c.a * uAlpha);
      if (gl_FragColor.a < 0.01) discard;
      #include <colorspace_fragment>
    }`,
};
const nameShader = {
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uOpen; uniform vec3 uColor;
    void main(){ vec2 uv = vUv; float t = clamp(uOpen * 1.5 - vUv.x * 0.5, 0.0, 1.0); uv.y += (1.0 - t) * 1.05; float a = uv.y > 1.0 ? 0.0 : texture2D(uMap, uv).a;
      gl_FragColor = vec4(uColor * mix(0.55, 1.0, vUv.y), a * uOpen * mix(0.35, 0.95, smoothstep(0.0, 0.8, vUv.y)));
      #include <colorspace_fragment>
    }`,
};

function nameTexture(text: string) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const style = () => {
    ctx.font = `650 190px ${getComputedStyle(document.body).fontFamily}`;
    if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "-8px";
    ctx.textBaseline = "alphabetic";
  };
  style();
  c.width = Math.min(4096, Math.ceil(ctx.measureText(text).width) + 16);
  c.height = 196;
  style();
  ctx.fillStyle = "#fff";
  ctx.fillText(text, 4, 158);
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  return { map, ratio: c.width / c.height };
}

type Item = Slot & { name: string };

function Car({ item, blob }: { item: Item; blob: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const title = useRef<THREE.Mesh>(null);
  const dark = useRef<THREE.MeshBasicMaterial>(null);
  const gl = useThree((s) => s.gl);
  const cur = useRef({ d: 9, speed: 0, alpha: 0, sheen: 2, front: false, requested: false, shift: 0, ratio: 5 });
  const size = useMemo(() => {
    if (!item.cutout) return { w: 4.6, h: 4.6 * 0.5625 };
    const h = Math.min(2.5, 5.3 / item.ratio);
    return { w: h * item.ratio, h };
  }, [item]);
  const material = useMemo(() => new THREE.ShaderMaterial({ ...carShader, transparent: true, uniforms: {
    uMap: { value: null }, uLight: { value: 1 }, uSpeed: { value: 0 }, uSheen: { value: 2 }, uAlpha: { value: 0 }, uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uRepeat: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color(item.tone[0]) },
  } }), [item]);
  const label = useMemo(() => new THREE.ShaderMaterial({ ...nameShader, transparent: true, depthWrite: false, uniforms: { uMap: { value: null }, uOpen: { value: 0 }, uColor: { value: new THREE.Color("#f1f2f3") } } }), []);
  useEffect(() => () => {
    (material.uniforms.uMap.value as THREE.Texture | null)?.dispose();
    material.dispose();
    (label.uniforms.uMap.value as THREE.Texture | null)?.dispose();
    label.dispose();
  }, [material, label]);

  const load = () => {
    cur.current.requested = true;
    const { map, ratio } = nameTexture(item.name.toUpperCase());
    label.uniforms.uMap.value = map;
    cur.current.ratio = ratio;
    new THREE.TextureLoader().load(item.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const { width, height } = t.image as HTMLImageElement;
      if (!item.cutout) {
        // Whole photos are cropped to 16:9, like object-fit: cover.
        const r = width / height / (16 / 9);
        material.uniforms.uRepeat.value.set(Math.min(1, 1 / r), Math.min(1, r));
        material.uniforms.uOffset.value.set((1 - Math.min(1, 1 / r)) / 2, (1 - Math.min(1, r)) / 2);
      }
      gl.initTexture(t);
      material.uniforms.uMap.value = t;
    });
  };

  useFrame(({ clock, size: view, camera }, dt) => {
    const g = group.current;
    if (!g || !body.current || !title.current) return;
    const c = cur.current;
    const step = Math.min(dt, 0.05);
    const at = stage.lineup.indexOf(item.slug);
    const show = stage.pose.show;
    const inLine = at >= 0;
    const target = inLine ? at - stage.lane : c.d >= 0 ? 6 : -6;
    if (inLine && Math.abs(target) < 2.6 && !c.requested && show > 0.01) load();
    const before = c.d;
    if (Math.abs(target - c.d) > 7) c.d = target;
    else c.d = damp(c.d, target, 7, step);
    const v = clamp((c.d - before) / Math.max(step, 0.001), -5, 5) / 5;
    c.speed = damp(c.speed, v, 9, step);
    const d = c.d;
    const a = Math.abs(d);
    c.alpha = damp(c.alpha, inLine && material.uniforms.uMap.value ? 1 : 0, 6, step);
    g.visible = a < 3 && show > 0.02 && c.alpha > 0.01;
    // One pass of light across the bodywork each time a car reaches the front.
    if (a < 0.35 && !c.front && show > 0.6) { c.front = true; c.sheen = -0.3; }
    if (a > 0.6) c.front = false;
    if (c.sheen < 2) c.sheen += step * 1.15;
    if (!g.visible) return;

    const persp = camera as THREE.PerspectiveCamera;
    const half = Math.tan((persp.fov * Math.PI) / 360) * stage.pose.dist * (view.width / view.height);
    const fit = Math.min(1.12, (half * 1.86) / 5.3);
    const gap = Math.max(4.7 * fit, half * 0.92);
    c.shift = damp(c.shift, stage.shift, 4, step);
    const side = Math.sign(d) * Math.min(1, a);
    g.position.set(d * gap + c.shift * half, 0, -Math.min(a, 2) * 2.6);
    g.rotation.y = -side * 0.42 + stage.pointer.x * 0.05 * (1 - Math.min(1, a));
    g.scale.setScalar(fit);

    const near = 1 - Math.min(1, a);
    const u = material.uniforms;
    u.uLight.value = lerp(0.16, 1, near * near) * (1 - stage.pose.dim * 0.85);
    u.uAlpha.value = c.alpha * show * clamp(3 - a, 0, 1);
    u.uSpeed.value = c.speed;
    u.uSheen.value = c.sheen;
    u.uTime.value = clock.elapsedTime;
    u.uPointer.value.set(0.5 + stage.pointer.x * 0.6, 0.5 + stage.pointer.y * 0.5);
    if (dark.current) dark.current.opacity = 0.9 * u.uAlpha.value * (item.cutout ? 1 : 0.4);

    // The name stands further back and travels faster than the car.
    const width = Math.min(8.4, 1.2 * c.ratio);
    title.current.scale.set(width, width / c.ratio, 1);
    title.current.position.set(d * 3.2 - stage.pointer.x * 0.3, size.h * 0.72 + width / c.ratio / 2 + 0.05, -2.2);
    label.uniforms.uOpen.value = near * c.alpha * clamp(show * 3 - 2, 0, 1) * clamp(1 - c.shift * 5, 0, 1) * (1 - stage.pose.dim);
    if (near > 0.5) showTone.current = item.tone;
  });

  return (
    <group ref={group} visible={false}>
      <mesh ref={title} material={label} renderOrder={2}><planeGeometry /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.008, 0.02]} scale={[size.w * 1.12, 1.5, 1]} renderOrder={3}>
        <planeGeometry />
        <meshBasicMaterial ref={dark} map={blob} transparent depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={body} position={[0, size.h / 2 + (item.cutout ? -0.02 : 0.35), 0.1]} material={material} renderOrder={4}><planeGeometry args={[size.w, size.h, 24, 1]} /></mesh>
    </group>
  );
}

/** Every car stands on the same floor. Only those near the front are drawn and downloaded. */
export function Lineup({ items }: { items: Item[] }) {
  const blob = useMemo(() => radialTexture([[0, "rgba(0,0,0,1)"], [0.45, "rgba(0,0,0,.8)"], [0.75, "rgba(0,0,0,.24)"], [1, "rgba(0,0,0,0)"]]), []);
  return <>{items.map((i) => <Car key={i.slug} item={i} blob={blob} />)}</>;
}
