/**
 * Avertissement fatigue — non masquable, permanent (AC#7)
 * Aucun bouton de fermeture, aucune prop `dismissible`.
 */
export function FatigueWarning() {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800"
    >
      <span className="shrink-0 text-sm leading-none">⚠️</span>
      <span>
        La charge proposée ne considère pas la présence potentielle de fatigue.
      </span>
    </div>
  );
}
