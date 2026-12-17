// Day and night theme rules. Pure functions only.
// The visitor's choice is remembered; with no choice, the theme follows the device setting.
export type Theme = 'day' | 'night';

/** A saved choice: 'day', 'night', or null for "follow the system". Anything else counts as no choice. */
export function cleanPref(raw: unknown): Theme | null {
  return raw === 'day' || raw === 'night' ? raw : null;
}

export function systemTheme(systemPrefersDark: boolean): Theme {
  return systemPrefersDark ? 'night' : 'day';
}

export function resolveTheme(pref: Theme | null, systemPrefersDark: boolean): Theme {
  return pref ?? systemTheme(systemPrefersDark);
}

/**
 * The choice to save after the visitor presses the toggle. If the new theme is the one the
 * system would give anyway, nothing is stored, so the site goes back to following the system.
 */
export function prefAfterToggle(current: Theme, systemPrefersDark: boolean): Theme | null {
  const next: Theme = current === 'night' ? 'day' : 'night';
  return next === systemTheme(systemPrefersDark) ? null : next;
}
