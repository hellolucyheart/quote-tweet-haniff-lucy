// Entry program for the make.fun bounty "Quote-Tweet HanifF's Post: X Engagement Race"
// (Node 22, standard library only).
//
// Job: copy POST.json from this repository into the output directory, where the
// gate reads it. The entry itself is the X post named in POST.json — a quote of
// HanifF_28's post, posted from the public account @hello_lucyheart with the
// sponsor mention and a make.fun play code in its own text. Nothing this program
// writes about the post is scored; the house reads the post itself.
//
// Before copying, the program validates that POST.json is a JSON object whose
// `url` is a well-formed X post address, so a typo or placeholder can never be
// handed to the grader silently. The copy is byte-for-byte and deterministic:
// the same input always produces the same output file.
//
// Outside the grader, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for
// /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// An X post address: https://x.com/<handle>/status/<digits> (or twitter.com,
// with an optional www./mobile. prefix, or /i/web/status/<digits>), with an
// optional query or fragment after it, which the gate reads past.
//
// The pattern is kept deliberately narrow: any other shape — a profile page,
// a search page, a short link, an http:// address — must never be accepted
// as the entry post, because the gate would then score the wrong object.
const POST_URL_PATTERN =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[A-Za-z0-9_]+\/status\/\d+)(?:[?#].*)?$/;

// Returns true only when `value` is a well-formed X post address. This is the
// single predicate both the parser below and any future caller should use,
// so the definition of "a post address" lives in exactly one place.
function isPostAddress(value: string): boolean {
  return POST_URL_PATTERN.test(value);
}

// Parses a post address into its handle and numeric post id. The /i/web/
// form has no handle in the address, so its handle is reported as null.
// Throws a specific error for every rejected shape, naming the offending
// value, so a typo in POST.json can be diagnosed without guessing.
function parsePostAddress(url: string): { handle: string | null; id: string } {
  if (!isPostAddress(url)) {
    if (!url.startsWith('https://')) {
      throw new Error(
        `POST.json url ${JSON.stringify(url)} must start with https:// ` +
          '(expected https://x.com/<handle>/status/<id>)',
      );
    }
    if (!/^(?:https:\/\/)(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\//.test(url)) {
      throw new Error(
        `POST.json url ${JSON.stringify(url)} is not an x.com or twitter.com address ` +
          '(expected https://x.com/<handle>/status/<id>)',
      );
    }
    if (/\/status\/\d+/.test(url)) {
      throw new Error(
        `POST.json url ${JSON.stringify(url)} has a malformed status segment ` +
          '(expected /status/<digits> after the handle)',
      );
    }
    throw new Error(
      `POST.json url ${JSON.stringify(url)} is not an X post address ` +
        '(expected https://x.com/<handle>/status/<id> or the same on twitter.com)',
    );
  }

  const webStatus = url.match(/\/i\/web\/status\/(\d+)/);
  if (webStatus !== null) {
    return { handle: null, id: webStatus[1] };
  }
  const match = url.match(/\/([A-Za-z0-9_]+)\/status\/(\d+)/);
  // Unreachable when isPostAddress returned true, kept so a future pattern
  // change cannot silently produce an undefined handle or id.
  if (match === null) {
    throw new Error(`POST.json url ${JSON.stringify(url)} could not be parsed as an X post address`);
  }
  return { handle: match[1], id: match[2] };
}

function readPostAddress(botDir: string): string {
  const sourcePath = join(botDir, 'POST.json');
  let raw: string;
  try {
    raw = readFileSync(sourcePath, 'utf8');
  } catch (err) {
    throw new Error(`cannot read POST.json at ${sourcePath}: ${(err as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`POST.json at ${sourcePath} is not valid JSON: ${(err as Error).message}`);
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('POST.json must be a JSON object like {"url": "https://x.com/<handle>/status/<id>"}');
  }

  const url = (parsed as Record<string, unknown>).url;
  if (typeof url !== 'string' || url.length === 0) {
    throw new Error('POST.json must name the post in a string field "url"');
  }
  const { handle, id } = parsePostAddress(url);
  if (handle !== null && handle.length === 0) {
    throw new Error(`POST.json url ${JSON.stringify(url)} has an empty handle`);
  }
  if (id.length === 0) {
    throw new Error(`POST.json url ${JSON.stringify(url)} has an empty post id`);
  }
  return raw;
}

// Copies POST.json byte-for-byte from the repository into the output
// directory, then reads the copy back and compares it byte by byte.
//
// Why byte-identical matters: the gate reads the delivered file, not the
// repository copy. If the copy were re-serialised (different whitespace,
// reordered keys, normalised line endings) it would still parse, but the
// file the grader scores would no longer be the exact file that was
// reviewed and committed — a silent drift between what was checked and
// what is scored. Verifying the copy closes that gap: any truncated write,
// partial flush, or encoding change fails loudly here instead of reaching
// the gate as a subtly different file.
function copyPostFile(botDir: string, outputDir: string): void {
  const sourcePath = join(botDir, 'POST.json');
  const targetPath = join(outputDir, 'POST.json');
  const contents = readPostAddress(botDir);
  const bytes = readFileSync(sourcePath);
  // readPostAddress already returned the same file as text; the byte read
  // above is the authoritative source for the copy, so the text parse and
  // the delivered bytes can never disagree about which file was validated.
  void contents;
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(targetPath, bytes);
  const delivered = readFileSync(targetPath);
  if (!delivered.equals(bytes)) {
    throw new Error(
      `delivered POST.json at ${targetPath} differs from ${sourcePath} ` +
        `(${delivered.length} bytes written, ${bytes.length} bytes expected)`,
    );
  }
}

function deliverPostFile(botDir: string, outputDir: string): void {
  copyPostFile(botDir, outputDir);
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  try {
    deliverPostFile(botDir, outputDir);
  } catch (err) {
    console.error(`main.ts failed: ${(err as Error).message}`);
    process.exit(1);
  }
}

main();
