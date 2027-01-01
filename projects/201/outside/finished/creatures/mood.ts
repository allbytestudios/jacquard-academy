// How an enemy feels, and what that does to its strength.

export type MoodName = "calm" | "angry" | "tired" | "friendly";

/** What can happen to an enemy: a round is over, or someone gives it honey. */
export type MoodEvent = "round" | "honey";

/** The mood that comes after this one. */
export function nextMood(mood: MoodName, event: MoodEvent): MoodName {
  switch (mood) {
    case "calm":
      return event === "round" ? "angry" : "calm";
    case "angry":
      return event === "round" ? "tired" : "calm";
    case "tired":
      return event === "round" ? "calm" : "friendly";
    case "friendly":
      return "friendly";
  }
}

/** The mood of one enemy. It begins calm. */
export class Mood {
  private mood: MoodName = "calm";

  /** Tells the mood that something has happened. */
  happens(event: MoodEvent): void {
    this.mood = nextMood(this.mood, event);
  }

  /** How strong the next attack is: twice as strong when angry, and 0 when tired or friendly. */
  strengthOf(strength: number): number {
    switch (this.mood) {
      case "calm":
        return strength;
      case "angry":
        return strength * 2;
      case "tired":
      case "friendly":
        return 0;
    }
  }

  /** The mood in words. */
  current(): string {
    return this.mood;
  }
}
