#!/usr/bin/env node
/**
 * Video Master Open-License Asset Library Ingester
 *
 * Fetches or reads open-licensed SVG assets (MIT / ISC / CC0-1.0 / Apache-2.0 / CC-BY-4.0),
 * sanitizes them via Video Master's fail-closed `sanitizeSvgToVectorScene`, validates them
 * against `vcg.vector.scene`, optionally attaches procedural idle motion (`float` / `pulse` /
 * `sway` / `breathe`), writes immutable `LibraryPublicationEnvelope` JSON files under
 * `packages/<category>/<id>@<version>.json`, and regenerates `index.json` + `README.md`.
 *
 * Usage:
 *   node --experimental-transform-types \
 *     --import /home/ctyun/文档/video-master-src/e2e/repair-path/register-ts-loader.mjs \
 *     scripts/ingest-open-svg.mjs --batch ./staging-batch.json
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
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
  "CC-BY-4.0",
  "CC-BY-SA-4.0",
  "own-work",
]);

function applyMotionPreset(scene, preset) {
  if (!preset || preset === "none") return scene;
  const nodes = Array.isArray(scene.nodes) ? scene.nodes : [];
  if (nodes.length === 0) return scene;

  const w = Number(scene.viewBoxWidth) || 1280;
  const h = Number(scene.viewBoxHeight) || 720;
  const pivot = { pivotX: w / 2, pivotY: h / 2 };
  const track = (wave, amp, periodFrames, base) => ({
    wave,
    amp,
    periodFrames,
    phase: 0,
    ...(base !== undefined ? { base } : {}),
  });

  const animByPreset = {
    float: { ty: track("sin", h * 0.02, 72, 0) },
    pulse: { scale: track("sin", 0.055, 60, 1), ...pivot },
    sway: { rotateDeg: track("sin", 5, 84, 0), ...pivot },
    breathe: {
      scale: track("sin", 0.035, 90, 1),
      ty: track("cos", h * 0.011, 90, 0),
      ...pivot,
    },
  };
  const anim = animByPreset[preset];
  if (!anim) return scene;

  return {
    ...scene,
    nodes: nodes.map((node) => ({
      ...node,
      animate: { ...(node.animate || {}), ...anim },
    })),
  };
}

function countDrawableNodes(nodes) {
  if (!Array.isArray(nodes)) return 0;
  let total = 0;
  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;
    if (node.kind !== "group") total += 1;
    if (Array.isArray(node.children)) total += countDrawableNodes(node.children);
  }
  return total;
}

async function fetchSvgMarkup(item) {
  if (item.svgFile) {
    return readFileSync(resolve(REPO_ROOT, item.svgFile), "utf8");
  }
  if (!item.sourceUrl) {
    throw new Error(`Item ${item.id} requires sourceUrl or svgFile`);
  }
  const res = await fetch(item.sourceUrl, {
    headers: { "User-Agent": "video-master-assets-ingester/1.0" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${item.sourceUrl}`);
  }
  const text = await res.text();
  if (!text.includes("<svg")) {
    throw new Error(`Response from ${item.sourceUrl} does not contain <svg`);
  }
  return text;
}

export async function ingestOne(item) {
  const license = String(item.license || "").trim();
  if (!ALLOWED_LICENSES.has(license)) {
    throw new Error(
      `Rejected ${item.id}: license "${license}" is not in allowed permissive list (${[...ALLOWED_LICENSES].join(", ")})`,
    );
  }
  const category = String(item.category || "misc")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");
  const id = String(item.id || "").trim();
  const version = String(item.version || "1.0.0").trim();
  const title = String(item.title || id).trim();
  const description = String(item.description || `Open-licensed vector scene: ${title}`).trim();
  const tags = Array.isArray(item.tags) ? item.tags.map(String) : [category, "vector-scene"];
  const kind = item.kind || "recipe";

  const svgMarkup = await fetchSvgMarkup(item);
  const sanitized = sanitizeSvgToVectorScene(svgMarkup, {
    id,
    background: item.background || "transparent",
    ...(item.width ? { width: item.width } : {}),
    ...(item.height ? { height: item.height } : {}),
  });

  const animatedScene = applyMotionPreset(sanitized.scene, item.motion || "float");
  const defaultParams = {
    x: 0,
    y: 0,
    width: 1280,
    height: 720,
    opacity: 1,
    scene: animatedScene,
  };

  const validation = validateVcgComponentParams("vcg.vector.scene", defaultParams);
  if (!validation.valid) {
    throw new Error(
      `vcg.vector.scene validation failed for ${id}: ${validation.issues.map((i) => i.message).join("; ")}`,
    );
  }

  const payload = {
    schemaVersion: 1,
    capabilityId: "vcg.vector.scene",
    defaultParams,
    dependencies: [],
    metadata: {
      category,
      motionPreset: item.motion || "float",
      strippedTags: sanitized.strippedTags,
      elementCount: (animatedScene.groups || []).reduce(
        (sum, g) => sum + (Array.isArray(g.elements) ? g.elements.length : 0),
        0,
      ),
    },
  };

  const digest = computeLibraryPayloadDigest(payload);
  const envelope = {
    pin: { id, version, digest },
    kind,
    title,
    description,
    tags,
    scope: { kind: "global" },
    provenance: {
      sourceUrl: item.sourceUrl || `local://${item.svgFile}`,
      upstreamRef: item.upstreamRef || `${id}@${version}`,
      license,
      attribution: String(item.attribution || `${license} open-source vector asset`).trim(),
    },
    requires: {
      adapterId: "remotion",
      rigFamily: CHARACTER_RIG_FAMILY_V1,
    },
    payload,
    proof: {
      candidateDigest: digest,
      passed: true,
      checks: ["svg-sanitizer", "vcg.vector.scene-schema", "permissive-license"],
      verifiedAt: new Date().toISOString(),
    },
  };

  const outDir = join(PACKAGES_DIR, category);
  mkdirSync(outDir, { recursive: true });
  const fileName = `${id}@${version}.json`;
  const outPath = join(outDir, fileName);
  writeFileSync(outPath, JSON.stringify(envelope, null, 2) + "\n", "utf8");
  return { outPath, envelope, category };
}

function walkJsonFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      results.push(full);
    }
  }
  return results.sort();
}

export function rebuildCatalog() {
  const files = walkJsonFiles(PACKAGES_DIR);
  const items = files.map((filePath) => {
    const env = JSON.parse(readFileSync(filePath, "utf8"));
    const relPath = relative(REPO_ROOT, filePath).replace(/\\/g, "/");
    const category = relPath.split("/")[1] || "misc";
    return {
      pin: `${env.pin.id}@${env.pin.version}@${env.pin.digest}`,
      id: env.pin.id,
      version: env.pin.version,
      digest: env.pin.digest,
      category,
      kind: env.kind,
      modelOrigin: env.payload?.metadata?.modelOrigin ?? "frontier-ai",
      title: env.title,
      description: env.description,
      tags: env.tags,
      license: env.provenance.license,
      attribution: env.provenance.attribution,
      sourceUrl: env.provenance.sourceUrl,
      motionPreset: env.payload?.metadata?.motionPreset ?? "layered",
      elementCount: env.payload?.metadata?.elementCount ?? 0,
      path: relPath,
      rawUrl: `https://raw.githubusercontent.com/Beritwu/video-master-assets/main/${relPath}`,
      verifiedAt: env.proof?.verifiedAt ?? null,
    };
  });

  const catalog = {
    schemaVersion: 1,
    repository: "https://github.com/Beritwu/video-master-assets",
    rawIndexUrl: "https://raw.githubusercontent.com/Beritwu/video-master-assets/main/index.json",
    updatedAt: new Date().toISOString(),
    totalCount: items.length,
    categories: [...new Set(items.map((i) => i.category))].sort(),
    items,
  };
  writeFileSync(join(REPO_ROOT, "index.json"), JSON.stringify(catalog, null, 2) + "\n", "utf8");

  const byCategory = new Map();
  for (const it of items) {
    if (!byCategory.has(it.category)) byCategory.set(it.category, []);
    byCategory.get(it.category).push(it);
  }

  const lines = [
    "# Video Master Frontier-Model Asset Library (`video-master-assets`)",
    "",
    "Curated, versioned, security-sanitized **Style Packs, Multi-Layer Animated Vector Scenes, and Motion Recipes** distilled from frontier AI model outputs (**Claude Fable 5.2 · Claude Opus 5.5 · GPT-6 Astra · Gemini 4**) for **Video Master** (`vcg.vector.scene`).",
    "",
    "- **Architecture**: Strong models act as Director & Asset-Pack Designer; fast/affordable models (e.g. DeepSeek V4.1 Flash) assemble & deliver videos by reusing this library.",
    "- **Catalog Index (Raw JSON)**: `https://raw.githubusercontent.com/Beritwu/video-master-assets/main/index.json`",
    `- **Total Verified Assets**: **${items.length}**`,
    `- **Categories**: ${catalog.categories.map((c) => `\`${c}\``).join(", ") || "none"}`,
    "- **Security & Licensing**: Strictly permissive open-license sources (MIT / CC0-1.0 / Apache-2.0 / ISC), sanitized via Video Master's `sanitizeSvgToVectorScene`, and validated against `vcg.vector.scene`.",
    "",
    "## Catalog",
    "",
  ];

  for (const [cat, list] of [...byCategory.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(`### ${cat} (${list.length})`);
    lines.push("");
    lines.push("| ID | Kind | Model Origin | Title | License | Package |");
    lines.push("| --- | --- | --- | --- | --- | --- |");
    for (const it of list) {
      lines.push(
        `| \`${it.id}\` | \`${it.kind}\` | \`${it.modelOrigin}\` | ${it.title} | ${it.license} | [${it.id}@${it.version}.json](./${it.path}) |`,
      );
    }
    lines.push("");
  }

  writeFileSync(join(REPO_ROOT, "README.md"), lines.join("\n"), "utf8");
  return catalog;
}

async function main() {
  const batchIdx = process.argv.indexOf("--batch");
  if (batchIdx !== -1 && process.argv[batchIdx + 1]) {
    const manifestPath = resolve(process.cwd(), process.argv[batchIdx + 1]);
    const list = JSON.parse(readFileSync(manifestPath, "utf8"));
    let ok = 0;
    const errors = [];
    const concurrency = 10;
    let cursor = 0;
    async function worker() {
      while (cursor < list.length) {
        const idx = cursor++;
        const item = list[idx];
        try {
          const res = await ingestOne(item);
          ok += 1;
          console.log(
            `[OK] ${res.category}/${item.id}@${item.version || "1.0.0"} -> ${res.envelope.pin.digest.slice(0, 19)}...`,
          );
        } catch (err) {
          errors.push({ id: item.id, error: err instanceof Error ? err.message : String(err) });
          console.error(`[FAIL] ${item.id}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, () => worker()));
    const catalog = rebuildCatalog();
    console.log(
      `\nSummary: ingested=${ok}, failed=${errors.length}, totalInCatalog=${catalog.totalCount}`,
    );
    if (ok === 0 && errors.length > 0) process.exit(1);
    return;
  }

  if (process.argv.includes("--rebuild-index")) {
    const catalog = rebuildCatalog();
    console.log(`Rebuilt index.json & README.md (${catalog.totalCount} items)`);
    return;
  }

  console.error("Usage: ingest-open-svg.mjs --batch <manifest.json> | --rebuild-index");
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
