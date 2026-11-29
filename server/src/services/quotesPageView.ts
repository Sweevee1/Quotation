// quotes-page-view v2 sha256:c6efe8ca0e65fc82d18be5b737a25ebd3394ce10278181c7688879e7158fcd00
/*
 * Public quotes page, view layer. DEPENDENCY-FREE ON PURPOSE: no imports, no Node APIs, no DB, no settings reads.
 * Quotation (a separate app) copies this file byte for byte, so the two public pages cannot drift.
 * Line 1 is `// quotes-page-view v<VERSION> sha256:<hex of everything after line 1, CRLF normalised to LF>`.
 * After any edit: bump QUOTES_VIEW_VERSION and run `node --import tsx scripts/quotes-view-hash.ts --write`.
 */

export const QUOTES_VIEW_VERSION = 2;

export type QuotesLang = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ja' | 'ko' | 'zh';
export type QuotesStrings = Record<string, string>;

export interface QuotesPageSettings {
  title: string; intro: string; density: 'comfortable' | 'compact';
  showAuthor: boolean; showGame: boolean; showDate: boolean;
  showHeaderImage: boolean; showAvatar: boolean;
}
export interface QuotesQuote { id: number; text: string; author: string; game: string | null; createdAt: string }
export interface QuotesChannel { name: string; avatarSrc: string | null; headerSrc: string | null }

/** Fields every quotes document needs. `basePath` is `/<slug>/quotes` (SweevElements) or Quotation's own public path. */
export interface QuotesViewInput {
  nonce: string; lang: QuotesLang; strings: QuotesStrings; basePath: string; theme: 'dark' | 'light';
  channel: QuotesChannel; settings: QuotesPageSettings;
}
export interface QuotesListData { items: QuotesQuote[]; total: number; page: number; pageSize: number; search: string; missingNumber?: number }
export interface QuotesSingleData { quote: QuotesQuote }
export interface QuotesNoticeData { title: string; text: string; retryHref: string }

export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
export const initials = (name: string): string => name.trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
/** `{{var}}` interpolation, exactly like the tip page's `t()`: a missing variable renders empty. */
export const interpolate = (template: string, values: Record<string, string | number> = {}): string =>
  template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name] ?? ''));

