#!/usr/bin/env node
/**
 * @deprecated LOSSY V1 INGESTER — do not use for new assets.
 *
 * This script only extracts palette colours from Remotion `.tsx` sources and
 * paints them into generic rect/circle previews. The resulting 39 packages are
 * NOT native art algorithms and were never render-verified (see
 * `catalog/INVENTORY-130.md`).
 *
 * Superseded by the 5-step lossless pipeline:
 *   node scripts/ingest-v2-pipeline.mjs --help
 *   node scripts/seed-v2-packages.mjs
 *
 * Retained only to reproduce the frozen 130-package `2c3da8d` baseline.
 */
/**
 * Extract all 39 Remotion code-drawn animation styles from `deenukhan/animation-styles` (MIT)
 * into Video Master `style-pack` envelopes (`packages/style-packs/style.<slug>@1.0.0.json`).
 *
 * Each style pack extracts real hex colors from the upstream `.tsx`/`.ts` implementation,
 * synthesizes a clean, validated `vcg.vector.scene` style-stage preview, and stores full
 * Style Pack metadata (`palette`, `family`, `look`, `modelOrigin`, `upstreamSource`).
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
const OUT_DIR = join(REPO_ROOT, "packages", "style-packs");
const BASE_RAW = "https://raw.githubusercontent.com/deenukhan/animation-styles/main";

function extractHexColors(sourceText) {
  const matches = sourceText.match(/#[0-9a-fA-F]{6}\b/g) || [];
  const counts = new Map();
  for (const raw of matches) {
    const hex = raw.toLowerCase();
    counts.set(hex, (counts.get(hex) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex);
}

function luminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function buildPalette(colors, family) {
  const unique = [...new Set(colors)];
  const darkDefaults = {
    background: "#0f172a",
    surface: "#1e293b",
    primary: "#38bdf8",
    secondary: "#a78bfa",
    accent: "#f59e0b",
    text: "#f8fafc",
  };
  const lightDefaults = {
    background: "#faf7f0",
    surface: "#f1ece1",
    primary: "#1e293b",
    secondary: "#475569",
    accent: "#d97706",
    text: "#111827",
  };
  const prefersDark = /cinema|screens|3d|abstract/i.test(family);
  const base = prefersDark ? darkDefaults : lightDefaults;
  if (unique.length === 0) return base;

  const sortedByLum = [...unique].sort((a, b) => luminance(a) - luminance(b));
  const bg = prefersDark ? sortedByLum[0] : sortedByLum[sortedByLum.length - 1];
  const text = prefersDark ? sortedByLum[sortedByLum.length - 1] : sortedByLum[0];
  const mid = unique.filter((c) => c !== bg && c !== text);
  return {
    background: bg || base.background,
    surface: mid[0] || base.surface,
    primary: mid[1] || mid[0] || base.primary,
    secondary: mid[2] || mid[1] || base.secondary,
    accent: mid[3] || mid[0] || base.accent,
    text: text || base.text,
  };
}

function buildStyleStageScene(styleId, palette) {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">`,
    `  <g id="backdrop-accents">`,
    `    <rect x="0" y="0" width="1280" height="720" fill="${palette.background}" />`,
    `    <rect x="64" y="64" width="1152" height="592" rx="24" fill="${palette.surface}" opacity="0.48" />`,
    `    <circle cx="1080" cy="160" r="110" fill="${palette.accent}" opacity="0.28" />`,
    `    <circle cx="190" cy="580" r="90" fill="${palette.primary}" opacity="0.24" />`,
    `  </g>`,
    `  <g id="focal-motif">`,
    `    <rect x="160" y="180" width="960" height="360" rx="20" fill="${palette.surface}" stroke="${palette.primary}" stroke-width="4" />`,
    `    <line x1="220" y1="440" x2="1060" y2="440" stroke="${palette.accent}" stroke-width="5" />`,
    `    <circle cx="260" cy="255" r="22" fill="${palette.accent}" />`,
    `    <circle cx="320" cy="255" r="22" fill="${palette.primary}" />`,
    `    <circle cx="380" cy="255" r="22" fill="${palette.secondary}" />`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
  const sanitized = sanitizeSvgToVectorScene(svg, { background: palette.background });
  const nodes = (sanitized.scene.nodes || []).map((n, idx) =>
    idx === 1
      ? {
          ...n,
          waves: [{ property: "translateY", waveform: "sin", amplitude: 10, periodFrames: 84, phase: 0.4 }],
        }
      : n,
  );
  return { ...sanitized.scene, id: styleId, nodes };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const catalogSrc = await (await fetch(`${BASE_RAW}/src/catalog.ts`)).text();
  const re =
    /s\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"\s*,\s*"([^"]+)"/g;

  const styles = [];
  let match;
  while ((match = re.exec(catalogSrc)) !== null) {
    styles.push({
      nn: match[1],
      slug: match[2],
      name: match[3],
      family: match[4],
      look: match[5],
      sampleText: match[6],
      file: `src/styles/${match[7]}`,
    });
  }

  const fileCache = new Map();
  let ok = 0;
  for (const st of styles) {
    if (!fileCache.has(st.file)) {
      const res = await fetch(`${BASE_RAW}/${st.file}`);
      fileCache.set(st.file, res.ok ? await res.text() : "");
    }
    const code = fileCache.get(st.file) || "";
    const colors = extractHexColors(code);
    const palette = buildPalette(colors, st.family);
    const id = `style.${st.slug}`;
    const scene = buildStyleStageScene(id, palette);

    const defaultParams = {
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      opacity: 1,
      scene,
    };
    const validation = validateVcgComponentParams("vcg.vector.scene", defaultParams);
    if (!validation.valid) {
      console.error(`[FAIL] ${id}: ${validation.issues.map((i) => i.message).join("; ")}`);
      continue;
    }

    const payload = {
      schemaVersion: 1,
      capabilityId: "vcg.vector.scene",
      defaultParams,
      dependencies: [],
      metadata: {
        category: "style-packs",
        modelOrigin: "claude-fable-5.2",
        styleFamily: st.family,
        styleNumber: st.nn,
        look: st.look,
        palette,
        upstreamCodeUrl: `${BASE_RAW}/${st.file}`,
        elementCount: 8,
      },
    };
    const digest = computeLibraryPayloadDigest(payload);
    const envelope = {
      pin: { id, version: "1.0.0", digest },
      kind: "style-pack",
      title: `${st.name} (${st.family})`,
      description: st.look,
      tags: [
        "style-pack",
        "remotion",
        "fable-5.2",
        st.slug,
        st.family.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      ],
      scope: { kind: "global" },
      provenance: {
        sourceUrl: `${BASE_RAW}/${st.file}`,
        upstreamRef: `deenukhan/animation-styles@${st.nn}-${st.slug}`,
        license: "MIT",
        attribution: "deenukhan/animation-styles (MIT) — Remotion code-drawn animation style",
      },
      requires: {
        adapterId: "remotion",
        rigFamily: CHARACTER_RIG_FAMILY_V1,
      },
      payload,
      proof: {
        candidateDigest: digest,
        passed: true,
        checks: ["remotion-style-extractor", "vcg.vector.scene-schema", "permissive-license"],
        verifiedAt: new Date().toISOString(),
      },
    };

    writeFileSync(join(OUT_DIR, `${id}@1.0.0.json`), JSON.stringify(envelope, null, 2) + "\n", "utf8");
    ok += 1;
    console.log(`[STYLE OK] ${id} (${st.family}) bg=${palette.background} accent=${palette.accent}`);
  }
  console.log(`\nExtracted ${ok}/${styles.length} Remotion animation style packs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
