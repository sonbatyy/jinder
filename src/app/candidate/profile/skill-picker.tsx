"use client";

import { useCallback } from "react";
import { searchSkills } from "@/lib/cv/vocabulary";
import { Combobox } from "@/components/combobox";

/**
 * The skill field.
 *
 * It was an input wired to a native datalist, which is a different control
 * with a different popup that no styling reaches. It is the same picker as
 * everything else now, and it hides the skills already on the profile.
 */
export function SkillPicker({ taken }: { taken: string[] }) {
  const search = useCallback((q: string, limit?: number) => searchSkills(q, limit), []);
  return (
    <Combobox
      name="skill"
      search={search}
      splitOn={null}
      required
      exclude={taken}
      placeholder="Start typing a skill"
    />
  );
}