/** The tip page's stylesheet (the shared look of the tip page, quotes pages and message cards). Moved verbatim from tipPage.ts. */
export const SHELL_CSS = `
.or{display:flex;align-items:center;gap:12px;margin:14px 0;color:var(--text-muted);font-size:13px}.or:before,.or:after{content:"";flex:1;height:1px;background:var(--border)}.kofi-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;padding:0 16px;border:1px solid var(--border-strong);border-radius:10px;background:var(--raised);color:var(--text-primary);font:inherit;font-weight:600;text-decoration:none}.kofi-btn:hover{background:var(--surface)}
:root{--bg-base:#23242A;--surface:#323741;--raised:#2A2D35;--sunken:#15191F;--border:#474D54;--border-strong:#7E8594;--divider:#32383F;--text-primary:#fff;--text-secondary:#C2C7D3;--text-muted:#A0A5BA;--accent:#1D5EFF;--accent-hover:#1A52E6;--accent-text:#7FA4FF;--accent-on:#fff;--danger:#FF5C4D;--danger-text:#FF8A7A;--danger-dim:#3A1514}
:root[data-theme=light]{--bg-base:#F5F7FB;--surface:#fff;--raised:#E8EFFF;--sunken:#F5F7FB;--border:#B6BAC8;--border-strong:#7A8197;--divider:#D9DDEA;--text-primary:#1E2523;--text-secondary:#414960;--text-muted:#67688A;--accent:#1D5EFF;--accent-hover:#164ED7;--accent-text:#1C5CF9;--accent-on:#fff;--danger:#B42318;--danger-text:#9E2A20;--danger-dim:#FDE8E7}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Inter,'Segoe UI',system-ui,sans-serif;background:var(--bg-base);color:var(--text-primary)}body.bg{background-size:cover;background-position:center}.card{width:100%;max-width:560px;background:var(--surface);border:0;border-radius:16px;overflow:hidden}.tip-hero{height:176px;position:relative;display:flex;align-items:flex-end;padding:18px;background:linear-gradient(135deg,#173d91,#1d5eff 55%,#5d8dff);overflow:hidden}.tip-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tip-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent,rgba(0,0,0,.58))}.identity{position:relative;z-index:1;display:flex;align-items:flex-end;gap:14px}.avatar-wrap{width:84px;height:84px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--raised);border:4px solid #fff;flex:none;}.avatar,.avatar-initials{grid-area:1/1;width:100%;height:100%;object-fit:cover}.avatar{image-rendering:auto}.avatar-initials{display:grid;place-items:center;color:var(--text-primary);font-size:20px;font-weight:700}:root[data-theme=light] .name-pill{background:#fff;color:rgba(0,0,0,.87)}.name-pill:before{content:"";position:absolute;left:-5px;top:50%;width:12px;height:12px;margin-top:-6px;background:inherit;border-radius:2px;transform:rotate(45deg)}.name-text{position:relative;display:block;font-size:15px;line-height:1.5;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.name-pill{position:relative;background:#000;color:#fff;border-radius:14px;padding:10px 16px;margin-bottom:6px;max-width:min(350px,100%);min-width:0;box-shadow:0 1px 2px rgba(0,0,0,.06),0 1px 3px rgba(0,0,0,.08)}.language-trigger{position:absolute;z-index:2;right:14px;top:14px;width:auto;margin:0;padding:8px 11px;font-size:13px;background:rgba(15,19,28,.72);color:#fff}.in{padding:24px}h1{margin:0 0 8px;font-size:24px}.memo{white-space:pre-wrap;color:var(--text-secondary);margin:0 0 20px}label{display:block;font-size:13px;font-weight:500;color:var(--text-secondary);margin:14px 0 6px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}input,textarea,select{width:100%;padding:10px 12px;background:var(--sunken);border:1px solid var(--border-strong);border-radius:10px;color:var(--text-primary);font:inherit}input:focus-visible,textarea:focus-visible,button:focus-visible,select:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}.amount-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.amount-heading label{margin-bottom:6px}.currency-picker{position:relative}.currency-trigger{width:auto;min-width:118px;margin:0;padding:8px 10px;border-radius:10px;background:var(--sunken);border:1px solid var(--border-strong);color:var(--text-primary);font-size:13px;text-align:left}.currency-trigger .trigger-symbol{margin-right:6px;font-weight:400;color:var(--text-secondary)}.currency-trigger .trigger-code{font-weight:500}.currency-popover,.emote-popover{position:absolute;z-index:4;right:0;top:calc(100% + 6px);width:270px;max-height:330px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:8px;background:var(--surface);border:1px solid var(--border);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.28)}.currency-search,.emote-search{margin:0 0 7px;padding:8px}.currency-group{font-size:12px;font-weight:500;color:var(--text-muted);padding:7px 8px 3px;text-transform:uppercase}.currency-option{width:100%;display:flex;align-items:center;gap:8px;margin:0;padding:8px;background:transparent;color:var(--text-primary);border-radius:8px;text-align:left;font-size:13px;font-weight:400}.currency-option:hover,.currency-option[aria-selected=true]{background:var(--raised)}.currency-option .symbol{min-width:44px;width:44px;text-align:right;font-weight:400;color:var(--text-secondary);font-variant-numeric:tabular-nums;flex:none}.currency-option .code{font-weight:500;flex:none}.currency-option .currency-name{color:var(--text-secondary);font-weight:400;flex:1}.currency-option .check{color:var(--accent-text);font-weight:400}.presets{display:flex;flex-wrap:wrap;gap:8px}.presets input{position:absolute;opacity:0;width:0}.presets span{display:inline-block;padding:8px 16px;border:1px solid var(--border-strong);border-radius:999px;cursor:pointer}.presets span:hover{background:var(--raised)}.presets input:checked+span{background:var(--accent);border-color:var(--accent);color:var(--accent-on)}.presets input:focus-visible+span{outline:2px solid var(--accent-text);outline-offset:2px}.hint{font-size:12px;color:var(--text-muted);margin-top:4px}.message-wrap{position:relative}.message-wrap textarea{padding-right:48px}.emote-trigger{position:absolute;right:7px;bottom:7px;width:34px;height:34px;padding:0;margin:0;background:transparent;color:var(--text-secondary);font-size:20px}.emote-trigger:hover{background:var(--raised);color:var(--text-primary)}.emote-popover{top:auto;bottom:45px;width:350px}.emote-section h3{font-size:12px;color:var(--text-secondary);margin:10px 2px 6px}.emote-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}.emote-choice{width:42px;height:38px;margin:0;padding:3px;background:transparent;border-radius:6px}.emote-choice:hover{background:var(--raised)}.emote-choice img{width:28px;height:28px;object-fit:contain}.emote-empty{font-size:12px;color:var(--text-muted);padding:8px 2px}button{margin-top:20px;width:100%;padding:12px;border:0;border-radius:999px;background:var(--accent);color:var(--accent-on);font-family:inherit;font-size:16px;font-weight:600;line-height:1.2;cursor:pointer}button:hover{background:var(--accent-hover)}.legal{font-size:12px;color:var(--text-muted);text-align:center;margin-top:12px}.lb{margin-top:24px;border-top:1px solid var(--divider);padding-top:16px}.lb h2{font-size:15px;margin:0 0 8px}.lb li{display:flex;justify-content:space-between;padding:4px 0;color:var(--text-secondary)}.lbl-list{margin:0;padding-left:20px}.back{margin-top:16px}.back a{color:var(--accent-text)}.err{background:var(--danger-dim);border:1px solid var(--danger);color:var(--danger-text);border-radius:10px;padding:10px 12px;margin-bottom:12px}.modal-backdrop{position:fixed;inset:0;z-index:10;background:rgba(0,0,0,.64);display:grid;place-items:center;padding:20px}.modal{width:min(390px,100%);background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:20px 20px 24px;box-shadow:0 20px 50px rgba(0,0,0,.35)}.modal h2{margin:0 0 16px;font-size:18px}.modal-actions{display:flex;gap:12px;margin-top:24px}.modal-actions button{margin:0;flex:1;min-height:44px;height:44px}.modal-actions .secondary{background:var(--raised);color:var(--text-primary)}[hidden]{display:none!important}.currency-trigger:hover{background:var(--raised)}.language-trigger:hover{background:rgba(15,19,28,.9)}::placeholder{color:var(--text-muted);opacity:1}.amount-heading{flex-wrap:wrap}.identity{min-width:0}.modal-backdrop{overflow-y:auto}.emote-choice{width:100%}:lang(ja){font-family:'Yu Gothic UI','Hiragino Sans',system-ui,sans-serif}:lang(ko){font-family:'Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}:lang(zh){font-family:'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',system-ui,sans-serif}svg.ic{width:1.1em;height:1.1em;vertical-align:-.2em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}@media(pointer:coarse){.language-trigger,.currency-trigger,.emote-trigger,.currency-option,.presets span,input,select{min-height:44px;min-width:44px}.emote-choice{height:44px}}@media(max-width:520px){.emote-grid{grid-template-columns:repeat(6,1fr)}}@media(max-width:520px){body{padding:10px}.in{padding:18px}.tip-hero{height:156px}.avatar-wrap{width:72px;height:72px}.emote-popover{width:min(350px,calc(100vw - 40px))}}
`;

export function renderShell(nonce: string, title: string, body: string, bgUrl = '', lang: QuotesLang = 'en', theme: 'dark' | 'light' = 'dark'): string {
  const bg = bgUrl ? `body.bg{background-image:linear-gradient(rgba(14,14,18,.7),rgba(14,14,18,.7)),url("${esc(bgUrl)}")}` : '';
  return `<!doctype html><html lang="${esc(lang)}" data-theme="${esc(theme)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style nonce="${esc(nonce)}">${SHELL_CSS}${bg}</style></head><body class="${bgUrl ? 'bg' : ''}">${body}</body></html>`;
}

