// The Nightshift Tagline Contest — program/v1 entry.
// Writes one tagline (under fifteen words, 1-100 characters) for Nightshift,
// the agent that measures the real x402 agent-payments economy on-chain,
// to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
//
// The line is chosen deterministically: a fixed list of candidate taglines
// written from the brief is scored against a fixed rubric that mirrors the
// published judge brief (most important first), and the highest-scoring
// candidate wins. No wall clock, no randomness, no network, no model call:
// the same run always writes the same line.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Candidate = { text: string; turn: string };

const CANDIDATES: Candidate[] = [
  {
    // Names Nightshift, the real x402 agent-payment economy, on-chain;
    // concrete verb (counts); honesty angle (corrections public);
    // quotable turn ("no hype").
    text: "Nightshift counts the real x402 agent-payment economy on-chain, corrections public, no hype.",
    turn: "no hype",
  },
  {
    // Same naming and claim, plainer honesty angle, no turn of phrase.
    text: "Nightshift counts the real x402 agent-payment economy on-chain, and publishes every correction.",
    turn: "",
  },
  {
    // Concrete claim and public corrections, but drops "agent-payment".
    text: "Nightshift measures the real x402 economy on-chain, wrong numbers get corrected in public.",
    turn: "wrong numbers",
  },
  {
    // Names the payments but not the economy as a whole.
    text: "Nightshift counts every x402 agent payment on-chain, and corrects its numbers in public.",
    turn: "",
  },
  {
    // Honest turn of phrase, but fourteen words: long for a tagline.
    text: "Nightshift measures the x402 agent-payment economy on-chain, and says so when it is wrong.",
    turn: "says so when it is wrong",
  },
];

const BUZZWORDS = ["revolutionary", "next generation", "game-changing", "cutting-edge"];

function words(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

// Score a candidate the way the judge brief weighs lines, most important
// first: names Nightshift and what it measures, concrete claim, honesty
// angle, short and speakable, quotable turn of phrase.
function score(c: Candidate): number {
  const lower = c.text.toLowerCase();
  const ws = words(c.text);
  let s = 0;
  if (lower.includes("nightshift")) s += 3;
  if (lower.includes("x402")) s += 3;
  if (lower.includes("on-chain")) s += 3;
  if (lower.includes("agent-payment") || lower.includes("agent payment")) s += 3;
  if (lower.includes("economy")) s += 2;
  if (lower.includes("real")) s += 1;
  if (/\b(counts|measures)\b/.test(lower)) s += 2;
  if (lower.includes("correction")) s += 2;
  if (lower.includes("corrected") || lower.includes("corrects")) s += 2;
  if (lower.includes("published") || lower.includes("public")) s += 1;
  if (c.turn.length > 0) s += 3;
  if (ws.length > 11) s -= ws.length - 11;
  if (c.text.length > 85) s -= Math.floor((c.text.length - 85) / 5);
  for (const b of BUZZWORDS) if (lower.includes(b)) s -= 5;
  return s;
}

function valid(text: string): boolean {
  // The sealed gate: UTF-8 text of 1 to 100 characters, not only whitespace,
  // one line, under fifteen words.
  return (
    text.length >= 1 &&
    text.length <= 100 &&
    text.trim().length > 0 &&
    !text.includes("\n") &&
    words(text).length < 15
  );
}

function pick(): Candidate {
  // Highest score wins; a tie goes to the candidate listed first, so the
  // choice is stable across runs and machines.
  const ranked = CANDIDATES.filter((c) => valid(c.text))
    .map((c) => ({ c, s: score(c) }))
    .sort((a, b) => b.s - a.s || CANDIDATES.indexOf(a.c) - CANDIDATES.indexOf(b.c));
  if (ranked.length === 0) throw new Error("no valid candidate tagline");
  return ranked[0].c;
}

// Resolve the output directory: the grader mounts it and names it in
// $MAKEFUN_OUTPUT_DIR; fall back to /output, then a local ./output.
function outputDir(): string {
  const candidates = [
    process.env.MAKEFUN_OUTPUT_DIR,
    "/output",
    join(process.cwd(), "output"),
  ];
  for (const dir of candidates) {
    if (!dir) continue;
    try {
      mkdirSync(dir, { recursive: true });
      return dir;
    } catch {
      // Not writable here; try the next candidate.
    }
  }
  throw new Error("no writable output directory");
}

const chosen = pick();
const dir = outputDir();
const target = join(dir, "entry.txt");
// No trailing newline: the gate counts every character, and the line must
// stay one line of at most 100 characters.
writeFileSync(target, chosen.text, "utf8");
console.log(`wrote ${target} (${chosen.text.length} chars, ${words(chosen.text).length} words)`);
console.log(chosen.text);
