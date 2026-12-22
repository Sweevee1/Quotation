import { randomBytes } from "node:crypto";
import { Router, type Response } from "express";
import { z } from "zod";
import { getQuoteById, listQuotes } from "../services/quotesService.js";
import { isPublicPageEnabled, toPublicQuote } from "../services/integrationService.js";
import {
  PUBLIC_QUOTES_AVATAR,
  PUBLIC_QUOTES_BASE,
  PUBLIC_QUOTES_HEADER,
  cspHeader,
  pageLanguage,
  renderNotFound,
  renderQuoteList,
  renderSingleQuote,
  type PageContext,
} from "../services/publicQuotesPage.js";
import { getPublicPageSettings } from "../services/publicPageSettings.js";
import { getAvatarImage, getChannelIdentity } from "../services/publicAvatar.js";
import { getHeaderImage, getHeaderVersion } from "../services/publicHeader.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

/**
 * Standalone, read-only, unauthenticated quotes page for installs that run Quotation
 * without SweevElements. Off unless the owner enables it; disabled and unknown URLs
 * return the same 404 body. Exposes only the restricted PublicQuote fields.
 * The markup, CSS, script and strings come from the shared view (services/quotesPageView.ts).
 */
export const publicQuotesRouter = Router();
publicQuotesRouter.use(PUBLIC_QUOTES_BASE, rateLimit("public", 90));

const PAGE_SIZE = 25;
const query = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  n: z.coerce.number().int().min(1).max(2_000_000_000).optional(),
  lang: z.unknown().optional(),
});

function send(res: Response, status: number, html: (nonce: string) => string): void {
  const nonce = randomBytes(16).toString("base64");
  res
    .status(status)
    .set({
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": cspHeader(nonce),
      // no-store (was public, max-age=30): a shared cache would reuse one CSP nonce for every visitor and keep
      // serving the page for up to 30 s after the owner switches it off. The page is rate limited and cheap.
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      // The page's copy button needs the clipboard, so clipboard-write is deliberately not denied.
      "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
      "Cross-Origin-Opener-Policy": "same-origin",
    })
    .send(html(nonce));
}

const notFound = (res: Response) => send(res, 404, renderNotFound);

async function context(lang: PageContext["lang"]): Promise<Omit<PageContext, "nonce">> {
  const [settings, channel, headerVersion] = await Promise.all([getPublicPageSettings(), getChannelIdentity(), getHeaderVersion()]);
  return { lang, settings, channel, headerVersion };
}

/** Same-origin copy of the Twitch profile picture (the page CSP only allows img-src 'self' data:). Same 404 as the page when off or unavailable. */
publicQuotesRouter.get(
  PUBLIC_QUOTES_AVATAR,
  asyncHandler(async (_req, res) => {
    if (!(await isPublicPageEnabled())) return notFound(res);
    const avatar = await getAvatarImage();
    if (!avatar) return notFound(res);
    res
      .status(200)
      .set({
        "Content-Type": avatar.mime,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
      })
      .send(avatar.data);
  }),
);

/** The uploaded header image (PNG/JPEG/WebP; type checked at upload and again on read). Same 404 as the page when the page is off or no image is set. */
publicQuotesRouter.get(
  PUBLIC_QUOTES_HEADER,
  asyncHandler(async (_req, res) => {
    if (!(await isPublicPageEnabled())) return notFound(res);
    const header = await getHeaderImage();
    if (!header) return notFound(res);
    res
      .status(200)
      .set({
        "Content-Type": header.mime,
        // The page links it as ?v=<mtime>, so a replaced image gets a new URL; the hour only bounds a stale copy of the bare URL.
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      })
      .send(header.data);
  }),
);

publicQuotesRouter.get(
  PUBLIC_QUOTES_BASE,
  asyncHandler(async (req, res) => {
    if (!(await isPublicPageEnabled())) return notFound(res);
    const parsed = query.safeParse(req.query);
    if (!parsed.success) return notFound(res);
    const { q, page, n } = parsed.data;
    const lang = pageLanguage(parsed.data.lang);
    // Legacy `n` parameter (the old separate "Go to #" form): kept, and wins over `q`.
    if (n !== undefined) {
      res.redirect(302, `${PUBLIC_QUOTES_BASE}/${n}?lang=${lang}`);
      return;
    }
    const search = q ?? "";
    // One search bar: a number (optionally with a leading #) opens that quote, or shows a 'no such quote' card;
    // anything else is a text search.
    const numeric = /^#?(\d{1,9})$/.exec(search);
    const wanted = numeric ? Number(numeric[1]) : 0;
    if (wanted >= 1) {
      if (await getQuoteById(wanted)) {
        res.redirect(302, `${PUBLIC_QUOTES_BASE}/${wanted}?lang=${lang}`);
        return;
      }
      const c = await context(lang);
      send(res, 200, (nonce) =>
        renderQuoteList({ ...c, nonce }, { items: [], total: 0, page: 1, pageSize: PAGE_SIZE, search, missingNumber: wanted }),
      );
      return;
    }
    const [{ items, total }, c] = await Promise.all([
      listQuotes({ search: search || undefined, page, pageSize: PAGE_SIZE }),
      context(lang),
    ]);
    send(res, 200, (nonce) =>
      renderQuoteList({ ...c, nonce }, { items: items.map(toPublicQuote), total, page, pageSize: PAGE_SIZE, search }),
    );
  }),
);

publicQuotesRouter.get(
  `${PUBLIC_QUOTES_BASE}/:id`,
  asyncHandler(async (req, res) => {
    if (!(await isPublicPageEnabled())) return notFound(res);
    const id = /^\d{1,10}$/.test(String(req.params.id)) ? Number.parseInt(String(req.params.id), 10) : 0;
    const quote = id > 0 ? await getQuoteById(id) : undefined;
    if (!quote) return notFound(res);
    const lang = pageLanguage(typeof req.query.lang === "string" ? req.query.lang : undefined);
    const c = await context(lang);
    send(res, 200, (nonce) => renderSingleQuote({ ...c, nonce }, toPublicQuote(quote)));
  }),
);