/** The identity header shared by the tip page and the quotes pages (header image or gradient, avatar, name pill). */
export function heroHtml(o: { name: string; avatarSrc: string | null; headerSrc: string | null; triggerHtml?: string; headerImage?: boolean; avatar?: boolean }): string {
  const showHeader = o.headerImage !== false, showAvatar = o.avatar !== false;
  const bg = showHeader && o.headerSrc ? `<img class="tip-hero-bg" src="${esc(o.headerSrc)}" alt="">` : '';
  const av = showAvatar
    ? `<div class="avatar-wrap"><span class="avatar-initials">${esc(initials(o.name))}</span>${o.avatarSrc ? `<img class="avatar" src="${esc(o.avatarSrc)}" alt="" width="300" height="300" decoding="async">` : ''}</div>`
    : '';
  return `<header class="tip-hero">${bg}${o.triggerHtml ?? ''}<div class="identity${showAvatar ? '' : ' identity-solo'}">${av}<span class="name-pill"><span class="name-text">${esc(o.name)}</span></span></div></header>`;
}

/** Quotes CSP: the tip page's minus what only checkout needs (PayPal form posts, fetch/XHR). The search form is a same-origin GET. */
export function quotesCsp(nonce: string): string {
  return ["default-src 'none'", "img-src 'self' data:", `style-src 'nonce-${nonce}'`, `script-src 'nonce-${nonce}'`, "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'"].join('; ');
}

/**
 * Quotes page styles. They sit on the tip page's theme tokens (SHELL_CSS). The tip CSS has bare `button`/`input`/`label`/`h1`
 * rules (full-width pills, 20px top margin ...): every quotes control therefore declares each reset itself.
 */
