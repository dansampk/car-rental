"use client";

import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { stage } from "./state";

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;

/** Colours of the sky at the horizon and overhead, for each environment. */
const NIGHT = { low: new THREE.Color("#1b1d21"), high: new THREE.Color("#060708"), glow: new THREE.Color("#6d7682") };
const DUSK = { low: new THREE.Color("#7a4327"), high: new THREE.Color("#0f1220"), glow: new THREE.Color("#ffab62") };

/** Follows the scroll-driven pose with inertia, then adds the pointer and a slow idle orbit. */
export function CameraRig({ still }: { still: boolean }) {
  const cur = useRef({ ...stage.pose, px: 0, py: 0 });
  useFrame(({ camera, size, clock }, dt) => {
    const c = cur.current;
    const p = stage.pose;
    const step = Math.min(dt, 0.05);
    for (const k of ["az", "el", "dist", "tx", "ty", "tz"] as const) c[k] = still ? p[k] : damp(c[k], p[k], 6, step);
    c.px = damp(c.px, still ? 0 : stage.pointer.x, 2.6, step);
    c.py = damp(c.py, still ? 0 : stage.pointer.y, 2.6, step);
    const aspect = size.width / size.height;
    const tall = clamp((1.5 - aspect) / 1.05, 0, 1);
    const onSet = 1 - p.show;
    const idle = still ? 0 : Math.sin(clock.elapsedTime * 0.22) * 0.07 * onSet * (1 - p.drive * 0.6);
    // Portrait screens look more along the car, so it still fills the frame.
    const az = c.az - 0.24 * tall * onSet * Math.sin(c.az) + idle + c.px * lerp(0.16, 0.05, p.show);
    const el = clamp(c.el + tall * 0.05 * onSet + c.py * lerp(0.05, 0.02, p.show), 0.012, 1.2);
    const dist = c.dist * lerp(1, 1.78, tall * onSet);
    camera.position.set(c.tx + Math.sin(az) * Math.cos(el) * dist, Math.max(0.16, c.ty + Math.sin(el) * dist), c.tz + Math.cos(az) * Math.cos(el) * dist);
    if (p.drive > 0.01 && !still) camera.position.y += Math.sin(clock.elapsedTime * 11) * 0.006 * p.drive;
    camera.lookAt(c.tx + c.px * 0.12, c.ty - tall * (onSet * 0.12 + p.show * 1.25), c.tz);
  }, -1);
  return null;
}

