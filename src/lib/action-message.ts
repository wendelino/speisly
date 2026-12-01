/**
 * Meldung zu einem fehlgeschlagenen Action-Aufruf (`astro:actions`): Text aus
 * `{ success: false, message }`, sonst die Meldung des ActionError, sonst
 * `fallback`. Leere Texte zählen nicht.
 */
export function actionMessage(
  result: {
    data?: { message?: string } | undefined;
    error?: { message: string } | undefined;
  },
  fallback: string
): string {
  return result.data?.message || result.error?.message || fallback;
}
