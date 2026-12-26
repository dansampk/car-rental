"use client";

import { useEffect } from "react";
import { ARRIVAL, SHOWROOM, stage } from "./state";

/** Holds one camera pose for pages without a scroll film. */
export function StagePreset({ name, slug }: { name: "fleet" | "book" | "car"; slug?: string }) {
  useEffect(() => {
    Object.assign(stage.pose, SHOWROOM, name === "book" ? { dist: 10.4, ty: 0.3, el: 0.06, dim: 0.12 } : name === "car" ? { dist: 9.8, ty: 0.8 } : null);
    if (name === "book") { stage.lineup = []; stage.lane = 0; }
    if (slug) { stage.lineup = [slug]; stage.lane = 0; stage.shift = 0; }
    return () => { Object.assign(stage.pose, ARRIVAL); };
  }, [name, slug]);
  return null;
}
