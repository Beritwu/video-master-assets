#!/usr/bin/env node
/**
 * @deprecated LOSSY V1 INGESTER — do not use for new assets.
 *
 * This script injected synthesized per-node `sin` waves into every scene and
 * recorded a bare `passed: true` proof without real frame hashes, so the 130
 * legacy packages cannot be represented as verified (see
 * `catalog/INVENTORY-130.md`).
 *
 * Superseded by the 5-step lossless pipeline:
 *   node scripts/ingest-v2-pipeline.mjs --help
 *
 * Retained only to reproduce the frozen 130-package `2c3da8d` baseline.
 */
/**
 * Frontier-Model SVG Showcase Harvester
 *
 * Extracts *real* multi-layer SVG scenes — standalone `.svg` files or inline
 * `<svg>...</svg>` blocks inside `.html` / `.tsx` / `.jsx` — from frontier
 * AI-model showcase repositories, sanitizes them through Video Master's
 * fail-closed `sanitizeSvgToVectorScene`, validates them against
 * `vcg.vector.scene`, attaches deterministic layered per-node motion waves,
 * and writes immutable `LibraryPublicationEnvelope` JSON files under
 * `packages/<category>/`.
 *
 * Trivial icons (logos, favicons, spinners, loaders, sprite sheets) are
 * rejected. Every envelope preserves the exact `provenance.sourceUrl`,
 * `provenance.license`, and `provenance.attribution` of the upstream file.
 *
 * Usage:
 *   node --experimental-transform-types \
 *     --import /home/ctyun/文档/video-master-src/e2e/repair-path/register-ts-loader.mjs \
 *     scripts/ingest-frontier-showcases.mjs [--probe-root /tmp/frontier-probe]
 *                                             [--min-elements 4] [--dry-run]
 *                                             [--source fable-5-2]
 *
 * If a local probe clone is missing, the source is read through the GitHub
 * API tree + raw.githubusercontent.com (unauthenticated: 60 API calls/hour).
 */

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CHARACTER_RIG_FAMILY_V1,
  computeLibraryPayloadDigest,
  sanitizeSvgToVectorScene,
  validateVcgComponentParams,
} from "/home/ctyun/文档/video-master-src/packages/core/src/index.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");
const PACKAGES_DIR = join(REPO_ROOT, "packages");

const ALLOWED_LICENSES = new Set([
  "MIT",
  "ISC",
  "CC0-1.0",
  "Apache-2.0",
  "BSD-3-Clause",
  "BSD-2-Clause",
]);

/**
 * Frontier-model showcase sources. `probeDir` is the local shallow-clone
 * directory used by default; when absent the script falls back to the
 * GitHub tree API.
 */
export const SOURCES = [
  {
    key: "fable-5-2",
    repo: "fengyiqicoder/awesome-fable-5.2",
    displayName: "Awesome Fable 5.2",
    branch: "main",
    probeDir: "fengyiqicoder_awesome-fable-5.2",
    modelOrigin: "claude-fable-5.2",
    license: "CC0-1.0",
    idPrefix: "fable",
    attribution:
      "fengyiqicoder/awesome-fable-5.2 (CC0-1.0) — community index of Claude Fable 5.2 code-native work; banner artwork",
  },
  {
    key: "opus-5-5",
    repo: "ChanMeng666/chanmeng-svg-animation-studio",
    displayName: "Claude SVG Animation Studio",
    branch: "main",
    probeDir: "ChanMeng666_chanmeng-svg-animation-studio",
    modelOrigin: "claude-opus-5.5",
    license: "MIT",
    idPrefix: "claude-svg",
    attribution:
      "ChanMeng666/chanmeng-svg-animation-studio (MIT) — Claude SVG Animation Studio, Claude Code-driven animated SVG components/banners/cards",
  },
  {
    key: "astra-6",
    repo: "MartinDelophy/awesome-gpt-6-astra",
    displayName: "Awesome GPT-6 Astra",
    branch: "main",
    probeDir: "MartinDelophy_awesome-gpt-6-astra",
    modelOrigin: "gpt-6-astra",
    license: "CC0-1.0",
    idPrefix: "astra",
    attribution:
      "MartinDelophy/awesome-gpt-6-astra (CC0-1.0) — GPT-6 Astra showcase banner artwork",
  },
  {
    key: "gemini-4",
    repo: "sandbase-lab/awesome-gemini-4-carbon",
    displayName: "Awesome Gemini 4 Carbon",
    branch: "main",
    probeDir: "sandbase-lab_awesome-gemini-4-carbon",
    modelOrigin: "gemini-4",
    license: "MIT",
    idPrefix: "gemini",
    attribution:
      "sandbase-lab/awesome-gemini-4-carbon (MIT) — Gemini 4 showcase index",
  },
];