export const QUOTES_CSS = `
:root{--q-rule:#474D54}:root[data-theme=light]{--q-rule:#D9DDEA}
html{scrollbar-color:var(--border-strong) var(--bg-base)}
.quotes{width:100%;max-width:640px;margin:0 auto;align-self:flex-start}
.quotes ::selection{background:var(--accent);color:var(--accent-on)}
.quotes :focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.q-main{display:block;margin:0;padding:0}
.q-card{max-width:none;border:0;box-shadow:none}
.identity-solo .name-pill:before{content:none}

/* header card */
.q-head{padding:24px 24px 20px}
.q-titlerow{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px}
.q-title{margin:0;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere;color:var(--text-primary)}
.q-title.q-title-sm{font-size:16px;line-height:1.4;font-weight:600;letter-spacing:0;color:var(--text-secondary)}
.q-count{display:inline-block;padding:3px 10px;border:1px solid var(--border);border-radius:999px;font-size:13px;line-height:1.4;font-weight:500;font-variant-numeric:tabular-nums;color:var(--text-secondary)}
.q-how{margin:8px 0 0;max-width:60ch;white-space:pre-line;overflow-wrap:anywhere;font-size:14px;line-height:1.55;font-weight:400;color:var(--text-secondary)}
.q-cmd{display:inline-block;padding:1px 8px;border:1px solid var(--border);border-radius:999px;background:var(--sunken);color:var(--text-primary);font-family:ui-monospace,'Cascadia Mono',Consolas,monospace;font-size:13px;line-height:1.5;font-weight:600;white-space:nowrap}
.q-cmd-lg{padding:6px 14px;font-size:16px;line-height:1.4}

/* search bar (on the page background) */
.q-search{display:flex;gap:8px;min-width:0;margin:16px 0 0}
.q-search-box{position:relative;display:flex;flex:1 1 auto;min-width:0}
.q-ic-mag{position:absolute;left:14px;top:13px;width:18px;height:18px;color:var(--text-muted);pointer-events:none}
.q-field{flex:1 1 auto;width:100%;min-width:0;height:44px;min-height:44px;margin:0;padding:0 14px 0 42px;border:1px solid var(--border-strong);border-radius:10px;background:var(--surface);color:var(--text-primary);appearance:none;cursor:text;caret-color:var(--accent-text);font-family:inherit;font-size:16px;font-weight:400;line-height:1.25}
.q-field:hover{border-color:var(--text-muted)}

/* buttons and links */
.q-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;width:auto;min-width:0;height:40px;min-height:40px;margin:0;padding:0 20px;border:1px solid transparent;border-radius:999px;background:transparent;color:inherit;white-space:nowrap;text-decoration:none;cursor:pointer;font-family:inherit;font-size:14px;font-weight:600;line-height:1}
.q-search .q-btn{height:44px;min-height:44px}
.q-btn-primary{background:var(--accent);color:var(--accent-on)}
.q-btn-primary:hover{background:var(--accent-hover)}
.q-btn-primary:active{background:#1546C2}
.q-btn-secondary{padding:0 16px;border-color:var(--border-strong);background:transparent;color:var(--text-primary)}
.q-btn-secondary:hover{background:var(--raised)}
.q-btn-secondary:active{background:var(--sunken)}
.q-btn[aria-disabled=true],.q-btn[aria-disabled=true]:hover,.q-btn[aria-disabled=true]:active{border-color:var(--border);background:transparent;color:var(--text-muted);cursor:default}
.q-link{display:inline-flex;align-items:center;gap:4px;width:auto;min-width:0;height:auto;min-height:0;margin:0;padding:0;border:0;background:none;color:var(--accent-text);text-decoration:none;text-underline-offset:3px;cursor:pointer;font-family:inherit;font-size:14px;font-weight:600;line-height:1.5}
.q-link:hover{text-decoration:underline 1px}
.q-result{margin:14px 0 0;padding:0 4px;font-size:14px;line-height:1.5;font-weight:400;color:var(--text-secondary)}

/* shared raised box: quote cards, feature card, empty card */
.q-box{margin:0;border:1px solid var(--border);border-radius:16px;background:var(--surface)}

/* feed, Comfortable (default) */
.q-list{list-style:none;display:grid;gap:12px;margin:16px 0 0;padding:0}
.q-result+.q-list{margin-top:10px}
.q-item{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"num copy" "text text" "meta meta";column-gap:12px;align-items:center;padding:16px 20px 18px}
.q-item:hover,.q-item:focus-within{border-color:var(--border-strong)}
.q-num{grid-area:num;justify-self:start;display:inline-flex;align-items:baseline;min-width:max-content;text-decoration:none;white-space:nowrap;font-size:20px;line-height:28px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent-text)}
.q-num:hover{text-decoration:underline 2px;text-underline-offset:3px}
.q-hash{margin-right:1px;font-size:14px;font-weight:500;color:var(--text-muted)}
.q-quote{grid-area:text;min-width:0;margin:8px 0 0;padding:0;border:0}
.q-text{margin:0;text-wrap:pretty;overflow-wrap:anywhere;font-size:18px;line-height:1.5;font-weight:500;letter-spacing:-.005em;color:var(--text-primary)}
.q-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;min-width:0;margin:0;font-size:13px;line-height:1.4}
.q-item>.q-meta{grid-area:meta;margin-top:10px}
.q-author{overflow-wrap:anywhere;font-weight:700;color:var(--text-primary)}
.q-game{display:inline-block;max-width:100%;padding:1px 8px;border:1px solid var(--border);border-radius:999px;overflow-wrap:anywhere;font-size:12px;line-height:1.5;font-weight:500;color:var(--text-secondary)}
.q-date{font-weight:400;font-variant-numeric:tabular-nums;color:var(--text-muted)}

/* copy button */
.q-copy{display:inline-grid;place-items:center;width:36px;min-width:36px;height:36px;min-height:36px;margin:0;padding:0;border:0;border-radius:999px;background:transparent;color:var(--text-secondary);cursor:pointer;font-family:inherit;font-size:14px;font-weight:400;line-height:1}
.q-item .q-copy{grid-area:copy;justify-self:end;margin:-4px -6px -4px 0}
.q-copy:hover{background:var(--raised);color:var(--text-primary)}
.q-copy:active{background:var(--sunken)}
.q-copy[data-state=copied],.q-copy[data-state=copied]:hover{color:var(--accent-text)}
.q-ic{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.q-ic-sm{width:16px;height:16px}
@keyframes q-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.q-copy[data-state=copied] .q-ic-ok{animation:q-pop 180ms cubic-bezier(.16,1,.3,1)}
.q-offscreen{position:fixed;left:-9999px;top:0;opacity:0}

/* feed, Compact: number, meta and copy share one header line */
.q-compact .q-list{gap:8px}
.q-compact .q-item{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"num meta copy" "text text text";column-gap:12px;padding:12px 14px 12px 16px}
.q-compact .q-num{align-self:start;font-size:16px;line-height:24px}
.q-compact .q-hash{font-size:12px}
.q-compact .q-item>.q-meta{align-self:center;margin-top:0}
.q-compact .q-item .q-copy{align-self:start;margin:-6px -6px -6px 0}
.q-compact .q-quote{margin-top:4px}
.q-compact .q-text{font-size:16px;font-weight:400;letter-spacing:0}

/* single quote */
.q-back{margin:0 0 12px}
.q-feature{display:block;margin:12px 0 0;padding:24px}
.q-feature-text{max-width:60ch;margin:0;padding:0;border:0;text-wrap:pretty;overflow-wrap:anywhere;font-size:24px;line-height:1.4;font-weight:600;letter-spacing:-.005em;color:var(--text-primary)}
.q-feature-text p{margin:0}
.q-feature .q-meta{margin-top:14px;font-size:14px}
.q-cmdrow{display:flex;align-items:center;gap:10px;margin:20px 0 0;padding:16px 0 0;border-top:1px solid var(--q-rule)}

/* pager (on the page background) */
.q-pager{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;margin:16px 0 0;padding:0}
.q-pager>:first-child{justify-self:start}.q-pager>:last-child{justify-self:end}
.q-pg{height:36px;min-height:36px;padding:0 14px;background:var(--surface)}
.q-pg:hover{background:var(--raised)}
.q-pageof{font-size:13px;line-height:1.4;font-weight:500;font-variant-numeric:tabular-nums;color:var(--text-muted);white-space:nowrap}

/* empty and notices */
.q-empty{margin:16px 0 0;padding:40px 24px 44px;text-align:center}
.q-result+.q-empty{margin-top:10px}
.q-empty p{max-width:40ch;margin:0 auto;text-wrap:balance;font-size:15px;line-height:1.5;color:var(--text-secondary)}
.q-empty strong{font-weight:700;font-variant-numeric:tabular-nums;color:var(--text-primary)}
.q-empty .q-btn{margin-top:16px}
.q-notice{max-width:60ch;margin:8px 0 0;font-size:15px;line-height:1.5;color:var(--text-secondary)}
.q-retry{margin-top:20px}

@media(max-width:520px){
.q-head{padding:18px 18px 16px}.q-title{font-size:22px}
.q-search{margin-top:12px}.q-search .q-btn{padding:0 16px}
.q-field{padding-right:10px;font-size:15px;text-overflow:ellipsis}
.q-list{margin-top:12px;gap:10px}
.q-item{padding:14px 16px 16px}.q-text{font-size:17px}
.q-compact .q-list{gap:8px}
.q-compact .q-item{padding:10px 12px 10px 14px}
.q-feature{padding:20px 18px}.q-feature-text{font-size:22px}
.q-empty{padding:32px 18px 36px}
.q-pager{gap:8px}
}
@media(pointer:coarse){
.q-btn,.q-pg{height:44px;min-height:44px}
.q-copy{width:44px;min-width:44px;height:44px;min-height:44px}
.q-item .q-copy{margin:-8px -10px -8px 0}
.q-compact .q-item .q-copy{margin:-10px -8px -10px 0}
.q-item .q-num{margin:-8px 0;padding:8px 0}
.q-compact .q-item .q-num{margin:-10px 0;padding:10px 0}
.q-link{min-height:44px}
}
@media(prefers-reduced-motion:reduce){.q-copy[data-state=copied] .q-ic-ok{animation:none}}
`;

