/** User-facing app name (tab title, rail logo, login). The Python package and CLI keep their names. */
export const APP_NAME = 'b.arallax'

/** Browser tab title for a section: "Arena · b.arallax", or just the app name. */
export function pageTitle(section?: string | null): string {
  return section ? `${section} · ${APP_NAME}` : APP_NAME
}
