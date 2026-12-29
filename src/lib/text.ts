/** "1 workout", "2 workouts", "1,204 steps". */
export function count(n: number, word: string): string {
  return `${n.toLocaleString()} ${plural(n, word)}`;
}

/** The word on its own, for when the number is styled separately. */
export function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`;
}