/** The surrounding dome, and fog in the same colour so the floor dissolves into it. */
export function Backdrop() {
  const scene = useThree((s) => s.scene);
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uAmount: { value: 0 }, uShow: { value: 0 }, uDusk: { value: 0 }, uTime: { value: 0 } },
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uLow, uHigh, uGlow; uniform float uAmount, uShow, uDusk, uTime;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uLow, uHigh, smoothstep(0.0, mix(0.34, 0.5, uDusk), h));
        // A soft light low behind the subject: a studio wash by night, the sun just gone at dusk.
        float facing = max(dot(normalize(vec2(d.x, d.z)), vec2(0.0, -1.0)), 0.0);
        float wash = pow(facing, mix(9.0, 4.0, uDusk)) * exp(-h * mix(5.5, 9.0, uDusk));
        float haze = 0.72 + 0.5 * noise(vec2(d.x * 3.0 + uTime * 0.03, d.y * 9.0 - uTime * 0.02));
        col += uGlow * wash * uAmount * haze;
        float band = noise(vec2(atan(d.x, d.z) * 5.0 + uTime * 0.01, d.y * 34.0));
        col = mix(col, uLow * 0.55, uDusk * smoothstep(0.55, 0.9, band) * smoothstep(0.02, 0.1, h) * smoothstep(0.42, 0.16, h) * 0.8);
        // Dither, so the long dark gradients do not band.
        col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }), []);
  const mix = useRef({ dusk: 0, a: new THREE.Color("#5b6067"), b: new THREE.Color("#15171a") });
  const tone = useMemo(() => ({ a: new THREE.Color(), b: new THREE.Color() }), []);

  useEffect(() => {
    scene.fog = new THREE.Fog("#000", 9, 30);
    return () => { scene.fog = null; };
  }, [scene]);

  useFrame(({ clock }, dt) => {
    const p = stage.pose;
    const m = mix.current;
    const step = Math.min(dt, 0.05);
    m.dusk = damp(m.dusk, p.dusk, 3, step);
    const target = showTone.current;
    m.a.lerp(tone.a.set(target[0]), 1 - Math.exp(-2.6 * step));
    m.b.lerp(tone.b.set(target[1]), 1 - Math.exp(-2.6 * step));
    const u = material.uniforms;
    const dim = 1 - p.dim * 0.92;
    u.uLow.value.lerpColors(NIGHT.low, DUSK.low, m.dusk).lerp(m.b, p.show).multiplyScalar(dim);
    u.uHigh.value.lerpColors(NIGHT.high, DUSK.high, m.dusk).lerp(tone.b.copy(m.b).multiplyScalar(0.35), p.show).multiplyScalar(dim);
    u.uGlow.value.lerpColors(NIGHT.glow, DUSK.glow, m.dusk).lerp(m.a, p.show);
    u.uAmount.value = lerp(lerp(0.34, 1.15, m.dusk), 1.25, p.show) * dim;
    u.uDusk.value = m.dusk;
    u.uTime.value = clock.elapsedTime;
    if (scene.fog) scene.fog.color.copy(u.uLow.value);
  });
  return <mesh material={material} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[40, 32, 20]} /></mesh>;
}
/** Backdrop colours of the car in front, set by the line-up. */
export const showTone = { current: ["#5b6067", "#15171a"] as [string, string] };

export function Floor({ simple }: { simple: boolean }) {
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[90, 90]} />
      {simple
        ? <meshStandardMaterial color="#1b1c1f" metalness={0} roughness={1} />
        : <MeshReflectorMaterial resolution={640} blur={[260, 70]} mixBlur={0.9} mixStrength={5.5} mixContrast={1} mirror={0.62} depthScale={0.9} minDepthThreshold={0.25} maxDepthThreshold={1.3} color="#0c0d10" metalness={0.72} roughness={0.72} envMapIntensity={0.1} />}
    </mesh>
  );
}

/** Softboxes that exist only as reflections. Turning the environment slides them along the bodywork. */
export function LightRig({ still }: { still: boolean }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null);
  const cur = useRef({ sweep: 0, dusk: 0 });
  useFrame(({ clock }, dt) => {
    const p = stage.pose;
    const c = cur.current;
    const step = Math.min(dt, 0.05);
    c.sweep = damp(c.sweep, p.sweep, 3, step);
    c.dusk = damp(c.dusk, p.dusk, 3, step);
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.35) * 0.5 + stage.pointer.x * 0.35 + clock.elapsedTime * p.drive * 0.4;
    scene.environmentRotation.set(0, c.sweep + drift, 0);
    scene.environmentIntensity = lerp(1.05, 0.62, c.dusk) * (1 - p.dim * 0.85);
    if (key.current) {
      key.current.color.setRGB(1, lerp(0.95, 0.56, c.dusk), lerp(0.9, 0.28, c.dusk));
      key.current.intensity = lerp(0.7, 5, c.dusk) * (1 - p.dim);
    }
  });
  return (
    <>
      <directionalLight ref={key} position={[-5, 3.2, -9]} />
      <directionalLight position={[6, 7, 5]} intensity={0.5} color="#dfe8f2" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#050607"]} />
        <Lightformer form="rect" intensity={5} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[2.4, 13, 1]} />
        <Lightformer form="rect" intensity={3.4} position={[-7, 2.4, 1]} rotation-y={Math.PI / 2} scale={[11, 0.7, 1]} />
        <Lightformer form="rect" intensity={2.6} position={[7, 3.4, -1]} rotation-y={-Math.PI / 2} scale={[13, 0.9, 1]} />
        <Lightformer form="rect" intensity={4.5} color="#ffd2a4" position={[4.5, 1.3, -8]} scale={[3.6, 1.1, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#cfdcea" position={[-3, 3.4, 8]} rotation-y={Math.PI} scale={[6, 0.5, 1]} />
      </Environment>
    </>
  );
}