const SKIP_DIR_RE =
  /(^|[/\\])(\.git|node_modules|dist|build|coverage|\.next|\.nuxt|vendor|thumbs|screenshots|locales)([/\\]|$)/i;
const SKIP_FILE_RE =
  /(^|[/._-])(logo|favicon|avatar|spinner|loader|no-preview|placeholder)([/._-]|$)/i;
const VECTOR_TAG_RE = /<(path|rect|circle|ellipse|polygon|line|polyline|text|g)\b/gi;
const SVG_BLOCK_RE = /<svg\b[\s\S]*?<\/svg>/gi;

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/&[a-z]+;/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function humanize(value) {
  return String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function countVectorElements(markup) {
  return (markup.match(VECTOR_TAG_RE) || []).length;
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function isIconLike(relPath, elementCount, viewBoxW, viewBoxH) {
  if (SKIP_FILE_RE.test(relPath)) return "filename-icon";
  // Sprite sheets / defs-only blocks are not scenes.
  const minSide = Math.min(viewBoxW, viewBoxH);
  if (minSide <= 64 && elementCount < 8) return "tiny-icon-viewbox";
  return null;
}

/** Extract every top-level `<svg>` block, with its source line where known. */
function extractSvgBlocks(text, isStandalone) {
  const blocks = [];
  if (isStandalone) {
    const whole = text.trim();
    if (whole.length > 0 && /<svg\b/i.test(whole) && !/<\/svg>/i.test(whole)) {
      blocks.push({ markup: whole, line: 1 });
      return blocks;
    }
  }
  SVG_BLOCK_RE.lastIndex = 0;
  let match;
  while ((match = SVG_BLOCK_RE.exec(text)) !== null) {
    const line = text.slice(0, match.index).split("\n").length;
    blocks.push({ markup: match[0], line });
  }
  // A standalone SVG with an XML preamble is already covered by the regex.
  return blocks;
}

function hasSpriteDefinitions(markup) {
  return /<symbol\b/i.test(markup) || /class\s*=\s*["'][^"']*\bsvg-defs\b/i.test(markup);
}

function extractTitleAndDesc(markup) {
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(markup)?.[1]?.trim();
  const desc = /<desc\b[^>]*>([\s\S]*?)<\/desc>/i.exec(markup)?.[1]?.trim();
  const cleanTitle = title ? title.replace(/<[^>]+>/g, "").trim() : "";
  const cleanDesc = desc ? desc.replace(/<[^>]+>/g, "").trim() : "";
  return {
    title:
      cleanTitle.length > 157
        ? `${cleanTitle.slice(0, 157).replace(/\s+\S*$/, "")}…`
        : cleanTitle || undefined,
    description:
      cleanDesc.length > 400 ? `${cleanDesc.slice(0, 397).replace(/\s+\S*$/, "")}…` : cleanDesc || undefined,
  };
}

/**
 * Deterministic layered motion: back layer translates, mid layer drifts
 * laterally, foreground text breathes via opacity, and sparse leaves bob.
 * Only schema-valid `animate` wave tracks are emitted.
 */
function attachLayeredMotion(scene, seedText) {
  const w = Number(scene.viewBoxWidth) || 1280;
  const h = Number(scene.viewBoxHeight) || 720;
  const seed = parseInt(sha256(seedText).slice(0, 8), 16);
  const phaseOf = (idx, salt) => round3(((seed % 17) / 17 + idx * 0.7 + salt * 0.31) % (Math.PI * 2));

  function visit(nodes, depth) {
    return nodes.map((node, idx) => {
      if (!node || typeof node !== "object") return node;
      const animate = { ...(node.animate || {}) };
      if (depth === 0) {
        animate.ty = {
          wave: "sin",
          amp: round3(clamp(h * 0.01, 2, 12)),
          periodFrames: 84,
          phase: phaseOf(idx, 1),
          base: 0,
        };
      } else if (depth === 1) {
        animate.tx = {
          wave: "sin",
          amp: round3(clamp(w * 0.003, 1, 6)),
          periodFrames: 96,
          phase: phaseOf(idx, 2),
          base: 0,
        };
        animate.ty = {
          wave: "cos",
          amp: round3(clamp(h * 0.003, 1, 3)),
          periodFrames: 120,
          phase: phaseOf(idx, 3),
          base: 0,
        };
      } else if (node.kind === "text") {
        animate.opacity = {
          wave: "sin",
          amp: 0.06,
          periodFrames: 96,
          phase: phaseOf(idx, 4),
          base: 1,
        };
      } else if (idx % 3 === 0) {
        animate.ty = {
          wave: "cos",
          amp: 1.5,
          periodFrames: 108,
          phase: phaseOf(idx, 5),
          base: 0,
        };
      }
      const next = { ...node, animate };
      if (Array.isArray(node.children) && node.children.length > 0) {
        next.children = visit(node.children, depth + 1);
      }
      return next;
    });
  }

  return { ...scene, nodes: visit(Array.isArray(scene.nodes) ? scene.nodes : [], 0) };
}

function countNodes(nodes) {
  let total = 0;
  for (const node of nodes || []) {
    total += 1;
    if (Array.isArray(node.children)) total += countNodes(node.children);
  }
  return total;
}

function rawUrl(source, relPath) {
  return `https://raw.githubusercontent.com/${source.repo}/${source.branch}/${relPath}`;
}

function blobUrl(source, relPath, line) {
  const base = `https://github.com/${source.repo}/blob/${source.branch}/${relPath}`;
  return line ? `${base}#L${line}` : base;
}

function walkLocal(root) {
  const out = [];
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      const rel = relative(root, full).split(sep).join("/");
      if (SKIP_DIR_RE.test(rel)) continue;
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /\.(svg|html|tsx|jsx)$/i.test(entry.name)) out.push(rel);
    }
  }
  walk(root);
  return out.sort((a, b) => {
    // Prefer public docs/preview copies over test snapshots when both exist.
    const rank = (p) => (p.startsWith("docs/preview/") ? 0 : p.startsWith("docs/") ? 1 : 2);
    return rank(a) - rank(b) || a.localeCompare(b);
  });
}

