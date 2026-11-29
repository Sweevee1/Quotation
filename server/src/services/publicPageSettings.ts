import type { QuotesPageSettings } from "./quotesPageView.js";
import { getSetting, setSetting } from "./settingsService.js";

/** Appearance of the standalone public quotes page: the shared view settings plus Quotation's own theme. */
export interface PublicPageSettings extends QuotesPageSettings {
  theme: "dark" | "light";
}

export const DEFAULT_PUBLIC_PAGE: PublicPageSettings = {
  title: "",
  density: "comfortable",
  showAuthor: true,
  showGame: true,
  showDate: true,
  showHeaderImage: true,
  showAvatar: true,
  theme: "dark",
};

const SETTING_KEY = "public_page_json";

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Mirrors SweevElements' validateQuotesPage (same keys, limits and messages) plus `theme`.
 *  Returns the normalised object, or a string describing the first problem. */
export function validatePublicPage(input: unknown): PublicPageSettings | string {
  if (input != null && !isPlainObject(input)) return "publicPage must be an object";
  // `intro` was removed (the page now shows a fixed line). A stored value or an older client's PUT body may still
  // carry it: drop that one legacy key silently; every other unknown key is still rejected.
  const { intro: _legacyIntro, ...given } = (input ?? {}) as Record<string, unknown>;
  for (const key of Object.keys(given)) if (!(key in DEFAULT_PUBLIC_PAGE)) return `unknown field: ${key}`;
  const q = { ...DEFAULT_PUBLIC_PAGE, ...given } as Record<string, unknown> & PublicPageSettings;
  if (typeof q.title !== "string" || q.title.trim().length > 50) return "title must be ≤50 characters";
  if (q.density !== "comfortable" && q.density !== "compact") return "density must be comfortable or compact";
  if (q.theme !== "dark" && q.theme !== "light") return "theme must be dark or light";
  for (const k of ["showAuthor", "showGame", "showDate", "showHeaderImage", "showAvatar"] as const) {
    if (typeof q[k] !== "boolean") return `${k} must be boolean`;
  }
  return {
    title: q.title.trim(),
    density: q.density,
    showAuthor: q.showAuthor,
    showGame: q.showGame,
    showDate: q.showDate,
    showHeaderImage: q.showHeaderImage,
    showAvatar: q.showAvatar,
    theme: q.theme,
  };
}

/** Stored settings, or the defaults when nothing valid is stored. */
export async function getPublicPageSettings(): Promise<PublicPageSettings> {
  const raw = await getSetting(SETTING_KEY);
  if (!raw) return { ...DEFAULT_PUBLIC_PAGE };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_PUBLIC_PAGE };
  }
  const valid = validatePublicPage(parsed);
  return typeof valid === "string" ? { ...DEFAULT_PUBLIC_PAGE } : valid;
}

/** Merges a partial patch over the current settings. Returns the saved object, or the validation message (nothing written). */
export async function updatePublicPageSettings(patch: unknown): Promise<PublicPageSettings | string> {
  if (!isPlainObject(patch)) return "publicPage must be an object";
  const merged = validatePublicPage({ ...(await getPublicPageSettings()), ...patch });
  if (typeof merged === "string") return merged;
  await setSetting(SETTING_KEY, JSON.stringify(merged));
  return merged;
}
