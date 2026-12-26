"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Lineup } from "./lineup";
import { Backdrop, CameraRig, Dust, Floor, LightRig, Road, Word } from "./set";
import { stageInfo, type Slot } from "./state";
import { Suv } from "./suv";

export type StageProps = { items: (Slot & { name: string })[]; car: boolean; active: boolean; still: boolean };

/** Reports once everything in the same Suspense boundary has been on screen for a few frames. */
function Ready() {
  const frames = useRef(0);
  useFrame(() => { if (++frames.current === 4) stageInfo.set({ ready: true, progress: 100 }); });
  return null;
}

/** Compiles every shader off the main thread before the first frame, so the page stays responsive meanwhile. */
function Warm({ onWarm }: { onWarm: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let here = true;
    const done = () => { if (here) onWarm(); };
    // The floor's mirror image is drawn off screen, which needs its own set of shaders.
    const mirror = new THREE.WebGLRenderTarget(1, 1);
    gl.setRenderTarget(mirror);
    const reflected = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    reflected.then(() => gl.compileAsync(scene, camera)).then(done, done).finally(() => mirror.dispose());
    return () => { here = false; };
  }, [gl, scene, camera, onWarm]);
  return null;
}

export default function StageCanvas({ items, car, active, still }: StageProps) {
  const [simple] = useState(() => matchMedia("(pointer: coarse), (max-width: 48rem)").matches);
  const [dpr, setDpr] = useState(simple ? 1.5 : 1.6);
  const [fontReady, setFontReady] = useState(false);
  const [warm, setWarm] = useState(false);
  const onWarm = useCallback(() => setWarm(true), []);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    // The words in the scene are drawn with the page's own typeface.
    document.fonts.ready.then(() => setFontReady(true));
    const manager = THREE.DefaultLoadingManager;
    const before = manager.onProgress;
    manager.onProgress = (_, loaded, total) => stageInfo.set({ progress: Math.min(99, Math.round((loaded / total) * 100)) });
    return () => { manager.onProgress = before; };
  }, []);

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={active && warm ? "always" : "never"}
      camera={{ fov: 30, near: 0.1, far: 90, position: [5.5, 1.4, 8] }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        // Reading shader logs makes the browser wait for every shader, so only development does it.
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        gl.toneMappingExposure = 1.12;
        // Leaving a page also ends its context; only a loss while on screen is a failure.
        gl.domElement.addEventListener("webglcontextlost", () => { if (mounted.current) stageInfo.set({ failed: true }); });
      }}
      aria-hidden
    >
      <PerformanceMonitor flipflops={3} onDecline={() => setDpr((d) => Math.max(0.8, d - 0.3))}>
        <CameraRig still={still} />
        <Backdrop />
        <Dust count={still ? 0 : simple ? 110 : 320} />
        <Suspense fallback={null}>
          <LightRig still={still} />
          <Floor simple={simple} />
          {car && <Suv simple={simple} />}
          {car && <Road count={simple ? 40 : 96} />}
          {car && fontReady && <Word text="YOUR JOURNEY." which="wordA" y={1.68} z={-3} width={7.7} />}
          {car && fontReady && <Word text="MORE THAN A RIDE." which="wordB" y={2.05} z={-3.4} width={11.5} warm={1} />}
          {fontReady && <Lineup items={items} />}
          {fontReady && <Warm onWarm={onWarm} />}
          <Ready />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}