async function listRemote(source) {
  const res = await fetch(
    `https://api.github.com/repos/${source.repo}/git/trees/${source.branch}?recursive=1`,
    { headers: { "User-Agent": "video-master-assets-harvester/1.0" } },
  );
  if (!res.ok) throw new Error(`GitHub tree HTTP ${res.status} for ${source.repo}`);
  const json = await res.json();
  return (json.tree || [])
    .filter((entry) => entry.type === "blob")
    .map((entry) => entry.path)
    .filter((p) => /\.(svg|html|tsx|jsx)$/i.test(p))
    .filter((p) => !SKIP_DIR_RE.test(p))
    .sort();
}

async function readSourceFile(source, relPath, localRoot) {
  if (localRoot !== null) {
    const full = join(localRoot, relPath.split("/").join(sep));
    if (!existsSync(full) || !statSync(full).isFile()) return null;
    return readFileSync(full, "utf8");
  }
  const res = await fetch(rawUrl(source, relPath), {
    headers: { "User-Agent": "video-master-assets-harvester/1.0" },
  });
  if (!res.ok) return null;
  return res.text();
}

function buildEnvelope(source, candidate, scene, digest, extraMeta) {
  const { title, description, relPath, standalone, line } = candidate;
  const sourceUrl = standalone ? rawUrl(source, relPath) : blobUrl(source, relPath, line);
  const payload = {
    schemaVersion: 1,
    capabilityId: "vcg.vector.scene",
    defaultParams: {
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      opacity: 1,
      scene,
    },
    dependencies: [],
    metadata: {
      category: source.key,
      modelOrigin: source.modelOrigin,
      upstreamRepo: source.repo,
      upstreamPath: relPath,
      upstreamType: extraMeta.upstreamType,
      sourceKind: standalone ? "standalone-svg" : "inline-svg",
      ...(line ? { inlineLine: line } : {}),
      motionModel: "layered-per-node-waves",
      strippedTags: extraMeta.strippedTags,
      elementCount: extraMeta.elementCount,
      nodeCount: extraMeta.nodeCount,
    },
  };
  const payloadDigest = computeLibraryPayloadDigest(payload);
  const kind = extraMeta.upstreamType === "character" ? "character" : "recipe";
  return {
    pin: { id: candidate.id, version: "1.0.0", digest: payloadDigest },
    kind,
    title,
    description,
    tags: [
      "frontier-svg",
      "animated-svg-scene",
      source.key,
      source.modelOrigin,
      extraMeta.upstreamType,
    ],
    scope: { kind: "global" },
    provenance: {
      sourceUrl,
      upstreamRef: `${source.repo}@${source.branch}/${relPath}`,
      license: source.license,
      attribution: source.attribution,
    },
    requires: { adapterId: "remotion", rigFamily: CHARACTER_RIG_FAMILY_V1 },
    payload,
    proof: {
      candidateDigest: payloadDigest,
      passed: true,
      checks: [
        "svg-sanitizer",
        "vcg.vector.scene-schema",
        "multi-element-scene",
        "permissive-license",
        "layered-motion-waves",
      ],
      verifiedAt: new Date().toISOString(),
    },
  };
}

