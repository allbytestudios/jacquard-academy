// How an enemy feels, and what that does to its strength.

export type MoodName = "calm" | "angry" | "tired";

/** What can happen to an enemy: a round is over, or someone gives it honey. */
export type MoodEvent = "round" | "honey";

/** The mood that comes after this one. */
export function nextMood(mood: MoodName, event: MoodEvent): MoodName {
  return mood;
}

/** The mood of one enemy. It begins calm. */
export class Mood {
  private isAngry = false;
  private isTired = false;

  /** Tells the mood that something has happened. */
  happens(event: MoodEvent): void {
    if (event === "honey") {
      this.isAngry = false;
    } else if (this.isAngry) {
      this.isTired = true;
    } else if (this.isTired) {
      this.isTired = false;
    } else {
      this.isAngry = true;
    }
  }

  /** How strong the next attack is: twice as strong when angry, and 0 when tired. */
  strengthOf(strength: number): number {
    if (this.isAngry) {
      return strength * 2;
    }
    return this.isTired ? 0 : strength;
  }

  /** The mood in words. */
  current(): string {
    if (this.isAngry && this.isTired) {
      return "angry and tired";
    }
    if (this.isAngry) {
      return "angry";
    }
    return this.isTired ? "tired" : "calm";
  }
}
