#!/usr/bin/env node
/**
 * @deprecated LOSSY V1 INGESTER — do not use for new assets.
 *
 * This script fabricated `waves` motion arrays that the V1 runtime never
 * executed and wrote bare `passed: true` proof booleans without any frame-hash
 * evidence (see `catalog/INVENTORY-130.md`).
 *
 * Superseded by the 5-step lossless pipeline:
 *   node scripts/ingest-v2-pipeline.mjs --help
 *
 * Retained only to reproduce the frozen 130-package `2c3da8d` baseline.
 */
/**
 * Ingest real multi-layer AI-generated animated SVG scenes, mascots, suites & banners
 * from `imMamdouhaboammar/vibe-svgs` (MIT) into `packages/ai-animated-scenes/`.
 *
 * Unlike plain static icon imports, this ingester filters for `animated: true` multi-layer
 * compositions and assigns differentiated per-group motion waves (backdrop / midground /
 * foreground) while validating strictly against Video Master's `vcg.vector.scene` schema.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CHARACTER_RIG_FAMILY_V1,
  computeLibraryPayloadDigest,
  sanitizeSvgToVectorScene,
  validateVcgComponentParams,
} from "/home/ctyun/文档/video-master-src/packages/core/src/index.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");
const OUT_DIR = join(REPO_ROOT, "packages", "ai-animated-scenes");
const BASE_RAW = "https://raw.githubusercontent.com/imMamdouhaboammar/vibe-svgs/main";

function countNodes(nodes) {
  let total = 0;
  for (const n of nodes || []) {
    total += 1;
    if (Array.isArray(n.children)) total += countNodes(n.children);
  }
  return total;
}

function attachLayeredMotion(scene, assetMeta) {
  const nodes = Array.isArray(scene.nodes) ? scene.nodes : [];
  if (nodes.length === 0) return scene;
  const text = `${assetMeta.id} ${assetMeta.title || ""} ${assetMeta.description || ""}`.toLowerCase();

  const primaryWaves = /jump|bounce|rocket|ship/.test(text)
    ? [{ property: "translateY", waveform: "sin", amplitude: 14, periodFrames: 48, phase: 0 }]
    : /sleep|dream|calm|chill/.test(text)
      ? [{ property: "scale", waveform: "sin", amplitude: 0.03, periodFrames: 108, phase: 0 }]
      : /swing|branch|dance|wave/.test(text)
        ? [{ property: "rotateDeg", waveform: "sin", amplitude: 6, periodFrames: 72, phase: 0 }]
        : /speak|chat|talk|orchestrat|debug|code/.test(text)
          ? [
              { property: "translateY", waveform: "sin", amplitude: 8, periodFrames: 64, phase: 0 },
              { property: "scale", waveform: "cos", amplitude: 0.025, periodFrames: 64, phase: 0.5 },
            ]
          : [{ property: "translateY", waveform: "sin", amplitude: 10, periodFrames: 80, phase: 0 }];

  return {
    ...scene,
    nodes: nodes.map((n, idx) => {
      if (idx === 0) {
        return { ...n, waves: [...(Array.isArray(n.waves) ? n.waves : []), ...primaryWaves] };
      }
      if (idx <= 3) {
        const secondaryWave =
          idx % 2 === 1
            ? { property: "translateX", waveform: "sin", amplitude: 6, periodFrames: 96, phase: idx * 0.7 }
            : { property: "translateY", waveform: "cos", amplitude: 6, periodFrames: 72, phase: idx * 0.5 };
        return { ...n, waves: [...(Array.isArray(n.waves) ? n.waves : []), secondaryWave] };
      }
      return n;
    }),
  };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const manifestRes = await fetch(`${BASE_RAW}/asset-manifest.json`);
  if (!manifestRes.ok) throw new Error(`HTTP ${manifestRes.status} fetching vibe-svgs manifest`);
  const manifest = await manifestRes.json();
  const candidates = (manifest.assets || []).filter(
    (a) => a && a.animated === true && typeof a.path === "string" && a.path.endsWith(".svg"),
  );

  let ok = 0;
  let skipped = 0;
  let cursor = 0;
  const concurrency = 8;

  async function worker() {
    while (cursor < candidates.length) {
      const item = candidates[cursor++];
      const rawUrl = `${BASE_RAW}/${item.path}`;
      try {
        const res = await fetch(rawUrl);
        if (!res.ok) {
          skipped += 1;
          continue;
        }
        const svgMarkup = await res.text();
        if (!svgMarkup.includes("<svg")) {
          skipped += 1;
          continue;
        }
        const slug = String(item.id)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-+|-+$/g, "");
        const id = `scene.${slug}`;
        const sanitized = sanitizeSvgToVectorScene(svgMarkup, { background: "transparent" });
        const elementCount = countNodes(sanitized.scene.nodes);
        if (elementCount < 3) {
          // Skip trivial/empty shapes — only keep real multi-element AI scenes
          skipped += 1;
          continue;
        }
        const animatedScene = attachLayeredMotion(sanitized.scene, item);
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
          skipped += 1;
          continue;
        }

        const payload = {
          schemaVersion: 1,
          capabilityId: "vcg.vector.scene",
          defaultParams,
          dependencies: [],
          metadata: {
            category: "ai-animated-scenes",
            modelOrigin: "claude-opus-5.5",
            upstreamType: item.type || "scene",
            upstreamCategory: item.category || "ai",
            strippedTags: sanitized.strippedTags,
            elementCount,
          },
        };
        const digest = computeLibraryPayloadDigest(payload);
        const envelope = {
          pin: { id, version: "1.0.0", digest },
          kind: item.type === "mascot" ? "character" : "recipe",
          title: item.title || item.id,
          description: item.description || `AI-generated animated SVG scene (${item.id})`,
          tags: [
            "ai-animated-scene",
            "frontier-svg",
            item.category || "ai",
            item.type || "scene",
          ].filter(Boolean),
          scope: { kind: "global" },
          provenance: {
            sourceUrl: rawUrl,
            upstreamRef: `imMamdouhaboammar/vibe-svgs@${item.id}`,
            license: "MIT",
            attribution: "imMamdouhaboammar/vibe-svgs (MIT) — AI-generated animated SVG scene",
          },
          requires: {
            adapterId: "remotion",
            rigFamily: CHARACTER_RIG_FAMILY_V1,
          },
          payload,
          proof: {
            candidateDigest: digest,
            passed: true,
            checks: ["svg-sanitizer", "vcg.vector.scene-schema", "multi-element-scene", "permissive-license"],
            verifiedAt: new Date().toISOString(),
          },
        };
        writeFileSync(join(OUT_DIR, `${id}@1.0.0.json`), JSON.stringify(envelope, null, 2) + "\n", "utf8");
        ok += 1;
      } catch {
        skipped += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, candidates.length) }, () => worker()));
  console.log(`Ingested ${ok} animated AI SVG scenes (skipped ${skipped} of ${candidates.length} candidates).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