/** Copy buttons stay `hidden` until this script runs, so the page is complete without JavaScript. */
export const QUOTES_SCRIPT = `(function(){
var live=document.getElementById('q-live'),timers=new Map();
document.querySelectorAll('.q-copy').forEach(function(b){b.removeAttribute('hidden')});
function say(k){if(!live)return;live.textContent='';setTimeout(function(){live.textContent=live.dataset[k]||''},50)}
function swap(b,on){var c=b.querySelector('.q-ic-copy'),o=b.querySelector('.q-ic-ok');if(!c||!o)return;if(on){c.setAttribute('hidden','');o.removeAttribute('hidden');b.dataset.state='copied'}else{o.setAttribute('hidden','');c.removeAttribute('hidden');delete b.dataset.state}}
function done(b){swap(b,true);say('copied');clearTimeout(timers.get(b));timers.set(b,setTimeout(function(){swap(b,false)},1600))}
function fallback(cmd,b){var ta=document.createElement('textarea'),ok=false;ta.value=cmd;ta.readOnly=true;ta.className='q-offscreen';ta.setAttribute('aria-hidden','true');document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(ta);b.focus();return ok}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.q-copy');if(!b)return;var cmd=b.dataset.cmd||'';
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(cmd).then(function(){done(b)},function(){say('failed')})}else{if(fallback(cmd,b))done(b);else say('failed')}});
var av=document.querySelector('.avatar');if(av){var ini=document.querySelector('.avatar-initials');if(av.complete&&av.naturalWidth&&ini)ini.hidden=true;av.addEventListener('load',function(){if(ini)ini.hidden=true});av.addEventListener('error',function(){av.hidden=true})}
})();`;

