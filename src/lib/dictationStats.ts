export const STANDARD_TYPING_WPM = 45;

export interface DictationSavings {
  wordsDictated: number;
  dictationSeconds: number;
  speakingWpm: number;
  baselineTypingWpm: number;
  estimatedTypingSeconds: number;
  timeSavedSeconds: number;
}

/**
 * Counts whitespace-separated spoken words in a dictation transcript.
 */
export function countSpokenWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Measures average speaking WPM from cumulative dictated words and duration,
 * then estimates time saved against a standard 45 WPM manual typing baseline.
 */
export function computeDictationSavings(
  wordsDictated: number,
  dictationSeconds: number
): DictationSavings {
  const words = Math.max(0, Math.round(wordsDictated));
  const spokenSeconds =
    Math.max(0, Number.isFinite(dictationSeconds) ? dictationSeconds : 0);
  const speakingWpm =
    words > 0 && spokenSeconds > 0
      ? Math.round((words / spokenSeconds) * 60)
      : 0;
  const estimatedTypingSeconds =
    words > 0 ? (words / STANDARD_TYPING_WPM) * 60 : 0;
  const timeSavedSeconds = Math.max(
    0,
    Math.round(estimatedTypingSeconds - spokenSeconds)
  );

  return {
    wordsDictated: words,
    dictationSeconds: spokenSeconds,
    speakingWpm,
    baselineTypingWpm: STANDARD_TYPING_WPM,
    estimatedTypingSeconds,
    timeSavedSeconds,
  };
}

/**
 * Formats seconds into compact readable duration (e.g. "0s", "54s", "1m 35s").
 */
export function formatSecondsCompact(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0s';
  }
  const rounded = Math.round(seconds);
  if (rounded === 0) {
    return '< 1s';
  }
  if (rounded < 60) {
    return `${rounded}s`;
  }
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}