/** Lane markings and passing lights, stretched by speed. */
export function Road({ count }: { count: number }) {
  const lines = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => {
    const dash = i < count * 0.3;
    const side = i % 2 ? 1 : -1;
    const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x); };
    return dash
      ? { x: side * 2.7, y: 0.012, w: 0.09, h: 0.008, len: 2.4, off: Math.floor(i / 2) * 6.5, speed: 1, warm: false }
      : { x: side * (5 + r(1) * 13), y: 0.35 + r(2) * 3.6, w: 0.018 + r(3) * 0.03, h: 0.018, len: 2.5 + r(4) * 7, off: r(5) * 70, speed: 0.9 + r(6) * 0.8, warm: r(7) > 0.36 };
  }), [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const travelled = useRef(0);
  const cur = useRef(0);
  useFrame(({ camera }, dt) => {
    const mesh = lines.current;
    if (!mesh || !mat.current) return;
    const p = stage.pose;
    cur.current = damp(cur.current, p.drive * (1 - p.show), 2.4, Math.min(dt, 0.05));
    const v = cur.current;
    mesh.visible = v > 0.01;
    if (!mesh.visible) return;
    travelled.current += Math.min(dt, 0.05) * 27 * v;
    seeds.forEach((s, i) => {
      const span = 72;
      const z = 24 - ((s.off + travelled.current * s.speed) % span);
      o.position.set(s.x, s.y, z);
      // Markings right under the camera would cut across the copy, so they thin out.
      const near = smoothstep(Math.hypot(camera.position.x - s.x, camera.position.z - z), 3.5, 8);
      o.scale.set(s.w * near, s.h * near, s.len * (0.25 + v));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mat.current.opacity = v * 0.85;
  });
  useEffect(() => {
    seeds.forEach((s, i) => lines.current?.setColorAt(i, new THREE.Color(s.warm ? "#ff9a4a" : "#f4ede2")));
    if (lines.current?.instanceColor) lines.current.instanceColor.needsUpdate = true;
  }, [seeds]);
  return (
    <instancedMesh ref={lines} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry />
      <meshBasicMaterial ref={mat} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  );
}

/** Fine dust hanging in the light. It streams past once the car is moving. */
export function Dust({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);
  const [geometry, material] = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = (n: number) => { const x = Math.sin(i * 12.9 + n * 78.2) * 43758.5; return x - Math.floor(x); };
      pos.set([(r(1) - 0.5) * 18, r(2) * 5, (r(3) - 0.5) * 18], i * 3);
      seed[i] = r(4);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uFlow: { value: 0 }, uColor: { value: new THREE.Color("#ffe6c7") }, uScale: { value: 1 } },
      vertexShader: `attribute float aSeed; uniform float uTime, uFlow, uScale; varying float vA;
        void main(){ vec3 p = position; p.x += sin(uTime * 0.12 + aSeed * 40.0) * 0.5; p.y = mod(p.y + uTime * 0.05 * (0.4 + aSeed), 5.0); p.z = mod(p.z - uFlow * (0.6 + aSeed) + 9.0, 18.0) - 9.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vA = (0.2 + 0.8 * aSeed) * smoothstep(0.6, 3.0, -mv.z) * (0.6 + 0.4 * sin(uTime * (0.4 + aSeed) + aSeed * 60.0)); gl_PointSize = uScale * (6.0 + 16.0 * aSeed * aSeed) / -mv.z; }`,
      fragmentShader: "uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vA * 0.5); }",
    });
    return [g, m];
  }, [count]);
  const flow = useRef(0);
  useFrame(({ clock, gl }, dt) => {
    flow.current += Math.min(dt, 0.05) * stage.pose.drive * 20;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uFlow.value = flow.current;
    material.uniforms.uScale.value = gl.getPixelRatio() * 1.5;
    if (points.current) points.current.visible = stage.pose.dim < 0.9;
  });
  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}