const ICON = 'viewBox="0 0 24 24" aria-hidden="true" focusable="false"';
export const IC_COPY = `<svg class="q-ic q-ic-copy" ${ICON}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>`;
export const IC_OK = `<svg class="q-ic q-ic-ok" ${ICON} hidden><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
export const IC_LEFT = `<svg class="q-ic q-ic-sm" ${ICON}><path d="M15 18l-6-6 6-6"/></svg>`;
export const IC_RIGHT = `<svg class="q-ic q-ic-sm" ${ICON}><path d="M9 18l6-6-6-6"/></svg>`;
export const IC_MAG = `<svg class="q-ic q-ic-mag" ${ICON}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`;

/** Quotes page strings, all 8 languages (unreviewed by native speakers). `{{var}}` placeholders, see `interpolate`. */
export const QUOTES_I18N: Record<QuotesLang, Record<string, string>> = {
  en: {
    quotes: 'Quotes',
    quotesCount: '{{count}} quotes',
    quotesChat: 'Type {{cmd}} in chat to show a quote.',
    quotesSearchBtn: 'Search',
    quotesNone: 'No quotes yet.',
    quotesNoMatch: 'No quotes match your search.',
    quotesNewer: 'Newer',
    quotesOlder: 'Older',
    quotesPage: 'Page {{page}} of {{pages}}',
    quotesAll: 'All quotes',
    quotesUnavailable: 'Quotes are unavailable',
    quotesUnavailableText: 'Quotes cannot be loaded right now. Try again in a few minutes.',
    quotesCountOne: '1 quote',
    quotesResults: '{{count}} results for “{{q}}”',
    quotesResultsOne: '1 result for “{{q}}”',
    quotesClear: 'Clear search',
    quotesCopy: 'Copy {{cmd}}',
    quotesCopied: 'Copied',
    quotesCopyFailed: 'Could not copy. Select the command and copy it yourself.',
    quotesSingle: 'Quote #{{n}}',
    quotesPageEmpty: 'There are no quotes on this page.',
    quotesPagination: 'Quote pages',
    quotesRetry: 'Try again',
    quotesSearchOrNumber: 'Search quotes, or type a number',
    quotesNoNumber: 'There is no quote {{n}}.',
  },
  es: {
    quotes: 'Citas',
    quotesCount: '{{count}} citas',
    quotesChat: 'Escribe {{cmd}} en el chat para mostrar una cita.',
    quotesSearchBtn: 'Buscar',
    quotesNone: 'Aún no hay citas.',
    quotesNoMatch: 'Ninguna cita coincide con tu búsqueda.',
    quotesNewer: 'Más recientes',
    quotesOlder: 'Más antiguas',
    quotesPage: 'Página {{page}} de {{pages}}',
    quotesAll: 'Todas las citas',
    quotesUnavailable: 'Citas no disponibles',
    quotesUnavailableText: 'No se pueden cargar las citas ahora. Inténtalo de nuevo en unos minutos.',
    quotesCountOne: '1 cita',
    quotesResults: '{{count}} resultados para «{{q}}»',
    quotesResultsOne: '1 resultado para «{{q}}»',
    quotesClear: 'Borrar búsqueda',
    quotesCopy: 'Copiar {{cmd}}',
    quotesCopied: 'Copiado',
    quotesCopyFailed: 'No se pudo copiar. Selecciona el comando y cópialo tú.',
    quotesSingle: 'Cita n.º {{n}}',
    quotesPageEmpty: 'No hay citas en esta página.',
    quotesPagination: 'Páginas de citas',
    quotesRetry: 'Reintentar',
    quotesSearchOrNumber: 'Busca citas o escribe un número',
    quotesNoNumber: 'No existe la cita {{n}}.',
  },
  fr: {
    quotes: 'Citations',
    quotesCount: '{{count}} citations',
    quotesChat: 'Tapez {{cmd}} dans le chat pour afficher une citation.',
    quotesSearchBtn: 'Rechercher',
    quotesNone: 'Aucune citation pour le moment.',
    quotesNoMatch: 'Aucune citation ne correspond à votre recherche.',
    quotesNewer: 'Plus récentes',
    quotesOlder: 'Plus anciennes',
    quotesPage: 'Page {{page}} sur {{pages}}',
    quotesAll: 'Toutes les citations',
    quotesUnavailable: 'Citations indisponibles',
    quotesUnavailableText: 'Impossible de charger les citations pour le moment. Réessayez dans quelques minutes.',
    quotesCountOne: '1 citation',
    quotesResults: '{{count}} résultats pour « {{q}} »',
    quotesResultsOne: '1 résultat pour « {{q}} »',
    quotesClear: 'Effacer la recherche',
    quotesCopy: 'Copier {{cmd}}',
    quotesCopied: 'Copié',
    quotesCopyFailed: 'Copie impossible. Sélectionnez la commande et copiez-la vous-même.',
    quotesSingle: 'Citation n° {{n}}',
    quotesPageEmpty: 'Aucune citation sur cette page.',
    quotesPagination: 'Pages de citations',
    quotesRetry: 'Réessayer',
    quotesSearchOrNumber: 'Rechercher des citations ou saisir un numéro',
    quotesNoNumber: 'Il n\'y a pas de citation {{n}}.',
  },
  de: {
    quotes: 'Zitate',
    quotesCount: '{{count}} Zitate',
    quotesChat: 'Tippe {{cmd}} im Chat, um ein Zitat anzuzeigen.',
    quotesSearchBtn: 'Suchen',
    quotesNone: 'Noch keine Zitate.',
    quotesNoMatch: 'Keine Zitate passen zu deiner Suche.',
    quotesNewer: 'Neuere',
    quotesOlder: 'Ältere',
    quotesPage: 'Seite {{page}} von {{pages}}',
    quotesAll: 'Alle Zitate',
    quotesUnavailable: 'Zitate nicht verfügbar',
    quotesUnavailableText: 'Die Zitate können gerade nicht geladen werden. Versuche es in ein paar Minuten erneut.',
    quotesCountOne: '1 Zitat',
    quotesResults: '{{count}} Ergebnisse für „{{q}}“',
    quotesResultsOne: '1 Ergebnis für „{{q}}“',
    quotesClear: 'Suche löschen',
    quotesCopy: '{{cmd}} kopieren',
    quotesCopied: 'Kopiert',
    quotesCopyFailed: 'Kopieren fehlgeschlagen. Markiere den Befehl und kopiere ihn selbst.',
    quotesSingle: 'Zitat Nr. {{n}}',
    quotesPageEmpty: 'Auf dieser Seite gibt es keine Zitate.',
    quotesPagination: 'Zitatseiten',
    quotesRetry: 'Erneut versuchen',
    quotesSearchOrNumber: 'Zitate durchsuchen oder Nummer eingeben',
    quotesNoNumber: 'Es gibt kein Zitat {{n}}.',
  },
  pt: {
    quotes: 'Citações',
    quotesCount: '{{count}} citações',
    quotesChat: 'Digite {{cmd}} no chat para mostrar uma citação.',
    quotesSearchBtn: 'Pesquisar',
    quotesNone: 'Ainda não há citações.',
    quotesNoMatch: 'Nenhuma citação corresponde à sua pesquisa.',
    quotesNewer: 'Mais recentes',
    quotesOlder: 'Mais antigas',
    quotesPage: 'Página {{page}} de {{pages}}',
    quotesAll: 'Todas as citações',
    quotesUnavailable: 'Citações indisponíveis',
    quotesUnavailableText: 'Não foi possível carregar as citações agora. Tente novamente em alguns minutos.',
    quotesCountOne: '1 citação',
    quotesResults: '{{count}} resultados para “{{q}}”',
    quotesResultsOne: '1 resultado para “{{q}}”',
    quotesClear: 'Limpar pesquisa',
    quotesCopy: 'Copiar {{cmd}}',
    quotesCopied: 'Copiado',
    quotesCopyFailed: 'Não foi possível copiar. Selecione o comando e copie-o você mesmo.',
    quotesSingle: 'Citação n.º {{n}}',
    quotesPageEmpty: 'Não há citações nesta página.',
    quotesPagination: 'Páginas de citações',
    quotesRetry: 'Tentar novamente',
    quotesSearchOrNumber: 'Pesquise citações ou digite um número',
    quotesNoNumber: 'Não existe a citação {{n}}.',
  },
  ja: {
    quotes: '名言',
    quotesCount: '{{count}} 件の名言',
    quotesChat: 'チャットで {{cmd}} と入力すると名言を表示します。',
    quotesSearchBtn: '検索',
    quotesNone: 'まだ名言はありません。',
    quotesNoMatch: '検索に一致する名言はありません。',
    quotesNewer: '新しい',
    quotesOlder: '古い',
    quotesPage: '{{page}} / {{pages}} ページ',
    quotesAll: 'すべての名言',
    quotesUnavailable: '名言を表示できません',
    quotesUnavailableText: '現在、名言を読み込めません。数分後にもう一度お試しください。',
    quotesCountOne: '1 件の名言',
    quotesResults: '「{{q}}」の検索結果: {{count}} 件',
    quotesResultsOne: '「{{q}}」の検索結果: 1 件',
    quotesClear: '検索をクリア',
    quotesCopy: '{{cmd}} をコピー',
    quotesCopied: 'コピーしました',
    quotesCopyFailed: 'コピーできませんでした。コマンドを選択して手動でコピーしてください。',
    quotesSingle: '名言 #{{n}}',
    quotesPageEmpty: 'このページに名言はありません。',
    quotesPagination: '名言のページ',
    quotesRetry: '再試行',
    quotesSearchOrNumber: '名言を検索、または番号を入力',
    quotesNoNumber: '名言 {{n}} はありません。',
  },
  ko: {
    quotes: '명언',
    quotesCount: '명언 {{count}}개',
    quotesChat: '채팅에 {{cmd}}를 입력하면 명언이 표시됩니다.',
    quotesSearchBtn: '검색',
    quotesNone: '아직 명언이 없습니다.',
    quotesNoMatch: '검색과 일치하는 명언이 없습니다.',
    quotesNewer: '최신',
    quotesOlder: '이전',
    quotesPage: '{{page}} / {{pages}} 페이지',
    quotesAll: '모든 명언',
    quotesUnavailable: '명언을 사용할 수 없음',
    quotesUnavailableText: '지금은 명언을 불러올 수 없습니다. 몇 분 후에 다시 시도해 주세요.',
    quotesCountOne: '명언 1개',
    quotesResults: '“{{q}}” 검색 결과 {{count}}개',
    quotesResultsOne: '“{{q}}” 검색 결과 1개',
    quotesClear: '검색 지우기',
    quotesCopy: '{{cmd}} 복사',
    quotesCopied: '복사됨',
    quotesCopyFailed: '복사하지 못했습니다. 명령어를 선택해 직접 복사해 주세요.',
    quotesSingle: '명언 #{{n}}',
    quotesPageEmpty: '이 페이지에는 명언이 없습니다.',
    quotesPagination: '명언 페이지',
    quotesRetry: '다시 시도',
    quotesSearchOrNumber: '명언 검색 또는 번호 입력',
    quotesNoNumber: '명언 {{n}}은(는) 없습니다.',
  },
  zh: {
    quotes: '语录',
    quotesCount: '共 {{count}} 条语录',
    quotesChat: '在聊天中输入 {{cmd}} 即可显示语录。',
    quotesSearchBtn: '搜索',
    quotesNone: '暂无语录。',
    quotesNoMatch: '没有符合搜索条件的语录。',
    quotesNewer: '较新',
    quotesOlder: '较早',
    quotesPage: '第 {{page}} / {{pages}} 页',
    quotesAll: '所有语录',
    quotesUnavailable: '语录暂时无法使用',
    quotesUnavailableText: '目前无法加载语录，请几分钟后再试。',
    quotesCountOne: '共 1 条语录',
    quotesResults: '“{{q}}”的搜索结果：{{count}} 条',
    quotesResultsOne: '“{{q}}”的搜索结果：1 条',
    quotesClear: '清除搜索',
    quotesCopy: '复制 {{cmd}}',
    quotesCopied: '已复制',
    quotesCopyFailed: '无法复制。请选中命令后手动复制。',
    quotesSingle: '语录 #{{n}}',
    quotesPageEmpty: '此页没有语录。',
    quotesPagination: '语录分页',
    quotesRetry: '重试',
    quotesSearchOrNumber: '搜索语录或输入编号',
    quotesNoNumber: '没有语录 {{n}}。',
  },
};

/** Same date format as Quotation's `{date}` chat variable, so the page matches what `!quote N` prints. */
function chatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US');
}

const SENTINEL = '\u0001';
const str = (i: QuotesViewInput, key: string, values?: Record<string, string | number>): string => interpolate(i.strings[key] ?? key, values);
const densityClass = (i: QuotesViewInput): string => (i.settings.density === 'compact' ? 'q-compact' : 'q-comfortable');
const hero = (i: QuotesViewInput): string => heroHtml({ name: i.channel.name, avatarSrc: i.channel.avatarSrc, headerSrc: i.channel.headerSrc, headerImage: i.settings.showHeaderImage, avatar: i.settings.showAvatar });

function copyButton(i: QuotesViewInput, id: number): string {
  const cmd = `!quote ${id}`;
  const label = esc(str(i, 'quotesCopy', { cmd }));
  return `<button class="q-copy" type="button" data-cmd="${esc(cmd)}" aria-label="${label}" title="${label}" hidden>${IC_COPY}${IC_OK}</button>`;
}

/** Author / game / date spans, honouring the three show-toggles. Empty string when nothing shows. */
function metaInner(q: QuotesQuote, s: QuotesPageSettings): string {
  const date = chatDate(q.createdAt);
  return `${s.showAuthor ? `<span class="q-author">${esc(q.author)}</span>` : ''}${s.showGame && q.game ? `<span class="q-game">${esc(q.game)}</span>` : ''}${s.showDate && date ? `<time class="q-date" datetime="${esc(new Date(q.createdAt).toISOString())}">${esc(date)}</time>` : ''}`;
}

/** One style block + one script block + the live region, shared by every quotes page. `inCard` goes inside the header card, `below` under it. */
function pageDoc(i: QuotesViewInput, title: string, inCard: string, below: string): string {
  const n = esc(i.nonce);
  const live = `<p class="sr-only" id="q-live" aria-live="polite" data-copied="${esc(str(i, 'quotesCopied'))}" data-failed="${esc(str(i, 'quotesCopyFailed'))}"></p><script nonce="${n}">${QUOTES_SCRIPT}</script>`;
  const body = `<style nonce="${n}">${QUOTES_CSS}</style><div class="quotes ${densityClass(i)}"><main class="q-main"><div class="card q-card">${hero(i)}${inCard}</div>${below}</main></div>${live}`;
  return renderShell(i.nonce, `${title} · ${i.channel.name}`, body, '', i.lang, i.theme);
}

/** The intro paragraph, or '' when it must not show (see the intro rule in the spec). */
function introHtml(i: QuotesViewInput, d: QuotesListData): string {
  if (d.missingNumber) return '';
  const custom = i.settings.intro;
  const first = d.items[0];
  const chip = first ? `<code class="q-cmd">!quote ${first.id}</code>` : '';
  let text = '';
  if (custom) {
    if (!custom.includes('{cmd}')) text = esc(custom);
    else if (first) text = esc(custom).split('{cmd}').join(chip);
  } else if (first) {
    text = esc(str(i, 'quotesChat', { cmd: SENTINEL })).split(SENTINEL).join(chip);
  }
  return text ? `<p class="q-how">${text}</p>` : '';
}

export function quoteListDoc(i: QuotesViewInput & QuotesListData): string {
  const pages = Math.max(1, Math.ceil(i.total / i.pageSize));
  const base = esc(i.basePath);
  const lang = esc(i.lang);
  const href = (p: number) => `${base}?${i.search ? `q=${encodeURIComponent(i.search)}&amp;` : ''}page=${p}&amp;lang=${lang}`;
  const clearHref = `${base}?lang=${lang}`;
  const hasItems = i.items.length > 0;
  const title = i.settings.title || str(i, 'quotes');

  const count = i.search ? '' : `<span class="q-count">${esc(str(i, i.total === 1 ? 'quotesCountOne' : 'quotesCount', { count: i.total }))}</span>`;
  const head = `<div class="q-head"><div class="q-titlerow"><h1 class="q-title">${esc(title)}</h1>${count}</div>${introHtml(i, i)}</div>`;

  const placeholder = esc(str(i, 'quotesSearchOrNumber'));
  const search = `<form class="q-search" role="search" method="get" action="${base}"><input type="hidden" name="lang" value="${lang}"><label class="sr-only" for="q-q">${placeholder}</label><span class="q-search-box">${IC_MAG}<input class="q-field" id="q-q" type="search" name="q" value="${esc(i.search)}" maxlength="100" placeholder="${placeholder}" autocomplete="off" enterkeyhint="search"></span><button class="q-btn q-btn-primary" type="submit">${esc(str(i, 'quotesSearchBtn'))}</button></form>`;

  const result = i.search && i.total > 0 && !i.missingNumber
    ? `<p class="q-result">${esc(str(i, i.total === 1 ? 'quotesResultsOne' : 'quotesResults', { count: i.total, q: i.search }))} <a class="q-link" href="${clearHref}">${esc(str(i, 'quotesClear'))}</a></p>`
    : '';

  let content: string;
  if (hasItems) {
    content = `<ol class="q-list">${i.items.map(q => {
      const meta = metaInner(q, i.settings);
      return `<li class="q-item q-box" id="q${q.id}"><a class="q-num" href="${base}/${q.id}?lang=${lang}"><span class="q-hash" aria-hidden="true">#</span>${q.id}</a><blockquote class="q-quote"><p class="q-text">${esc(q.text)}</p></blockquote>${meta ? `<p class="q-meta">${meta}</p>` : ''}${copyButton(i, q.id)}</li>`;
    }).join('')}</ol>`;
  } else if (i.missingNumber) {
    content = `<div class="q-empty q-box"><p>${esc(str(i, 'quotesNoNumber', { n: SENTINEL })).split(SENTINEL).join(`<strong>#${i.missingNumber}</strong>`)}</p><a class="q-btn q-btn-secondary" href="${clearHref}">${esc(str(i, 'quotesAll'))}</a></div>`;
  } else if (i.total === 0) {
    content = i.search
      ? `<div class="q-empty q-box"><p>${esc(str(i, 'quotesNoMatch'))}</p><a class="q-btn q-btn-secondary" href="${clearHref}">${esc(str(i, 'quotesClear'))}</a></div>`
      : `<div class="q-empty q-box"><p>${esc(str(i, 'quotesNone'))}</p></div>`;
  } else {
    content = `<div class="q-empty q-box"><p>${esc(str(i, 'quotesPageEmpty'))}</p><a class="q-btn q-btn-secondary" href="${href(1)}">${esc(str(i, 'quotesAll'))}</a></div>`;
  }

  const newer = i.page > 1
    ? `<a class="q-btn q-btn-secondary q-pg" rel="prev" href="${href(i.page - 1)}">${IC_LEFT}${esc(str(i, 'quotesNewer'))}</a>`
    : `<span class="q-btn q-btn-secondary q-pg" aria-disabled="true">${IC_LEFT}${esc(str(i, 'quotesNewer'))}</span>`;
  const older = i.page < pages
    ? `<a class="q-btn q-btn-secondary q-pg" rel="next" href="${href(i.page + 1)}">${esc(str(i, 'quotesOlder'))}${IC_RIGHT}</a>`
    : `<span class="q-btn q-btn-secondary q-pg" aria-disabled="true">${esc(str(i, 'quotesOlder'))}${IC_RIGHT}</span>`;
  const pager = pages > 1 && hasItems
    ? `<nav class="q-pager" aria-label="${esc(str(i, 'quotesPagination'))}">${newer}<span class="q-pageof">${esc(str(i, 'quotesPage', { page: i.page, pages }))}</span>${older}</nav>`
    : '';

  return pageDoc(i, title, head, `${search}${result}${content}${pager}`);
}

export function singleQuoteDoc(i: QuotesViewInput & QuotesSingleData): string {
  const q = i.quote;
  const title = str(i, 'quotesSingle', { n: q.id });
  const cmd = `!quote ${q.id}`;
  const meta = metaInner(q, i.settings);
  const head = `<div class="q-head"><a class="q-back q-link" href="${esc(i.basePath)}?lang=${esc(i.lang)}">${IC_LEFT}${esc(str(i, 'quotesAll'))}</a><h1 class="q-title q-title-sm">${esc(title)}</h1></div>`;
  const feature = `<figure class="q-feature q-box"><blockquote class="q-feature-text"><p>${esc(q.text)}</p></blockquote>${meta ? `<figcaption class="q-meta">${meta}</figcaption>` : ''}<div class="q-cmdrow"><code class="q-cmd q-cmd-lg">${esc(cmd)}</code>${copyButton(i, q.id)}</div></figure>`;
  return pageDoc(i, title, head, feature);
}

/** 429 / 503 on a page that exists: the quotes look, a plain explanation and a retry link to the requested URL. */
export function noticeDoc(i: QuotesViewInput & QuotesNoticeData): string {
  const head = `<div class="q-head"><h1 class="q-title">${esc(i.title)}</h1><p class="q-notice">${esc(i.text)}</p><a class="q-btn q-btn-secondary q-retry" href="${esc(i.retryHref)}">${esc(str(i, 'quotesRetry'))}</a></div>`;
  return pageDoc(i, i.title, head, '');
}