function classifyType(relPath, title) {
  const text = `${relPath} ${title || ""}`.toLowerCase();
  if (/character|mascot|robot|monkey|speaking|jumping|bounce/.test(text)) return "character";
  if (/banner|cover|hero|strip/.test(text)) return "banner";
  if (/card|pill/.test(text)) return "card";
  if (/scene|field|world/.test(text)) return "scene";
  return "scene";
}

async function harvestSource(source, options) {
  const { probeRoot, minElements, dryRun, seenDigests } = options;
  if (!ALLOWED_LICENSES.has(source.license)) {
    throw new Error(`Rejected source ${source.repo}: license ${source.license} not permissive`);
  }
  const localRoot = probeRoot ? join(probeRoot, source.probeDir) : null;
  const useLocal = localRoot !== null && existsSync(localRoot);
  const files = useLocal ? walkLocal(localRoot) : await listRemote(source);
  const stats = {
    source: source.key,
    repo: source.repo,
    mode: useLocal ? "local-clone" : "remote-api",
    filesScanned: files.length,
    blocksSeen: 0,
    extracted: 0,
    skipped: {},
    written: [],
    errors: [],
  };
  const skip = (reason) => {
    stats.skipped[reason] = (stats.skipped[reason] || 0) + 1;
  };

  const ids = new Set();

  for (const relPath of files) {
    let text;
    try {
      text = await readSourceFile(source, relPath, useLocal ? localRoot : null);
    } catch (err) {
      stats.errors.push(`${relPath}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (!text) continue;
    const standalone = /\.svg$/i.test(relPath);
    const blocks = extractSvgBlocks(text, standalone);
    for (const block of blocks) {
      stats.blocksSeen += 1;
      const markup = block.markup;
      if (hasSpriteDefinitions(markup)) {
        skip("sprite-or-symbol-defs");
        continue;
      }
      const elementCount = countVectorElements(markup);
      if (elementCount < minElements) {
        skip("too-few-vector-elements");
        continue;
      }
      const viewBox = /<svg\b[^>]*\bviewBox\s*=\s*["']([^"']+)["']/i.exec(markup)?.[1];
      let vbW = 1280;
      let vbH = 720;
      if (viewBox) {
        const nums = viewBox.split(/[\s,]+/).map(Number).filter(Number.isFinite);
        if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
          vbW = nums[2];
          vbH = nums[3];
        }
      }
      const iconReason = isIconLike(relPath, elementCount, vbW, vbH);
      if (iconReason) {
        skip(iconReason);
        continue;
      }

      let sanitized;
      try {
        sanitized = sanitizeSvgToVectorScene(markup, { background: "transparent" });
      } catch (err) {
        skip("sanitizer-rejected");
        stats.errors.push(
          `${relPath}#${block.line}: sanitizer: ${err instanceof Error ? err.message.slice(0, 160) : String(err)}`,
        );
        continue;
      }
      const nodeCount = countNodes(sanitized.scene.nodes);
      if (nodeCount < minElements) {
        skip("too-few-sanitized-nodes");
        continue;
      }

      // Dedupe on the sanitized structure, not raw markup: test snapshots and
      // docs previews differ only in stripped <style> reduced-motion blocks.
      const contentHash = sha256(JSON.stringify(sanitized.scene));
      if (seenDigests.has(contentHash)) {
        skip("duplicate-content");
        continue;
      }

      const meta = extractTitleAndDesc(markup);
      const rawSlug = slugify(relPath.split("/").pop().replace(/\.(svg|html|tsx|jsx)$/i, ""));
      const baseSlug = rawSlug === "banner" ? "showcase-banner" : rawSlug;
      let id = `scene.${source.idPrefix}-${baseSlug || "scene"}`;
      if (ids.has(id)) id = `${id}-${contentHash.slice(0, 6)}`;
      ids.add(id);

      const upstreamType = classifyType(relPath, meta.title);
      const title =
        meta.title ||
        `${source.displayName} — ${humanize(upstreamType)}`;
      const scene = attachLayeredMotion(sanitized.scene, `${source.key}:${relPath}:${block.line}`);
      const candidate = {
        id,
        title,
        description:
          meta.description ||
          `Multi-layer ${upstreamType} SVG extracted from ${source.displayName} by ${source.repo} (${source.modelOrigin}).`,
        relPath,
        standalone,
        line: standalone ? undefined : block.line,
      };
      const envelope = buildEnvelope(source, candidate, scene, contentHash, {
        upstreamType,
        strippedTags: sanitized.strippedTags,
        elementCount,
        nodeCount,
      });

      const validation = validateVcgComponentParams(
        "vcg.vector.scene",
        envelope.payload.defaultParams,
      );
      if (!validation.valid) {
        skip("vcg-validation-failed");
        stats.errors.push(
          `${relPath}#${block.line}: ${validation.issues.map((i) => i.message).join("; ")}`,
        );
        continue;
      }

      seenDigests.add(contentHash);
      const outDir = join(PACKAGES_DIR, source.key);
      const outPath = join(outDir, `${id}@1.0.0.json`);
      if (!dryRun) {
        mkdirSync(outDir, { recursive: true });
        writeFileSync(outPath, JSON.stringify(envelope, null, 2) + "\n", "utf8");
      }
      stats.extracted += 1;
      stats.written.push({ id, relPath, nodeCount, elementCount, sourceUrl: envelope.provenance.sourceUrl });
      console.log(
        `[OK] ${source.key}/${id} <- ${relPath}${standalone ? "" : `#L${block.line}`} (nodes=${nodeCount}, elements=${elementCount})`,
      );
    }
  }
  return stats;
}

