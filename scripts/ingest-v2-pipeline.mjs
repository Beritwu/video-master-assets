#!/usr/bin/env node
/**
 * M7-02 — the V2 lossless ingest pipeline (`VM-REQ-ASSET-COMPILER-001` §8).
 *
 * Replaces the lossy legacy scrapers with five explicit, fail-closed steps:
 *
 *   Step 1  License & origin-tier gate
 *           MIT / Apache-2.0 / CC0-1.0 / ISC only; honest
 *           `originTier`; a fixed commit/upstream ref is mandatory.
 *
 *   Step 2  Lossless routing
 *           SVG is preserved byte-for-byte. `<script>`, inline event handlers
 *           and any literal `waves` field are rejected. `<style>@keyframes</style>`
 *           is extracted as a capability; unsupported SMIL/filter/foreignObject
 *           features become explicit capability gaps. NO motion is ever
 *           synthesized — in particular no generic `sin` bobbing is injected.
 *           Code components pass a static security gate (`Math.random`,
 *           `Date.now`, `fetch`, `eval`, `Function`, `WebSocket`, dynamic
 *           `import()`, `process`, `require` are all rejected).
 *
 *   Step 3  Parameter-slot & `selectionMeta` validation
 *           Mirrors `@motion/core`'s closed `LibrarySelectionMeta` schema,
 *           including the fail-closed rejection of boilerplate summaries such
 *           as "Community SVG".
 *
 *   Step 4  Honest lifecycle staging
 *           Without frame-hash evidence the package is `compiled` /
 *           `unverified`. It NEVER fabricates `passed: true`.
 *
 *   Step 5  Deterministic digest & immutable publication
 *           Canonical JSON (lexicographic keys) → `sha256:<64hex>` over the
 *           immutable payload; refuses to overwrite a different digest and
 *           updates `catalog/v2-index.json`.
 *
 * Zero external dependencies; Node 22 ESM only.
 *
 * Usage:
 *   node scripts/ingest-v2-pipeline.mjs --help
 *   node scripts/ingest-v2-pipeline.mjs --candidate ./staging/candidate.json
 *   node scripts/ingest-v2-pipeline.mjs --candidate ./staging/candidate.json --dry-run
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = resolve(__dirname, "..");

export const PIPELINE_VERSION = "2.0.0";

/* --------------------------------------------------------------- constants */

export const ALLOWED_LICENSES = Object.freeze(["MIT", "Apache-2.0", "CC0-1.0", "ISC"]);
export const ORIGIN_TIERS = Object.freeze(["community-verified", "frontier-distilled"]);

export const LIBRARY_V2_KINDS = Object.freeze([
  "recipe",
  "style-pack",
  "media",
  "character",
  "action",
  "environment",
  "component",
  "effect",
  "audio",
  "skill",
  "motion",
  "static-asset",
]);

/** Where each V2 kind is published inside the 9-category layout. */
export const KIND_DIRECTORIES = Object.freeze({
  recipe: "recipes",
  "style-pack": "styles",
  media: "effects",
  character: "characters",
  action: "actions",
  environment: "environments",
  component: "components",
  effect: "effects",
  audio: "audio",
  skill: "skills",
  motion: "actions",
  "static-asset": "components",
});

