import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { env } from "../config/env.js";

/**
 * The optional header image of the public quotes page: ONE file in DATA_DIR (`public-header.<ext>`), replaced on
 * upload and removed on delete. The file name is never taken from the client and the type is decided from the
 * leading bytes only (PNG, JPEG, WebP; no SVG/GIF), never from the client's Content-Type or extension.
 */

export const HEADER_MAX_BYTES = 2 * 1024 * 1024;
/** Content types the upload route accepts (a pre-filter; the bytes still have to match). */
export const HEADER_CONTENT_TYPES = ["image/png", "image/jpeg", "image/webp"];

const BASE = "public-header";
const EXT_BY_MIME: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MIME_BY_EXT: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

export interface HeaderImage {
  mime: string;
  data: Buffer;
  /** File mtime in ms: used as the `?v=` cache-buster. */
  version: number;
}

/** Real type from the leading bytes: PNG, JPEG or WebP, else null. */
export function sniffHeaderImage(b: Buffer): string | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

const dir = () => path.resolve(env.DATA_DIR);

async function removeAll(except?: string): Promise<void> {
  for (const ext of Object.values(EXT_BY_MIME)) {
    const name = `${BASE}.${ext}`;
    if (name === except) continue;
    await unlink(path.join(dir(), name)).catch(() => undefined);
  }
}

/** The stored header, or null. Re-checks size and bytes, so a tampered file is never served. */
export async function getHeaderImage(): Promise<HeaderImage | null> {
  for (const ext of Object.keys(MIME_BY_EXT)) {
    const file = path.join(dir(), `${BASE}.${ext}`);
    try {
      const st = await stat(file);
      if (!st.isFile() || st.size > HEADER_MAX_BYTES) continue;
      const data = await readFile(file);
      const mime = sniffHeaderImage(data);
      if (mime && mime === MIME_BY_EXT[ext]) return { mime, data, version: Math.floor(st.mtimeMs) };
    } catch {
      /* not there */
    }
  }
  return null;
}

/** Cheap existence check for the page adapter (stat only): the `?v=` version, or null when no header is set. */
export async function getHeaderVersion(): Promise<number | null> {
  for (const ext of Object.keys(MIME_BY_EXT)) {
    try {
      const st = await stat(path.join(dir(), `${BASE}.${ext}`));
      if (st.isFile() && st.size <= HEADER_MAX_BYTES) return Math.floor(st.mtimeMs);
    } catch {
      /* not there */
    }
  }
  return null;
}

export type SaveResult = { ok: true; version: number } | { ok: false; status: 400 | 413; error: string };

/** Validates by magic bytes and size, then replaces the stored header (temp file, rename over the target, drop other extensions). */
export async function saveHeaderImage(data: Buffer): Promise<SaveResult> {
  if (data.length === 0) return { ok: false, status: 400, error: "The file is empty." };
  if (data.length > HEADER_MAX_BYTES) return { ok: false, status: 413, error: "The image is larger than 2 MB." };
  const mime = sniffHeaderImage(data);
  if (!mime) return { ok: false, status: 400, error: "The file is not a PNG, JPEG or WebP image." };
  await mkdir(dir(), { recursive: true });
  const name = `${BASE}.${EXT_BY_MIME[mime]}`;
  const target = path.join(dir(), name);
  const tmp = path.join(dir(), `.${BASE}.${randomBytes(6).toString("hex")}.tmp`);
  try {
    await writeFile(tmp, data, { mode: 0o600 });
    await rename(tmp, target);
  } catch (err) {
    await unlink(tmp).catch(() => undefined);
    throw err;
  }
  await removeAll(name);
  return { ok: true, version: Math.floor((await stat(target)).mtimeMs) };
}

export async function deleteHeaderImage(): Promise<void> {
  await removeAll();
  // Stray temp files from an interrupted upload.
  for (const f of await readdir(dir()).catch(() => [] as string[])) {
    if (f.startsWith(`.${BASE}.`) && f.endsWith(".tmp")) await unlink(path.join(dir(), f)).catch(() => undefined);
  }
}