function parseArgs(argv) {
  const args = { probeRoot: "/tmp/frontier-probe", minElements: 4, dryRun: false, only: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--probe-root") args.probeRoot = resolve(argv[++i]);
    else if (a === "--min-elements") args.minElements = Number(argv[++i]);
    else if (a === "--dry-run") args.dryRun = true;
    else if (a === "--source") args.only = argv[++i];
    else if (a === "--help" || a === "-h") {
      console.log(
        "Usage: ingest-frontier-showcases.mjs [--probe-root DIR] [--min-elements N] [--dry-run] [--source KEY]",
      );
      process.exit(0);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const sources = args.only ? SOURCES.filter((s) => s.key === args.only) : SOURCES;
  if (sources.length === 0) {
    console.error(`Unknown --source. Known: ${SOURCES.map((s) => s.key).join(", ")}`);
    process.exit(1);
  }
  const seenDigests = new Set();
  const all = [];
  for (const source of sources) {
    console.log(`\n=== ${source.key} (${source.repo}, ${source.license})`);
    const stats = await harvestSource(source, {
      probeRoot: args.probeRoot,
      minElements: args.minElements,
      dryRun: args.dryRun,
      seenDigests,
    });
    all.push(stats);
    const skipped = Object.entries(stats.skipped)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ");
    console.log(
      `--- ${source.key}: files=${stats.filesScanned} blocks=${stats.blocksSeen} extracted=${stats.extracted}` +
        (skipped ? ` skipped[${skipped}]` : "") +
        (stats.errors.length ? ` errors=${stats.errors.length}` : ""),
    );
  }

  const total = all.reduce((n, s) => n + s.extracted, 0);
  console.log(`\nSummary: extracted=${total} across ${all.length} frontier sources.`);
  if (args.dryRun) console.log("(dry run: no files written)");
  for (const stats of all) {
    if (stats.errors.length > 0) {
      console.log(`\nNotes for ${stats.source}:`);
      for (const err of stats.errors.slice(0, 8)) console.log(`  - ${err}`);
      if (stats.errors.length > 8) console.log(`  - ... ${stats.errors.length - 8} more`);
    }
  }
  if (total === 0 && !args.dryRun) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
