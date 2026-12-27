"use client";

import { useState } from "react";
import { Showroom } from "@/components/fleet/showroom";
import type { ShowroomItem } from "@/lib/showroom";
import type { Category } from "@/lib/types";

export function HomeShowroom({ items, categories }: { items: ShowroomItem[]; categories: Category[] }) {
  const [selected, setSelected] = useState("all");
  return <div data-beat="fleet"><Showroom items={items} categories={categories} selected={selected} onSelect={setSelected} heading="h2" /></div>;
}
