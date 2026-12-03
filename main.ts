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
const POST_URL_PATTERN =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[A-Za-z0-9_]+\/status\/\d+)(?:[?#].*)?$/;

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
  if (!POST_URL_PATTERN.test(url)) {
    throw new Error(
      `POST.json url ${JSON.stringify(url)} is not an X post address ` +
        '(expected https://x.com/<handle>/status/<id> or the same on twitter.com)',
    );
  }
  return raw;
}

function deliverPostFile(botDir: string, outputDir: string): void {
  const contents = readPostAddress(botDir);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'POST.json'), contents);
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
