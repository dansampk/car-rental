"use client";

import { useStageInfo } from "@/components/stage/stage";

/** Real download progress of the 3D scene, along the bottom edge of the first screen. */
export function StageLoader() {
  const { ready, failed, progress } = useStageInfo();
  if (failed) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`} role="progressbar" aria-label="Loading the 3D scene" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-hidden={ready}>
      <p className="shell pb-3 text-right text-sm tabular-nums text-fog">Loading the 3D scene, {progress}%</p>
      <span className="block h-0.5 origin-left bg-signal transition-transform duration-500" style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}
