import type { PublicQuote } from "./integrationService.js";
import type { PublicPageSettings } from "./publicPageSettings.js";
import type { ChannelIdentity } from "./publicAvatar.js";
import {
  QUOTES_I18N,
  esc,
  noticeDoc,
  quoteListDoc,
  quotesCsp,
  renderShell,
  singleQuoteDoc,
  type QuotesLang,
  type QuotesViewInput,
} from "./quotesPageView.js";

/**
 * Thin adapter over the shared, dependency-free view (quotesPageView.ts, copied byte for byte from SweevElements so
 * both public quotes pages render identically). Everything visual lives there; this file only supplies Quotation's
 * own inputs: base path, channel name/avatar, theme and page settings.
 */

export const PUBLIC_QUOTES_BASE = "/public/quotes";
export const PUBLIC_QUOTES_AVATAR = `${PUBLIC_QUOTES_BASE}/avatar`;
export const PUBLIC_QUOTES_HEADER = `${PUBLIC_QUOTES_BASE}/header`;

const LANGS = Object.keys(QUOTES_I18N) as QuotesLang[];

/** A valid `?lang=` code, else English. */
export function pageLanguage(value: unknown): QuotesLang {
  return typeof value === "string" && (LANGS as string[]).includes(value) ? (value as QuotesLang) : "en";
}

export const cspHeader = quotesCsp;

export interface PageContext {
  nonce: string;
  lang: QuotesLang;
  settings: PublicPageSettings;
  channel: ChannelIdentity;
  /** mtime (ms) of the uploaded header image, or null when none is set: the `?v=` cache-buster. */
  headerVersion: number | null;
}

function viewInput(c: PageContext): QuotesViewInput {
  return {
    nonce: c.nonce,
    lang: c.lang,
    strings: QUOTES_I18N[c.lang],
    basePath: PUBLIC_QUOTES_BASE,
    theme: c.settings.theme,
    // Avatar (proxied) and the uploaded header image are both served same-origin (the CSP is img-src 'self' data:).
    // Without a header the shared hero shows its gradient; the view itself honours settings.showHeaderImage.
    channel: {
      name: c.channel.name,
      avatarSrc: c.channel.imageUrl ? PUBLIC_QUOTES_AVATAR : null,
      headerSrc: c.headerVersion !== null ? `${PUBLIC_QUOTES_HEADER}?v=${c.headerVersion}` : null,
    },
    settings: c.settings,
  };
}

export function renderQuoteList(
  c: PageContext,
  o: { items: PublicQuote[]; total: number; page: number; pageSize: number; search: string; missingNumber?: number },
): string {
  return quoteListDoc({ ...viewInput(c), ...o });
}

export function renderSingleQuote(c: PageContext, quote: PublicQuote): string {
  return singleQuoteDoc({ ...viewInput(c), quote });
}

export function renderNotice(c: PageContext, title: string, text: string, retryHref: string): string {
  return noticeDoc({ ...viewInput(c), title, text, retryHref });
}

/** Identical for a disabled page, an unknown id and any invalid parameter: the same card as SweevElements' message card. */
export function renderNotFound(nonce: string): string {
  return renderShell(
    nonce,
    "Not found",
    `<main class="card"><div class="in"><h1>${esc("Not found")}</h1><p class="memo">${esc("There is nothing here.")}</p></div></main>`,
  );
}
