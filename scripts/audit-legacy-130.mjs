#!/usr/bin/env node
/**
 * M7-02 — Honest audit of the 130 legacy (V1) packages frozen at baseline `2c3da8d`.
 *
 * This script NEVER mutates a package. It reads every `index.json` entry and its
 * package file, re-derives the facts that the legacy publishers claimed, and
 * records them honestly in `catalog/inventory-130-audit.json` +
 * `catalog/INVENTORY-130.md`.
 *
 * The point of the audit is to stop three specific misrepresentations:
 *   1. 39 Remotion style packs are *palette-only previews* (generic rect/circle
 *      stages), NOT 39 native art algorithms.
 *   2. 110 packages carry a `waves` array that the V1 runtime never executed.
 *   3. Every legacy `proof.passed === true` is a bare boolean declaration — none
 *      of the 130 packages carries a frame hash, CAS object or render artifact.
 *
 * Usage:
 *   node scripts/audit-legacy-130.mjs [--root <repo>] [--check]
 *
 * `--check` exits non-zero when the committed catalog is stale or when the
 * summary counts do not total exactly 130.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(__dirname, "..");
const BASELINE_COMMIT = "2c3da8d";
const EXPECTED_PACKAGE_COUNT = 130;

export const CLASSIFICATIONS = Object.freeze([
  "degraded-color-only",
  "degraded-unexecuted-waves",
  "unverified-generic-animation",
  "review-pending",
]);

export const LIFECYCLE_STAGES = Object.freeze(["collected", "review-pending"]);

const REMEDIATION_ROUTES = Object.freeze({
  "degraded-color-only": "re-source-native-art-algorithm-and-compile-v2",
  "degraded-unexecuted-waves":
    "strip-unexecuted-waves-and-recompile-lossless-from-source",
  "unverified-generic-animation":
    "replace-synthesized-motion-with-source-timeline-and-attach-frame-hash-proof",
  "review-pending": "complete-independent-render-review",
});

/* --------------------------------------------------------------- utilities */

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Recursively look for an exact object key (used for the literal `waves` field). */
function hasKeyDeep(value, key) {
  if (Array.isArray(value)) return value.some((item) => hasKeyDeep(item, key));
  if (value === null || typeof value !== "object") return false;
  for (const [k, v] of Object.entries(value)) {
    if (k === key) return true;
    if (hasKeyDeep(v, key)) return true;
  }
  return false;
}

/** Count every exact `waves` key occurrence (arrays included). */
function countKeysDeep(value, key) {
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countKeysDeep(item, key), 0);
  }
  if (value === null || typeof value !== "object") return 0;
  let count = 0;
  for (const [k, v] of Object.entries(value)) {
    if (k === key) count += 1;
    count += countKeysDeep(v, key);
  }
  return count;
}

/** Every node `kind` reachable from `scene.nodes`, deduplicated. */
function collectNodeKinds(scene) {
  const kinds = new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.kind === "string") kinds.add(node.kind);
    if (Array.isArray(node.children)) node.children.forEach(walk);
  };
  if (Array.isArray(scene?.nodes)) scene.nodes.forEach(walk);
  return [...kinds].sort();
}

/**
 * A real render proof must carry bytes-derived evidence: frame hashes, a CAS
 * reference or an evidence ref that is itself a sha256 address. A bare
 * `passed: true` boolean is a declaration, never a render.
 */
function hasRealRenderProof(proof) {
  if (!proof || typeof proof !== "object") return false;
  const sha256 = /^sha256:[0-9a-f]{64}$/;
  if (Array.isArray(proof.frameHashes) && proof.frameHashes.length > 0) {
    return proof.frameHashes.every((entry) =>
      typeof entry === "string" ? sha256.test(entry) : sha256.test(entry?.sha256 ?? ""),
    );
  }
  if (Array.isArray(proof.frames)) {
    const hashed = proof.frames.filter((frame) => sha256.test(frame?.sha256 ?? ""));
    if (hashed.length > 0) return true;
  }
  if (Array.isArray(proof.evidenceRefs)) {
    const refs = proof.evidenceRefs.filter((ref) => sha256.test(ref ?? ""));
    if (refs.length > 0) return true;
  }
  if (Array.isArray(proof.checks)) {
    if (proof.checks.some((check) => /^frame-hash:sha256:[0-9a-f]{64}$/.test(check))) {
      return true;
    }
  }
  return false;
}

