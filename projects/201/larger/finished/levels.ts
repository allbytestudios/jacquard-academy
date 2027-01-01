/** The level for this much experience: level 2 from 10, level 3 from 30, and level 4 from 60. */
export function levelOf(experience: number): number {
  if (experience >= 60) {
    return 4;
  }
  if (experience >= 30) {
    return 3;
  }
  if (experience >= 10) {
    return 2;
  }
  return 1;
}