/** Static security gate for code components (`auditCodeComponentSource`). */
export const FORBIDDEN_CODE_APIS = Object.freeze([
  { api: "Math.random", pattern: /\bMath\s*\.\s*random\s*\(/g },
  { api: "Date.now", pattern: /\bDate\s*\.\s*now\s*\(/g },
  { api: "fetch", pattern: /(?<![.\w$])fetch\s*\(/g },
  { api: "eval", pattern: /(?<![.\w$])eval\s*\(/g },
  { api: "Function", pattern: /\bnew\s+Function\b|\bFunction\s*\(/g },
  { api: "WebSocket", pattern: /\bWebSocket\b/g },
  { api: "dynamic import()", pattern: /(?<![.\w$])import\s*\(/g },
  { api: "process", pattern: /\bprocess\s*\./g },
  { api: "require", pattern: /(?<![.\w$])require\s*\(/g },
]);

/** SVG features that cannot be compiled losslessly yet → explicit gap. */
const SVG_CAPABILITY_GAPS = Object.freeze([
  { gap: "smil-animation", pattern: /<(animate|animateTransform|animateMotion|set)\b/i },
  { gap: "svg-filter", pattern: /<filter\b/i },
  { gap: "foreign-object", pattern: /<foreignObject\b/i },
  { gap: "external-reference", pattern: /\b(?:xlink:)?href\s*=\s*["']https?:/i },
  { gap: "embedded-raster", pattern: /\b(?:xlink:)?href\s*=\s*["']data:image\//i },
]);

const FLOATING_REFS = new Set(["main", "master", "head", "latest", "dev", "develop", "trunk"]);

const SELECTION_META_KEYS = Object.freeze([
  "intentSummary",
  "domains",
  "supportedAspects",
  "recommendedFrames",
  "capacity",
  "tempo",
  "negativeUseCases",
  "originTier",
]);

const SELECTION_CAPACITY_KEYS = Object.freeze([
  "textSlots",
  "maxHeadlineChars",
  "maxDataItems",
  "acceptsMediaSlot",
]);

const SELECTION_ASPECTS = Object.freeze(["16:9", "9:16", "1:1"]);
const SELECTION_TEMPOS = Object.freeze(["measured", "balanced", "snappy"]);

const BOILERPLATE_INTENT_SUMMARIES = new Set([
  "community svg",
  "community svg asset",
  "svg",
  "asset",
  "template",
  "placeholder",
  "n/a",
  "none",
  "todo",
]);

/* --------------------------------------------------------------- utilities */

/** Deterministic canonical JSON: lexicographic object keys, ordered arrays. */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
}

/** `sha256:<64hex>` over the canonical immutable payload. */
export function computePayloadDigest(payload) {
  return `sha256:${createHash("sha256").update(canonicalJson(payload)).digest("hex")}`;
}

export const SHA256_PATTERN = /^sha256:[0-9a-f]{64}$/;

function issue(code, path, message) {
  return Object.freeze({ code, path, message });
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeInteger(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isFixedRef(ref) {
  if (typeof ref !== "string" || ref.length === 0) return false;
  const withoutFragment = ref.split("#")[0];
  const at = withoutFragment.lastIndexOf("@");
  if (at < 0) return false;
  const tail = withoutFragment.slice(at + 1).trim().toLowerCase();
  if (tail.length === 0 || FLOATING_REFS.has(tail)) return false;
  // A full or abbreviated commit, a tag, or a semver-ish fixed ref.
  return /^[0-9a-f]{7,40}$/.test(tail) || /^v?\d+(\.\d+)*([\w.+-]*)$/.test(tail) ||
    /^[a-z0-9][\w.-]*\d[\w.-]*$/.test(tail);
}

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

/* ------------------------------------------------------- Step 1: license gate */

/**
 * Step 1 — license allowlist, honest origin tier and fixed upstream ref.
 *
 * @returns {{ok:boolean, issues:object[], facts:object}}
 */
export function runStep1LicenseGate(candidate) {
  const issues = [];
  const license = candidate?.license;
  const originTier = candidate?.originTier;
  const upstreamRef = candidate?.upstreamRef;
  const commit = candidate?.commit;

  if (typeof license !== "string" || !ALLOWED_LICENSES.includes(license)) {
    issues.push(
      issue(
        "LICENSE_NOT_ALLOWED",
        "license",
        `license must be one of ${ALLOWED_LICENSES.join(", ")}; got ${JSON.stringify(license)}`,
      ),
    );
  }
  if (typeof originTier !== "string" || !ORIGIN_TIERS.includes(originTier)) {
    issues.push(
      issue(
        "ORIGIN_TIER_INVALID",
        "originTier",
        `originTier must be one of ${ORIGIN_TIERS.join(", ")}; got ${JSON.stringify(originTier)}`,
      ),
    );
  }
  if (typeof candidate?.sourceRepo !== "string" || candidate.sourceRepo.trim() === "") {
    issues.push(issue("SOURCE_REPO_MISSING", "sourceRepo", "sourceRepo is required"));
  }
  if (typeof upstreamRef !== "string" || upstreamRef.trim() === "") {
    issues.push(issue("UPSTREAM_REF_MISSING", "upstreamRef", "upstreamRef is required"));
  } else if (!isFixedRef(upstreamRef) && !(typeof commit === "string" && /^[0-9a-f]{7,40}$/.test(commit))) {
    issues.push(
      issue(
        "UPSTREAM_REF_NOT_PINNED",
        "upstreamRef",
        `upstreamRef must point at a fixed commit/tag (not a floating branch): ${JSON.stringify(upstreamRef)}`,
      ),
    );
  }
  if (commit !== undefined && !(typeof commit === "string" && /^[0-9a-f]{7,40}$/.test(commit))) {
    issues.push(
      issue("COMMIT_INVALID", "commit", "commit must be a 7–40 character lowercase hex SHA"),
    );
  }

  return Object.freeze({
    step: 1,
    name: "license-and-origin",
    ok: issues.length === 0,
    issues: Object.freeze(issues),
    facts: Object.freeze({
      license: license ?? null,
      originTier: originTier ?? null,
      sourceRepo: candidate?.sourceRepo ?? null,
      upstreamRef: upstreamRef ?? null,
      commit: commit ?? null,
    }),
  });
}

/* -------------------------------------------------- Step 2: lossless routing */

/** Extract every `@keyframes <name>` declared inside `<style>` blocks. */
export function extractCssKeyframes(svg) {
  const names = [];
  const blocks = [...svg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  for (const block of blocks) {
    for (const match of block.matchAll(/@keyframes\s+([A-Za-z_][\w-]*)/g)) {
      if (!names.includes(match[1])) names.push(match[1]);
    }
  }
  return names;
}

function detectSvgViolations(svg) {
  const violations = [];
  if (/<script\b/i.test(svg)) {
    violations.push(issue("SVG_SCRIPT_FORBIDDEN", "source", "SVG may not contain <script>"));
  }
  for (const match of svg.matchAll(/\son[a-z]+\s*=/gi)) {
    violations.push(
      issue(
        "SVG_EVENT_HANDLER_FORBIDDEN",
        "source",
        `SVG inline event handler is forbidden (line ${lineAt(svg, match.index ?? 0)})`,
      ),
    );
  }
  if (/javascript\s*:/i.test(svg)) {
    violations.push(
      issue("SVG_JAVASCRIPT_URI_FORBIDDEN", "source", "SVG may not contain a javascript: URI"),
    );
  }
  // The lossy V1 field. A literal `waves` token is never silently blessed.
  const wavesMatch = /["']?waves["']?\s*[:=]/i.exec(svg) ?? /\bwaves\b/i.exec(svg);
  if (wavesMatch) {
    violations.push(
      issue(
        "SVG_WAVES_FORBIDDEN",
        "source",
        `SVG may not carry a waves field/attribute (line ${lineAt(svg, wavesMatch.index ?? 0)})`,
      ),
    );
  }
  return violations;
}

/**
 * Static security gate for code components (`auditCodeComponentSource`).
 *
 * @returns {{ok:boolean, violations:object[]}}
 */
export function auditCodeComponentSource(source) {
  const violations = [];
  for (const { api, pattern } of FORBIDDEN_CODE_APIS) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      violations.push(
        issue(
          "CODE_FORBIDDEN_API",
          "source",
          `forbidden API ${JSON.stringify(api)} at line ${lineAt(source, match.index ?? 0)}`,
        ),
      );
    }
  }
  return Object.freeze({
    ok: violations.length === 0,
    violations: Object.freeze(violations),
  });
}

/**
 * Step 2 — route SVG/CSS or code components losslessly.
 *
 * The SVG branch preserves the source text exactly. It never synthesizes
 * motion: there is no `sin`, no `animate` node, no injected `waves`.
 *
 * @returns {{ok:boolean, step:number, route:string|null, issues:object[],
 *            capabilityGaps:string[], capabilities:object, content:object|null,
 *            injectedMotion:boolean}}
 */
export function runStep2LosslessRouting(candidate) {
  const issues = [];
  const source = candidate?.source;
  const base = {
    step: 2,
    name: "lossless-routing",
    route: null,
    capabilityGaps: [],
    capabilities: {},
    content: null,
    injectedMotion: false,
  };

  if (!isPlainObject(source)) {
    return Object.freeze({
      ...base,
      ok: false,
      issues: Object.freeze([issue("SOURCE_MISSING", "source", "candidate.source is required")]),
    });
  }

  if (source.type === "authored") {
    if (!isPlainObject(candidate.content)) {
      return Object.freeze({
        ...base,
        ok: false,
        issues: Object.freeze([
          issue("AUTHORED_CONTENT_MISSING", "content", "authored candidates must provide content"),
        ]),
      });
    }
    return Object.freeze({
      ...base,
      ok: true,
      route: "authored",
      content: candidate.content,
      issues: Object.freeze([]),
    });
  }

  if (source.type === "code") {
    const code = typeof source.content === "string" ? source.content : "";
    if (code.trim() === "") {
      return Object.freeze({
        ...base,
        route: "code",
        ok: false,
        issues: Object.freeze([issue("SOURCE_EMPTY", "source.content", "code source is empty")]),
      });
    }
    const audit = auditCodeComponentSource(code);
    if (!audit.ok) {
      return Object.freeze({
        ...base,
        route: "code",
        ok: false,
        issues: audit.violations,
      });
    }
    const content = {
      kind: "code-component",
      language: typeof source.language === "string" ? source.language : "tsx",
      source: code,
      byteLength: Buffer.byteLength(code, "utf8"),
      capabilities: { staticSecurityAudit: "passed", forbiddenApisFound: [] },
      gaps: [],
    };
    return Object.freeze({
      ...base,
      ok: true,
      route: "code",
      content,
      capabilities: content.capabilities,
      issues: Object.freeze([]),
    });
  }

  const svg =
    source.type === "svg"
      ? source.content
      : typeof source.content === "string" && /<svg[\s>]/i.test(source.content)
        ? source.content
        : null;
  if (typeof svg !== "string" || svg.trim() === "") {
    return Object.freeze({
      ...base,
      ok: false,
      issues: Object.freeze([
        issue(
          "UNSUPPORTED_SOURCE_TYPE",
          "source.type",
          `expected "svg", "code" or "authored"; got ${JSON.stringify(source.type)}`,
        ),
      ]),
    });
  }

  const violations = detectSvgViolations(svg);
  if (violations.length > 0) {
    return Object.freeze({
      ...base,
      route: "svg",
      ok: false,
      issues: Object.freeze(violations),
    });
  }

  const gaps = SVG_CAPABILITY_GAPS.filter(({ pattern }) => pattern.test(svg)).map(({ gap }) => gap);
  const cssKeyframes = extractCssKeyframes(svg);
  const capabilities = {
    cssKeyframes,
    cssKeyframeCount: cssKeyframes.length,
    hasCssAnimation: cssKeyframes.length > 0,
  };
  const content = {
    kind: candidate.contentKind ?? "svg-source",
    mediaType: "image/svg+xml",
    xml: svg,
    byteLength: Buffer.byteLength(svg, "utf8"),
    capabilities,
    gaps,
  };
  return Object.freeze({
    ...base,
    ok: true,
    route: "svg",
    capabilityGaps: gaps,
    capabilities,
    content,
    issues: Object.freeze([]),
  });
}

/* ------------------------------------------- Step 3: selectionMeta validation */

function checkExactKeys(value, allowed, path, add, { requireAll = true } = {}) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      add(issue("SELECTION_UNKNOWN_KEY", `${path}.${key}`, `${path}.${key} is not allowed`));
    }
  }
  if (!requireAll) return;
  for (const key of allowed) {
    if (!(key in value)) {
      add(issue("SELECTION_MISSING_KEY", `${path}.${key}`, `${path}.${key} is required`));
    }
  }
}

/**
 * Step 3 — strict `LibrarySelectionMeta` validation (mirrors `@motion/core`).
 *
 * @returns {{ok:boolean, valid:boolean, issues:object[]}}
 */
export function validateSelectionMeta(value, path = "selectionMeta") {
  const issues = [];
  const add = (entry) => issues.push(entry);
  if (!isPlainObject(value)) {
    add(issue("SELECTION_NOT_OBJECT", path, `${path} must be an object`));
    return Object.freeze({ ok: false, valid: false, issues: Object.freeze(issues) });
  }
  checkExactKeys(value, SELECTION_META_KEYS, path, add);

  const summary = value.intentSummary;
  if (typeof summary !== "string" || summary.trim() === "") {
    add(
      issue(
        "SELECTION_SUMMARY_EMPTY",
        `${path}.intentSummary`,
        `${path}.intentSummary must be a non-empty, concrete description`,
      ),
    );
  } else if (BOILERPLATE_INTENT_SUMMARIES.has(summary.trim().toLowerCase())) {
    add(
      issue(
        "SELECTION_SUMMARY_BOILERPLATE",
        `${path}.intentSummary`,
        `${path}.intentSummary must not be boilerplate (${JSON.stringify(summary)})`,
      ),
    );
  }

  if (!isStringArray(value.domains)) {
    add(issue("SELECTION_DOMAINS_INVALID", `${path}.domains`, `${path}.domains must be string[]`));
  } else if (value.domains.length === 0) {
    add(issue("SELECTION_DOMAINS_EMPTY", `${path}.domains`, `${path}.domains must not be empty`));
  } else if (value.domains.some((domain) => domain.trim() === "")) {
    add(
      issue("SELECTION_DOMAIN_EMPTY", `${path}.domains`, `${path}.domains must not contain ""`),
    );
  }

  const aspects = value.supportedAspects;
  if (!Array.isArray(aspects) || aspects.length === 0) {
    add(
      issue(
        "SELECTION_ASPECTS_INVALID",
        `${path}.supportedAspects`,
        `${path}.supportedAspects must be a non-empty array`,
      ),
    );
  } else {
    const seen = new Set();
    aspects.forEach((aspect, index) => {
      if (typeof aspect !== "string" || !SELECTION_ASPECTS.includes(aspect)) {
        add(
          issue(
            "SELECTION_ASPECT_INVALID",
            `${path}.supportedAspects[${index}]`,
            `must be one of ${SELECTION_ASPECTS.join(", ")}`,
          ),
        );
      } else if (seen.has(aspect)) {
        add(
          issue(
            "SELECTION_ASPECT_DUPLICATE",
            `${path}.supportedAspects[${index}]`,
            `${aspect} is duplicated`,
          ),
        );
      } else {
        seen.add(aspect);
      }
    });
  }

  const frames = value.recommendedFrames;
  if (!Array.isArray(frames) || frames.length !== 2) {
    add(
      issue(
        "SELECTION_FRAMES_INVALID",
        `${path}.recommendedFrames`,
        `${path}.recommendedFrames must be a [minFrames, maxFrames] pair`,
      ),
    );
  } else if (!isNonNegativeInteger(frames[0]) || !isNonNegativeInteger(frames[1])) {
    add(
      issue(
        "SELECTION_FRAMES_INVALID",
        `${path}.recommendedFrames`,
        `${path}.recommendedFrames entries must be non-negative integers`,
      ),
    );
  } else if (frames[0] > frames[1]) {
    add(
      issue(
        "SELECTION_FRAMES_INVERTED",
        `${path}.recommendedFrames`,
        `${path}.recommendedFrames[0] must be <= [1]`,
      ),
    );
  }

  const capacity = value.capacity;
  if (!isPlainObject(capacity)) {
    add(issue("SELECTION_CAPACITY_INVALID", `${path}.capacity`, `${path}.capacity must be an object`));
  } else {
    checkExactKeys(capacity, SELECTION_CAPACITY_KEYS, `${path}.capacity`, add, {
      requireAll: false,
    });
    if (!isNonNegativeInteger(capacity.textSlots)) {
      add(
        issue(
          "SELECTION_CAPACITY_TEXTSLOTS",
          `${path}.capacity.textSlots`,
          "textSlots must be a non-negative integer",
        ),
      );
    }
    for (const key of ["maxHeadlineChars", "maxDataItems"]) {
      if (capacity[key] !== undefined && !isNonNegativeInteger(capacity[key])) {
        add(
          issue(
            "SELECTION_CAPACITY_NUMBER",
            `${path}.capacity.${key}`,
            `${key} must be a non-negative integer when present`,
          ),
        );
      }
    }
    if (capacity.acceptsMediaSlot !== undefined && typeof capacity.acceptsMediaSlot !== "boolean") {
      add(
        issue(
          "SELECTION_CAPACITY_MEDIA",
          `${path}.capacity.acceptsMediaSlot`,
          "acceptsMediaSlot must be a boolean",
        ),
      );
    }
  }

  if (typeof value.tempo !== "string" || !SELECTION_TEMPOS.includes(value.tempo)) {
    add(
      issue(
        "SELECTION_TEMPO_INVALID",
        `${path}.tempo`,
        `tempo must be one of ${SELECTION_TEMPOS.join(", ")}`,
      ),
    );
  }
  if (!isStringArray(value.negativeUseCases)) {
    add(
      issue(
        "SELECTION_NEGATIVE_INVALID",
        `${path}.negativeUseCases`,
        `${path}.negativeUseCases must be string[]`,
      ),
    );
  }
  if (typeof value.originTier !== "string" || !ORIGIN_TIERS.includes(value.originTier)) {
    add(
      issue(
        "SELECTION_ORIGIN_INVALID",
        `${path}.originTier`,
        `originTier must be one of ${ORIGIN_TIERS.join(", ")}`,
      ),
    );
  }

  return Object.freeze({
    ok: issues.length === 0,
    valid: issues.length === 0,
    issues: Object.freeze(issues),
  });
}

/** Spec-name alias matching `@motion/core`'s `validateLibrarySelectionMeta`. */
export const validateLibrarySelectionMeta = validateSelectionMeta;

export function runStep3SelectionMeta(candidate, { expectedOriginTier } = {}) {  const result = validateSelectionMeta(candidate?.selectionMeta);
  const issues = [...result.issues];
  if (
    expectedOriginTier &&
    candidate?.selectionMeta?.originTier !== expectedOriginTier
  ) {
    issues.push(
      issue(
        "ORIGIN_TIER_MISMATCH",
        "selectionMeta.originTier",
        `selectionMeta.originTier (${JSON.stringify(candidate?.selectionMeta?.originTier)}) ` +
          `must match candidate.originTier (${JSON.stringify(expectedOriginTier)})`,
      ),
    );
  }
  return Object.freeze({
    step: 3,
    name: "selection-meta",
    ok: issues.length === 0,
    issues: Object.freeze(issues),
  });
}

/* ------------------------------------------------- Step 4: lifecycle staging */

function normalizeFrameEvidence(evidence) {
  if (!isPlainObject(evidence)) return [];
  const frames = [];
  if (evidence.frameHashes !== undefined) {
    if (!Array.isArray(evidence.frameHashes)) return [];
    for (const entry of evidence.frameHashes) {
      const hash = typeof entry === "string" ? entry : entry?.sha256;
      if (!SHA256_PATTERN.test(hash ?? "")) return [];
      frames.push({ frame: frames.length, sha256: hash });
    }
  }
  if (evidence.frames !== undefined) {
    if (!Array.isArray(evidence.frames)) return [];
    for (const entry of evidence.frames) {
      if (!SHA256_PATTERN.test(entry?.sha256 ?? "")) return [];
      frames.push({
        frame: Number.isInteger(entry.frame) ? entry.frame : frames.length,
        sha256: entry.sha256,
      });
    }
  }
  return frames;
}

/**
 * Step 4 — honest lifecycle. `passed: true` is only produced when real frame
 * hashes are supplied AND bound to this exact payload digest.
 */
export function runStep4Lifecycle(payloadDigest, { renderEvidence, claimedProof } = {}) {
  const frames = normalizeFrameEvidence(renderEvidence);
  const bound = isPlainObject(renderEvidence) && renderEvidence.payloadDigest === payloadDigest;
  const downgraded = claimedProof?.passed === true && !(frames.length > 0 && bound);

  if (frames.length > 0 && bound) {
    return Object.freeze({
      step: 4,
      name: "lifecycle",
      ok: true,
      lifecycleStage: "verified",
      verificationStatus: "verified",
      verified: true,
      renderProof: Object.freeze({
        payloadDigest,
        frameHashes: Object.freeze(frames.map((frame) => frame.sha256)),
        frameCount: frames.length,
        renderer: renderEvidence.renderer ?? "unknown",
        verifiedAt: renderEvidence.verifiedAt ?? null,
      }),
      evidenceRefs: Object.freeze(frames.map((frame) => frame.sha256)),
      downgradedPassedClaim: false,
      issues: Object.freeze([]),
      note: `verified against ${frames.length} frame hash(es) bound to ${payloadDigest}`,
    });
  }

  return Object.freeze({
    step: 4,
    name: "lifecycle",
    ok: true,
    lifecycleStage: "compiled",
    verificationStatus: "unverified",
    verified: false,
    renderProof: null,
    evidenceRefs: Object.freeze([]),
    downgradedPassedClaim: downgraded,
    issues: Object.freeze([]),
    note:
      "compiled without real frame-hash evidence; no passed:true claim is made" +
      (downgraded ? " (a supplied passed:true claim was downgraded)" : ""),
  });
}

/* -------------------------------------- Step 5: digest & immutable publish */

function normalizeRequires(candidate, route) {
  if (isPlainObject(candidate?.requires)) return { ...candidate.requires };
  return {
    adapterId: route === "svg" ? "native-svg" : route === "code" ? "native-code" : "vm-authored",
  };
}

function normalizeParameters(candidate) {
  const slots = Array.isArray(candidate?.slots) ? candidate.slots : [];
  return slots.map((slot) => {
    const out = {};
    for (const key of ["name", "type", "required", "defaultValue", "enum", "min", "max", "description"]) {
      if (slot?.[key] !== undefined) out[key] = slot[key];
    }
    return out;
  });
}

/**
 * Run the full 5-step pipeline and build (but do not write) the V2 envelope.
 *
 * @returns {{ok:boolean, package:object|null, steps:object[], issues:object[]}}
 */
export function buildV2Package(candidate, { root = DEFAULT_ROOT, now = new Date() } = {}) {
  const steps = [];
  const issues = [];

  const step1 = runStep1LicenseGate(candidate);
  steps.push(step1);
  if (!step1.ok) {
    issues.push(...step1.issues);
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }

  const step2 = runStep2LosslessRouting(candidate);
  steps.push(step2);
  if (!step2.ok) {
    issues.push(...step2.issues);
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }

  const step3 = runStep3SelectionMeta(candidate, {
    expectedOriginTier: candidate.originTier,
  });
  steps.push(step3);
  if (!step3.ok) {
    issues.push(...step3.issues);
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }

  if (!LIBRARY_V2_KINDS.includes(candidate.kind)) {
    issues.push(
      issue("KIND_INVALID", "kind", `kind must be one of ${LIBRARY_V2_KINDS.join(", ")}`),
    );
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }
  for (const field of ["id", "version", "title", "description"]) {
    if (typeof candidate[field] !== "string" || candidate[field].trim() === "") {
      issues.push(issue("CANDIDATE_FIELD_MISSING", field, `${field} is required`));
    }
  }
  if (!Array.isArray(candidate.tags)) {
    issues.push(issue("CANDIDATE_TAGS_INVALID", "tags", "tags must be a string array"));
  }
  if (issues.length > 0) {
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }

  const provenance = {
    sourceUrl: candidate.sourceUrl,
    upstreamRef: candidate.upstreamRef,
    license: candidate.license,
    attribution: candidate.attribution,
    ...(candidate.converterBuild ? { converterBuild: candidate.converterBuild } : {}),
  };
  if (typeof provenance.sourceUrl !== "string" || provenance.sourceUrl.trim() === "") {
    issues.push(issue("SOURCE_URL_MISSING", "sourceUrl", "sourceUrl is required"));
  }
  if (typeof provenance.attribution !== "string" || provenance.attribution.trim() === "") {
    issues.push(issue("ATTRIBUTION_MISSING", "attribution", "attribution is required"));
  }
  if (issues.length > 0) {
    return Object.freeze({ ok: false, package: null, steps: Object.freeze(steps), issues: Object.freeze(issues) });
  }

  const parameters = normalizeParameters(candidate);
  const requires = normalizeRequires(candidate, step2.route);
  const content = { ...step2.content, kind: candidate.kind };
  if (step2.content.kind !== candidate.kind) {
    content.sourceKind = step2.content.kind;
  }

  const payload = {
    schemaVersion: 2,
    kind: candidate.kind,
    requires,
    dependencies: Array.isArray(candidate.dependencies) ? candidate.dependencies : [],
    parameters,
    content,
    provenance,
    declaredScope: { kind: "global" },
    selectionMeta: candidate.selectionMeta,
    ...(candidate.metadata !== undefined ? { metadata: candidate.metadata } : {}),
  };

  const digest = computePayloadDigest(payload);

  const step4 = runStep4Lifecycle(digest, {
    renderEvidence: candidate.renderEvidence,
    claimedProof: candidate.proof,
  });
  steps.push(step4);

  const lifecycle = {
    lifecycleStage: step4.lifecycleStage,
    verificationStatus: step4.verificationStatus,
    verified: step4.verified,
    renderProof: step4.renderProof,
    evidenceRefs: step4.evidenceRefs,
    downgradedPassedClaim: step4.downgradedPassedClaim,
    note: step4.note,
    stagedAt: now.toISOString(),
  };

  const step5 = Object.freeze({
    step: 5,
    name: "digest-and-publish",
    ok: true,
    issues: Object.freeze([]),
    digest,
    payloadBytes: Buffer.byteLength(canonicalJson(payload), "utf8"),
  });
  steps.push(step5);

  const envelope = {
    pin: { id: candidate.id, version: candidate.version, digest },
    kind: candidate.kind,
    title: candidate.title,
    description: candidate.description,
    tags: [...candidate.tags],
    license: candidate.license,
    scope: { kind: "global" },
    provenance,
    requires,
    slots: parameters,
    selectionMeta: candidate.selectionMeta,
    payload,
    lifecycle,
  };

  return Object.freeze({
    ok: true,
    package: Object.freeze(envelope),
    steps: Object.freeze(steps),
    issues: Object.freeze([]),
  });
}

export function packageRelativePath(envelope) {
  const dir = KIND_DIRECTORIES[envelope.kind];
  if (!dir) throw new Error(`no directory for kind ${JSON.stringify(envelope.kind)}`);
  return join("packages", dir, `${envelope.pin.id}@${envelope.pin.version}.json`);
}

/** Verify an envelope's digest against its own payload. */
export function verifyPackageDigest(envelope) {
  if (!isPlainObject(envelope?.payload)) return false;
  return envelope?.pin?.digest === computePayloadDigest(envelope.payload);
}

/**
 * Write an immutable V2 package. Re-writing the exact same bytes is a no-op;
 * attempting to change the digest of an existing `id@version` is refused.
 */
export function writeV2Package(root, envelope) {
  const rel = packageRelativePath(envelope);
  const full = join(root, rel);
  if (existsSync(full)) {
    const existing = JSON.parse(readFileSync(full, "utf8"));
    if (existing?.pin?.digest === envelope.pin.digest) {
      return { path: rel, written: false, unchanged: true };
    }
    throw new Error(
      `IMMUTABLE_PACKAGE_CONFLICT: ${rel} already exists with digest ${existing?.pin?.digest}; ` +
        `refusing to overwrite with ${envelope.pin.digest}`,
    );
  }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, `${JSON.stringify(envelope, null, 2)}\n`);
  return { path: rel, written: true, unchanged: false };
}

export function readV2Index(root = DEFAULT_ROOT) {
  const path = join(root, "catalog", "v2-index.json");
  if (!existsSync(path)) {
    return { schemaVersion: 2, generatedAt: null, totalCount: 0, categories: {}, items: [] };
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

export function indexEntryFor(envelope) {
  const repoPath = packageRelativePath(envelope).split("\\").join("/");
  return {
    pin: envelope.pin,
    id: envelope.pin.id,
    version: envelope.pin.version,
    digest: envelope.pin.digest,
    kind: envelope.kind,
    category: KIND_DIRECTORIES[envelope.kind],
    title: envelope.title,
    license: envelope.license,
    originTier: envelope.selectionMeta.originTier,
    lifecycleStage: envelope.lifecycle.lifecycleStage,
    verificationStatus: envelope.lifecycle.verificationStatus,
    selectionMeta: {
      supportedAspects: envelope.selectionMeta.supportedAspects,
      recommendedFrames: envelope.selectionMeta.recommendedFrames,
      tempo: envelope.selectionMeta.tempo,
    },
    // `path` resolves relative to this index file (`catalog/v2-index.json`), so
    // `new URL(item.path, indexUrl)` lands on the real package file. `repoPath`
    // is the same file expressed from the repository root for inspection tools.
    path: `../${repoPath}`,
    repoPath,
  };
}

/**
 * Merge envelopes into `catalog/v2-index.json`. Deterministic ordering by id.
 * A conflicting digest for an existing `id@version` is refused.
 */
export function updateV2Index(root, envelopes, { now = new Date() } = {}) {
  const index = readV2Index(root);
  const items = new Map((index.items ?? []).map((item) => [item.id, item]));
  for (const envelope of envelopes) {
    const existing = items.get(envelope.pin.id);
    if (existing && existing.digest !== envelope.pin.digest) {
      throw new Error(
        `V2_INDEX_CONFLICT: ${envelope.pin.id} is already indexed with ${existing.digest}; ` +
          `refusing ${envelope.pin.digest}`,
      );
    }
    items.set(envelope.pin.id, indexEntryFor(envelope));
  }
  const sorted = [...items.values()].sort((a, b) => a.id.localeCompare(b.id));
  const categories = {};
  for (const item of sorted) {
    categories[item.category] = (categories[item.category] ?? 0) + 1;
  }
  const next = {
    schemaVersion: 2,
    generatedBy: "scripts/ingest-v2-pipeline.mjs",
    generatedAt: now.toISOString(),
    totalCount: sorted.length,
    categories,
    items: sorted,
  };
  const text = `${JSON.stringify(next, null, 2)}\n`;
  const path = join(root, "catalog", "v2-index.json");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  // `catalog/index.json` is the unified V2 catalog entrypoint. It mirrors
  // `catalog/v2-index.json` byte-for-byte so either URL resolves identically.
  writeFileSync(join(root, "catalog", "index.json"), text);
  return next;
}

/**
 * Full ingest: run 5 steps, then optionally persist package + index.
 */
export function ingestCandidate(candidate, { root = DEFAULT_ROOT, persist = true, now = new Date() } = {}) {
  const result = buildV2Package(candidate, { root, now });
  if (!result.ok || !persist) return result;
  const write = writeV2Package(root, result.package);
  updateV2Index(root, [result.package], { now });
  return Object.freeze({ ...result, write });
}

/* ------------------------------------------------------------------- CLI */

function parseArgs(argv) {
  const args = { root: DEFAULT_ROOT, dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--candidate") args.candidate = resolve(argv[++i] ?? "");
    else if (arg === "--root") args.root = resolve(argv[++i] ?? DEFAULT_ROOT);
    else if (arg === "--dry-run") args.dryRun = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return args;
}

const HELP = `V2 lossless ingest pipeline (M7-02)

Usage:
  node scripts/ingest-v2-pipeline.mjs --candidate <candidate.json> [--root <repo>] [--dry-run]

Candidate JSON shape:
  {
    "id": "effect.spark", "version": "1.0.0", "kind": "effect",
    "title": "...", "description": "...", "tags": ["..."],
    "sourceRepo": "owner/repo",
    "sourceUrl": "https://raw.githubusercontent.com/owner/repo/<sha>/file.svg",
    "upstreamRef": "owner/repo@<sha>", "commit": "<sha>",
    "license": "MIT", "originTier": "community-verified",
    "attribution": "owner/repo (MIT) — ...",
    "source": { "type": "svg", "content": "<svg>...</svg>" },
    "slots": [],
    "selectionMeta": { ... complete LibrarySelectionMeta ... }
  }

Steps:
  1 license allowlist + origin tier + fixed upstream ref
  2 lossless routing (no script/on*/waves; no injected motion; code static gate)
  3 strict selectionMeta validation
  4 honest lifecycle staging (never fabricates passed:true)
  5 deterministic sha256 digest + immutable write + v2 index

Exit codes: 0 success, 1 candidate rejected or write conflict.`;

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(HELP);
    return 0;
  }
  if (!args.candidate) {
    console.error("missing --candidate <candidate.json> (try --help)");
    return 1;
  }
  if (!existsSync(args.candidate)) {
    console.error(`candidate file not found: ${args.candidate}`);
    return 1;
  }
  const candidate = JSON.parse(readFileSync(args.candidate, "utf8"));
  const result = ingestCandidate(candidate, {
    root: args.root,
    persist: !args.dryRun,
  });
  for (const step of result.steps) {
    console.log(`step ${step.step} ${step.name}: ${step.ok ? "PASS" : "FAIL"}`);
  }
  if (!result.ok) {
    for (const entry of result.issues) console.error(`  ${entry.code} ${entry.path}: ${entry.message}`);
    return 1;
  }
  const pkg = result.package;
  console.log(
    `package ${pkg.pin.id}@${pkg.pin.version} ${pkg.pin.digest} ` +
      `(${pkg.lifecycle.lifecycleStage}/${pkg.lifecycle.verificationStatus})`,
  );
  if (args.dryRun) console.log("dry run: nothing written");
  else console.log(`wrote ${relative(args.root, join(args.root, packageRelativePath(pkg)))}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`pipeline failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
