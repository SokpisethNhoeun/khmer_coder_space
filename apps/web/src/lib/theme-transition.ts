/**
 * Apply a theme (mode or palette) change. §1.2 asks for no decorative animation,
 * so this switches instantly; kept as a single entry point for theme changes.
 */
export function startThemeTransition(apply: () => void) {
  apply();
}
