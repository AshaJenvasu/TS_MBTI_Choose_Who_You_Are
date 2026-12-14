const AXES = 4;
const PER_AXIS = 6;

/**
 * The server sends the 24 questions with each axis in a row (6 + 6 + 6 + 6) and never says which
 * item is on which axis. Taking one item from each block in turn puts four different axes in every
 * run of four and never two of one axis side by side. The order is fixed, so tests can pin it.
 * A list that is not 24 long is not that layout: it is shown as it came.
 */
export function orderQuestions<T>(questions: readonly T[]): T[] {
  if (questions.length !== AXES * PER_AXIS) return [...questions];
  return Array.from({ length: questions.length }, (_, position) => {
    const source = (position % AXES) * PER_AXIS + Math.floor(position / AXES);
    return questions[source] as T;
  });
}