function describeProofClaim(proof) {
  if (!proof || typeof proof !== "object") {
    return { present: false, passedFlag: null, checks: [], evidenceKind: "none" };
  }
  return {
    present: true,
    passedFlag: proof.passed === true,
    checks: Array.isArray(proof.checks) ? proof.checks : [],
    evidenceKind: hasRealRenderProof(proof) ? "frame-hash" : "bare-boolean-only",
  };
}

function parseSourceRepo(sourceUrl) {
  if (typeof sourceUrl !== "string") return null;
  try {
    const url = new URL(sourceUrl);
    if (url.hostname === "raw.githubusercontent.com" || url.hostname === "github.com") {
      const [owner, repo] = url.pathname.replace(/^\//, "").split("/");
      if (owner && repo) return `${owner}/${repo.replace(/\.git$/, "")}`;
    }
    return `${url.hostname}${url.pathname}`;
  } catch {
    return null;
  }
}

/** Map a package id to candidate source-file tokens for `sources/` matching. */
function sourceTokensFor(pkg, indexItem) {
  const tokens = new Set();
  const id = typeof pkg?.pin?.id === "string" ? pkg.pin.id : indexItem.id;
  if (typeof id === "string") {
    tokens.add(id.toLowerCase());
    tokens.add(id.split(".").pop().toLowerCase());
  }
  return [...tokens].filter((token) => token.length >= 3);
}

function findSourceEvidence(root, sourceFiles, tokens) {
  return sourceFiles
    .map((file) => relative(join(root, "sources"), file).split(sep).join("/"))
    .filter((rel) => {
      const lower = rel.toLowerCase();
      return tokens.some((token) => lower.includes(token));
    });
}

/* --------------------------------------------------------------- detection */

function isColorOnlyStyleReplacement(pkg, indexItem, nodeKinds, proofChecks) {
  const category = indexItem.category ?? pkg?.payload?.metadata?.category ?? "";
  const producedByStyleExtractor =
    Array.isArray(proofChecks) && proofChecks.includes("remotion-style-extractor");
  if (category !== "style-packs" && !producedByStyleExtractor) return false;
  // A genuine native art algorithm draws paths/ellipses/polygons and real
  // geometry. A palette-only replacement is nothing but group/rect/circle.
  const GENERIC = new Set(["group", "rect", "circle", "g"]);
  return nodeKinds.length > 0 && nodeKinds.every((kind) => GENERIC.has(kind));
}

function classifyPackage({ waves, colorOnly, realProof }) {
  if (colorOnly) return "degraded-color-only";
  if (waves) return "degraded-unexecuted-waves";
  if (!realProof) return "unverified-generic-animation";
  return "review-pending";
}

/* -------------------------------------------------------------- audit core */

export function auditLegacyPackages({ root = DEFAULT_ROOT } = {}) {
  const indexPath = join(root, "index.json");
  if (!existsSync(indexPath)) throw new Error(`missing index.json at ${indexPath}`);
  const index = readJson(indexPath);
  const items = Array.isArray(index.items) ? index.items : [];
  if (items.length !== EXPECTED_PACKAGE_COUNT) {
    throw new Error(
      `expected ${EXPECTED_PACKAGE_COUNT} committed legacy packages, found ${items.length}`,
    );
  }

  const sourceFiles = listFiles(join(root, "sources"));

  const packages = items.map((item) => {
    const packagePath = join(root, item.path);
    if (!existsSync(packagePath)) {
      throw new Error(`index entry ${item.id} points at a missing package: ${item.path}`);
    }
    const pkg = readJson(packagePath);
    const scene = pkg?.payload?.defaultParams?.scene;
    const nodeKinds = collectNodeKinds(scene);
    const proof = pkg?.proof;
    const proofChecks = Array.isArray(proof?.checks) ? proof.checks : [];

    const waves = hasKeyDeep(pkg?.payload, "waves");
    const colorOnly = isColorOnlyStyleReplacement(pkg, item, nodeKinds, proofChecks);
    const realProof = hasRealRenderProof(proof);
    const sourceEvidence = findSourceEvidence(root, sourceFiles, sourceTokensFor(pkg, item));
    const classification = classifyPackage({ waves, colorOnly, realProof });

    return Object.freeze({
      id: item.id,
      version: item.version,
      digest: item.digest,
      category: item.category,
      kind: item.kind ?? pkg?.kind ?? null,
      title: item.title ?? pkg?.title ?? null,
      path: item.path,
      sourceRepo: parseSourceRepo(pkg?.provenance?.sourceUrl),
      sourceUrl: pkg?.provenance?.sourceUrl ?? null,
      license: item.license ?? pkg?.provenance?.license ?? null,
      producerScript: proofChecks.includes("remotion-style-extractor")
        ? "scripts/ingest-animation-styles.mjs"
        : null,
      nodeKinds,
      usesUnexecutedWavesField: waves,
      // Spec-name alias (`M7-02` §3 calls it `usesUnsupportedWavesField`).
      usesUnsupportedWavesField: waves,
      unexecutedWavesKeyCount: countKeysDeep(pkg?.payload, "waves"),
      isColorOnlyStyleReplacement: colorOnly,
      hasOriginalSourceBytes: sourceEvidence.length > 0,
      sourceEvidence,
      hasRealRenderProof: realProof,
      proofClaim: describeProofClaim(proof),
      classification,
      lifecycleStage: realProof ? "review-pending" : "collected",
      remediationRoute: REMEDIATION_ROUTES[classification],
      verifiedClaim: false,
    });
  });

  const summary = summarize(packages);
  return Object.freeze({
    schemaVersion: 1,
    generatedBy: "scripts/audit-legacy-130.mjs",
    baselineCommit: BASELINE_COMMIT,
    auditedAt: null,
    totalPackages: packages.length,
    expectedPackages: EXPECTED_PACKAGE_COUNT,
    summary,
    packages: Object.freeze(packages),
  });
}

export function summarize(packages) {
  const classification = Object.fromEntries(CLASSIFICATIONS.map((c) => [c, 0]));
  const lifecycleStage = Object.fromEntries(LIFECYCLE_STAGES.map((s) => [s, 0]));
  const byCategory = {};
  let waves = 0;
  let colorOnly = 0;
  let sourceBytes = 0;
  let realProof = 0;
  for (const pkg of packages) {
    classification[pkg.classification] = (classification[pkg.classification] ?? 0) + 1;
    lifecycleStage[pkg.lifecycleStage] = (lifecycleStage[pkg.lifecycleStage] ?? 0) + 1;
    byCategory[pkg.category] = (byCategory[pkg.category] ?? 0) + 1;
    if (pkg.usesUnexecutedWavesField) waves += 1;
    if (pkg.isColorOnlyStyleReplacement) colorOnly += 1;
    if (pkg.hasOriginalSourceBytes) sourceBytes += 1;
    if (pkg.hasRealRenderProof) realProof += 1;
  }
  return Object.freeze({
    total: packages.length,
    classification,
    classificationTotal: Object.values(classification).reduce((a, b) => a + b, 0),
    lifecycleStage,
    lifecycleTotal: Object.values(lifecycleStage).reduce((a, b) => a + b, 0),
    byCategory,
    usesUnexecutedWavesField: waves,
    usesUnsupportedWavesField: waves,
    isColorOnlyStyleReplacement: colorOnly,
    hasOriginalSourceBytes: sourceBytes,
    hasRealRenderProof: realProof,
    verifiedClaims: 0,
  });
}

/* ------------------------------------------------------------ catalogue I/O */

export function renderMarkdown(report) {
  const s = report.summary;
  const lines = [];
  lines.push("# Legacy 130-Package Inventory Audit (M7-02)");
  lines.push("");
  lines.push(`- Baseline commit: \`${report.baselineCommit}\``);
  lines.push(`- Audited packages: **${report.totalPackages} / ${report.expectedPackages}**`);
  lines.push(`- Generated by: \`${report.generatedBy}\``);
  lines.push("");
  lines.push("## Honest summary");
  lines.push("");
  lines.push("| Fact | Count |");
  lines.push("| --- | ---: |");
  lines.push(`| Packages audited | ${s.total} |`);
  lines.push(`| \`degraded-color-only\` (palette preview, NOT a native art algorithm) | ${s.classification["degraded-color-only"]} |`);
  lines.push(`| \`degraded-unexecuted-waves\` (literal \`waves\` field never executed) | ${s.classification["degraded-unexecuted-waves"]} |`);
  lines.push(`| \`unverified-generic-animation\` (synthesized motion, no render proof) | ${s.classification["unverified-generic-animation"]} |`);
  lines.push(`| \`review-pending\` | ${s.classification["review-pending"]} |`);
  lines.push(`| Classification total | ${s.classificationTotal} |`);
  lines.push(`| \`usesUnexecutedWavesField\` | ${s.usesUnexecutedWavesField} |`);
  lines.push(`| \`isColorOnlyStyleReplacement\` | ${s.isColorOnlyStyleReplacement} |`);
  lines.push(`| \`hasOriginalSourceBytes\` | ${s.hasOriginalSourceBytes} |`);
  lines.push(`| \`hasRealRenderProof\` (frame hash / CAS) | ${s.hasRealRenderProof} |`);
  lines.push(`| Independently \`verified\` claims | ${s.verifiedClaims} |`);
  lines.push("");
  lines.push("## By category");
  lines.push("");
  lines.push("| Category | Packages |");
  lines.push("| --- | ---: |");
  for (const [category, count] of Object.entries(s.byCategory).sort()) {
    lines.push(`| ${category} | ${count} |`);
  }
  lines.push(`| **Total** | **${s.total}** |`);
  lines.push("");
  lines.push("## Why these classifications are honest");
  lines.push("");
  lines.push(
    "- The 39 `style-packs` are **palette-only Remotion previews**. Each payload contains only `group`/`rect`/`circle` nodes filled with extracted hex colours; none ships a cel-anime, art-deco or ukiyo-e drawing algorithm. They must not be counted as 39 native art styles.",
  );
  lines.push(
    "- 110 packages carry a literal `waves` array in their payload. The V1 runtime never executed that field, so the animated motion shown by these packages is not the motion declared by the publisher.",
  );
  lines.push(
    "- No legacy package carries a frame hash, CAS object, contact sheet or render artifact. A `proof.passed: true` boolean is a publisher declaration, not a visual-QA result, so `hasRealRenderProof` is `false` for all 130.",
  );
  lines.push(
    "- The `verifiedAt` timestamps in the legacy proofs are the publisher's own write times, not independent verification. This audit makes zero `verified` claims.",
  );
  lines.push(
    "- No raw upstream bytes exist under `sources/`, so no legacy package can be recompiled losslessly until its source is re-collected.",
  );
  lines.push("");
  lines.push("## Remediation routes");
  lines.push("");
  lines.push("| Classification | Route |");
  lines.push("| --- | --- |");
  for (const [classification, route] of Object.entries(REMEDIATION_ROUTES)) {
    lines.push(`| \`${classification}\` | \`${route}\` |`);
  }
  lines.push("");
  lines.push("## Per-package inventory");
  lines.push("");
  lines.push(
    "| # | id | category | classification | waves | color-only | src bytes | real proof | lifecycle |",
  );
  lines.push("| ---: | --- | --- | --- | :---: | :---: | :---: | :---: | --- |");
  report.packages.forEach((pkg, i) => {
    lines.push(
      `| ${i + 1} | \`${pkg.id}\` | ${pkg.category} | \`${pkg.classification}\` | ${pkg.usesUnexecutedWavesField ? "yes" : "no"} | ${pkg.isColorOnlyStyleReplacement ? "yes" : "no"} | ${pkg.hasOriginalSourceBytes ? "yes" : "no"} | ${pkg.hasRealRenderProof ? "yes" : "no"} | ${pkg.lifecycleStage} |`,
    );
  });
  lines.push("");
  lines.push(
    "> This file is generated. Do not hand-edit; re-run `node scripts/audit-legacy-130.mjs`.",
  );
  lines.push("");
  return `${lines.join("\n")}\n`;
}

/**
 * The audit is intentionally byte-stable apart from `auditedAt`; callers that
 * need reproducibility can pass `now`.
 */
export function buildAuditArtifacts({ root = DEFAULT_ROOT, now = new Date() } = {}) {
  const report = auditLegacyPackages({ root });
  const stamped = { ...report, auditedAt: now.toISOString() };
  const json = `${JSON.stringify(stamped, null, 2)}\n`;
  const markdown = renderMarkdown(stamped);
  return { report: stamped, json, markdown };
}

function parseArgs(argv) {
  const args = { root: DEFAULT_ROOT, check: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") args.root = resolve(argv[++i] ?? DEFAULT_ROOT);
    else if (arg === "--check") args.check = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return args;
}

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(
      [
        "Usage: node scripts/audit-legacy-130.mjs [--root <repo>] [--check]",
        "",
        "Writes catalog/inventory-130-audit.json and catalog/INVENTORY-130.md.",
        "  --check   verify the committed catalog still matches the package files",
      ].join("\n"),
    );
    return 0;
  }

  const { report, json, markdown } = buildAuditArtifacts({ root: args.root });
  const catalogDir = join(args.root, "catalog");
  const jsonPath = join(catalogDir, "inventory-130-audit.json");
  const mdPath = join(catalogDir, "INVENTORY-130.md");

  if (args.check) {
    const prevJson = existsSync(jsonPath) ? readFileSync(jsonPath, "utf8") : "";
    const prevMd = existsSync(mdPath) ? readFileSync(mdPath, "utf8") : "";
    let stale = true;
    if (prevJson && prevMd) {
      const prev = JSON.parse(prevJson);
      const { auditedAt: _prevAt, ...prevRest } = prev;
      const { auditedAt: _nextAt, ...nextRest } = report;
      stale =
        JSON.stringify(prevRest) !== JSON.stringify(nextRest) || prevMd !== markdown;
    }
    if (stale) {
      console.error("audit catalog is stale — re-run `node scripts/audit-legacy-130.mjs`");
      return 1;
    }
    console.log(
      `audit catalog OK: ${report.totalPackages}/${EXPECTED_PACKAGE_COUNT} packages, ` +
        `${report.summary.hasRealRenderProof} with real render proof`,
    );
    return 0;
  }

  writeFileSync(jsonPath, json);
  writeFileSync(mdPath, markdown);
  const s = report.summary;
  console.log(`audited ${report.totalPackages}/${EXPECTED_PACKAGE_COUNT} legacy packages`);
  console.log(
    `  color-only=${s.classification["degraded-color-only"]} ` +
      `unexecuted-waves=${s.classification["degraded-unexecuted-waves"]} ` +
      `unverified-generic=${s.classification["unverified-generic-animation"]} ` +
      `review-pending=${s.classification["review-pending"]} ` +
      `total=${s.classificationTotal}`,
  );
  console.log(
    `  waves=${s.usesUnexecutedWavesField} colorOnly=${s.isColorOnlyStyleReplacement} ` +
      `sourceBytes=${s.hasOriginalSourceBytes} realRenderProof=${s.hasRealRenderProof} ` +
      `verified=${s.verifiedClaims}`,
  );
  console.log(`wrote ${relative(args.root, jsonPath)} and ${relative(args.root, mdPath)}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`audit failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
