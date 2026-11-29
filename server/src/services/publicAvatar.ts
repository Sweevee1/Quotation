import { getSetting } from "./settingsService.js";
import { getUserProfile } from "../twitch/helixClient.js";

/**
 * Channel identity for the public quotes page, plus a safe same-origin proxy for the Twitch profile picture
 * (the page's CSP is img-src 'self' data:, so the image cannot be hot-linked). The source URL always comes from
 * Twitch's own API response for the linked channel, never from a request; it is still https-only, host-allowlisted,
 * fetched with redirects refused, a timeout and a size cap, and only served when its bytes really are a raster image.
 */

const ALLOWED_HOST = "static-cdn.jtvnw.net";
const MAX_BYTES = 256 * 1024;
const FETCH_TIMEOUT_MS = 5_000;
const IDENTITY_TTL_MS = 5 * 60_000;
const IMAGE_TTL_MS = 60 * 60_000;
const IMAGE_CACHE_MAX = 4;

export interface ChannelIdentity {
  /** Twitch display name, else the configured channel login, else "Quotes". */
  name: string;
  /** Source image URL on Twitch's CDN, or null (initials only). */
  imageUrl: string | null;
}

let identity: { value: ChannelIdentity; expiresAt: number } | null = null;

/** Cached for 5 minutes, failures included, so page views never hit Twitch (or spam the log) per request. */
export async function getChannelIdentity(): Promise<ChannelIdentity> {
  if (identity && identity.expiresAt > Date.now()) return identity.value;
  const login = ((await getSetting("twitch_channel")) ?? "").trim();
  let value: ChannelIdentity = { name: login || "Quotes", imageUrl: null };
  if (login) {
    const profile = await getUserProfile(login);
    if (profile) value = { name: profile.displayName || login, imageUrl: profile.profileImageUrl || null };
  }
  identity = { value, expiresAt: Date.now() + IDENTITY_TTL_MS };
  return value;
}

export interface ProxiedImage {
  mime: string;
  data: Buffer;
}

const images = new Map<string, { image: ProxiedImage | null; expiresAt: number }>();

/** Real image type from the leading bytes; the upstream Content-Type is never trusted on its own. */
export function sniffImage(b: Buffer): string | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString("latin1"))) return "image/gif";
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

async function download(source: string): Promise<ProxiedImage | null> {
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== ALLOWED_HOST || url.username || url.password || url.port) return null;
  try {
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) return null;
    const declared = (res.headers.get("content-type") ?? "").split(";", 1)[0].trim().toLowerCase();
    if (!/^image\/(png|jpeg|gif|webp)$/.test(declared)) return null;
    if (Number(res.headers.get("content-length") ?? "0") > MAX_BYTES) return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Buffer[] = [];
    let total = 0;
    try {
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel();
          return null;
        }
        chunks.push(Buffer.from(part.value));
      }
    } finally {
      reader.releaseLock();
    }
    const data = Buffer.concat(chunks);
    const mime = sniffImage(data);
    return mime ? { mime, data } : null;
  } catch {
    return null;
  }
}

/** The channel's avatar bytes, or null when there is none (the route then answers the page's identical 404). */
export async function getAvatarImage(): Promise<ProxiedImage | null> {
  const { imageUrl } = await getChannelIdentity();
  if (!imageUrl) return null;
  const cached = images.get(imageUrl);
  if (cached && cached.expiresAt > Date.now()) return cached.image;
  const image = await download(imageUrl);
  images.delete(imageUrl);
  images.set(imageUrl, { image, expiresAt: Date.now() + (image ? IMAGE_TTL_MS : 60_000) });
  while (images.size > IMAGE_CACHE_MAX) {
    const oldest = images.keys().next().value;
    if (oldest === undefined) break;
    images.delete(oldest);
  }
  return image;
}
