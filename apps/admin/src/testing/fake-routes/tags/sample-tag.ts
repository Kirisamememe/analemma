import type { AttachedTag } from "@/queries/tags-query";

let created = 0;

/** テストや story のタグを、作った順に大きくなる ID で作る。 */
export const sampleTag = (name: string): AttachedTag => {
  created += 1;

  return {
    id: `019c0000-0000-7000-9000-${String(created).padStart(12, "0")}`,
    name,
  };
};