const wordShader = {
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uOpen, uTime, uWarm; uniform vec2 uPointer;
    void main(){
      vec2 uv = vUv;
      // The letters bend slightly around the pointer, like heat over tarmac.
      vec2 to = uv - uPointer; float near = exp(-dot(to * vec2(5.0, 2.0), to * vec2(5.0, 2.0)));
      uv += to * near * 0.05;
      // Each column rises out of a mask, left to right.
      float t = clamp(uOpen * 1.7 - vUv.x * 0.7, 0.0, 1.0); t = 1.0 - pow(1.0 - t, 3.0);
      uv.y += 1.0 - t;
      float a = uv.y > 1.0 ? 0.0 : texture2D(uMap, uv).a;
      float shine = smoothstep(0.16, 0.0, abs(fract(vUv.x * 0.6 + vUv.y * 0.12 - uTime * 0.07) - 0.5));
      vec3 metal = mix(vec3(0.60, 0.63, 0.67), vec3(0.93, 0.94, 0.96), smoothstep(0.1, 0.9, vUv.y));
      vec3 warm = mix(vec3(1.0, 0.62, 0.34), vec3(1.0, 0.93, 0.84), smoothstep(0.1, 0.9, vUv.y));
      gl_FragColor = vec4(mix(metal, warm, uWarm) + shine * 0.35, a * smoothstep(0.0, 0.05, t));
      #include <colorspace_fragment>
    }`,
};

/** A line of display type standing in the scene, so the car can pass in front of it. */
export function Word({ text, which, y, z, width, warm = 0 }: { text: string; which: "wordA" | "wordB"; y: number; z: number; width: number; warm?: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const open = useRef(0);
  const { map, ratio } = useMemo(() => {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    const family = getComputedStyle(document.body).fontFamily;
    const font = () => {
      ctx.font = `600 200px ${family}`;
      if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
      if ("letterSpacing" in ctx) ctx.letterSpacing = "-7px";
      ctx.textBaseline = "alphabetic";
    };
    font();
    c.width = Math.ceil(ctx.measureText(text).width) + 16;
    c.height = 170;
    font();
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 4, 156);
    const map = new THREE.CanvasTexture(c);
    map.anisotropy = 8;
    return { map, ratio: c.width / c.height };
  }, [text]);
  const material = useMemo(() => new THREE.ShaderMaterial({ ...wordShader, transparent: true, depthWrite: false, uniforms: { uMap: { value: map }, uOpen: { value: 0 }, uTime: { value: 0 }, uWarm: { value: warm }, uPointer: { value: new THREE.Vector2(-9, 0) } } }), [map, warm]);
  const yaw = useRef(0);

  useFrame(({ camera, clock, size }, dt) => {
    const m = mesh.current;
    if (!m) return;
    const p = stage.pose;
    const step = Math.min(dt, 0.05);
    open.current = damp(open.current, p[which], which === "wordA" ? 2 : 3.4, step);
    m.visible = open.current > 0.004 && p.show < 0.5;
    if (!m.visible) return;
    // Stand square to the camera, behind the car, whatever the orbit angle.
    yaw.current = Math.atan2(camera.position.x - stage.pose.tx, camera.position.z - stage.pose.tz);
    const aspect = size.width / size.height;
    const fit = clamp(aspect / 1.6, 0.42, 1.25);
    const travel = which === "wordB" ? p.wordX * width : 0;
    const s = Math.sin(yaw.current);
    const k = Math.cos(yaw.current);
    m.position.set(s * z + k * travel, y + (1 - fit) * 0.9, k * z - s * travel);
    m.rotation.y = yaw.current;
    m.scale.set(width * fit, (width * fit) / ratio, 1);
    const u = material.uniforms;
    u.uOpen.value = open.current;
    u.uTime.value = clock.elapsedTime;
    u.uPointer.value.set(0.5 + stage.pointer.x * 0.5, 0.5 + stage.pointer.y * 0.8);
  });
  return <mesh ref={mesh} material={material} renderOrder={-1}><planeGeometry args={[1, 1]} /></mesh>;
}
