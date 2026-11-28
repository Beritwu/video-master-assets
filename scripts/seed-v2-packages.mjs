#!/usr/bin/env node
/**
 * M7-02 — seed the first 15 honest V2 packages into the 9-category layout.
 *
 *   6 × `skill`        S-01..S-06 Director Skills          → packages/skills/
 *   3 × `environment`  Blender PBR stage packs             → packages/environments/
 *   6 × `style-pack`   native art style variants           → packages/styles/
 *
 * Every candidate travels through `scripts/ingest-v2-pipeline.mjs` (all five
 * steps: license/origin gate, lossless routing for authored content,
 * selectionMeta validation, honest lifecycle staging, deterministic digest).
 * No package claims `passed: true`: the lifecycle stage is `compiled` until a
 * real frame-hash proof exists.
 *
 * The authored content is transcribed from the read-only `video-master-src`
 * specification at the commit below; nothing under that repo is modified.
 *
 * Usage:
 *   node scripts/seed-v2-packages.mjs [--dry-run] [--root <repo>]
 */

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_ROOT,
  buildV2Package,
  packageRelativePath,
  updateV2Index,
  writeV2Package,
} from "./ingest-v2-pipeline.mjs";

const SRC_COMMIT = "e3c15ecb2e41b98fb36d2e96168e6218d95f0975";
const SRC_REPO = "video-master-src";
const SEED_NOW = new Date("2026-11-28T00:00:00.000Z");
const VERSION = "1.0.0";
const ALL_ASPECTS = ["16:9", "9:16", "1:1"];

/* ------------------------------------------------------------- 6 × skills */

const SKILLS = [
  {
    id: "skill.S-01-director-storyboard",
    code: "S-01",
    stage: "storyboard",
    title: "Director Storyboard",
    summary:
      "Lock a three-second hook, alternate shot scale and make every shot carry exactly one thesis before authoring.",
    rules: [
      {
        id: "S-01-R1",
        rule: "Open on a concrete subject or problem: the hero must be visible by frame 0, never a solid black or empty poster frame.",
        rationale: "The first three seconds decide whether the audience keeps watching.",
      },
      {
        id: "S-01-R2",
        rule: "Alternate shot scale (wide establishing → focused detail → proof) and never repeat the same framing three shots in a row.",
        rationale: "Identical scale reads as a slide deck, not a film.",
      },
      {
        id: "S-01-R3",
        rule: "Give every shot exactly one thesis and keep the headline at or below 22 CJK characters.",
        rationale: "One idea per shot is what a low-cost model can execute reliably.",
      },
      {
        id: "S-01-R4",
        rule: "Assign every shot a narrative role (hook / turn / proof / payoff) and an explicit seam handoff to the next shot.",
        rationale: "Continuity is planned, not improvised in the prompt.",
      },
      {
        id: "S-01-R5",
        rule: "End on a clean payoff and cap the final static hold at 42 frames.",
        rationale: "A long dead hold makes the film feel unfinished.",
      },
    ],
    antiSlopChecks: [
      {
        id: "S-01-A1",
        check: "Frame 0 shows the hero, title or real evidence",
        failWhen: "frame 0 is empty, solid black or a generic logo card",
      },
      {
        id: "S-01-A2",
        check: "Shot scale alternates",
        failWhen: "the same framing repeats for three consecutive shots",
      },
      {
        id: "S-01-A3",
        check: "Headline is one thesis",
        failWhen: "the headline exceeds 22 CJK characters or stacks two ideas",
      },
      {
        id: "S-01-A4",
        check: "Payoff closes cleanly",
        failWhen: "the final hold exceeds 42 frames or ends mid-motion",
      },
    ],
    numericBudgets: [
      { key: "hookSeconds", value: 3, unit: "seconds", description: "Maximum time to land the concrete hook." },
      { key: "hookFrames", value: 90, unit: "frames@30fps", description: "Frame equivalent of the three-second hook." },
      { key: "maxHeadlineCjkChars", value: 22, unit: "characters", description: "Hard cap for a single CJK headline thesis." },
      { key: "thesesPerShot", value: 1, unit: "thesis", description: "Exactly one argument per shot." },
      { key: "endHoldMaxFrames", value: 42, unit: "frames@30fps", description: "Maximum final static hold." },
    ],
    selectionMeta: {
      intentSummary:
        "Plan a film's shot spine: land a three-second hook, alternate shot scale and give every shot one thesis before authoring.",
      domains: ["storyboard", "narrative", "planning", "directing"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [30, 1800],
      capacity: { textSlots: 0, maxHeadlineChars: 22, acceptsMediaSlot: false },
      tempo: "balanced",
      negativeUseCases: [
        "single-shot motion asset authoring",
        "rendering or encoding a finished film",
        "caption timing edits",
      ],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "skill.S-02-style-and-asset-router",
    code: "S-02",
    stage: "asset-route",
    title: "Style and Asset Router",
    summary:
      "Lock one StylePack per film, compose environment + layout + subject, and route honestly through the three-stage selector.",
    rules: [
      {
        id: "S-02-R1",
        rule: "Lock exactly one StylePack for the whole film; never mix two visual systems in one piece.",
        rationale: "A single palette/type system is the cheapest signal of craft.",
      },
      {
        id: "S-02-R2",
        rule: "Compose environment, layout and subject explicitly before choosing any library component.",
        rationale: "Component choice must serve a planned composition, not replace it.",
      },
      {
        id: "S-02-R3",
        rule: "Run Stage 1 hard filter → Stage 2 recall → Stage 3 SelectorPort and accept only a pin returned by the library.",
        rationale: "Never invent or hand-type a library pin.",
      },
      {
        id: "S-02-R4",
        rule: "When selector confidence is below 0.65, respect the typed AssetGapTicket instead of forcing a bad match.",
        rationale: "An honest gap is cheaper than a wrong asset.",
      },
      {
        id: "S-02-R5",
        rule: "Route photoreal B-roll/audio gaps to aigc-media and procedural effect/layout gaps to frontier-pack-authoring.",
        rationale: "The gap route names the only two legitimate remediation tracks.",
      },
    ],
    antiSlopChecks: [
      {
        id: "S-02-A1",
        check: "One locked StylePack",
        failWhen: "two or more palettes or font systems appear in one film",
      },
      {
        id: "S-02-A2",
        check: "Pins come from the selector",
        failWhen: "a pin is fabricated, guessed or copied from a description string",
      },
      {
        id: "S-02-A3",
        check: "Gap tickets are respected",
        failWhen: "a low-confidence gap is ignored and an unrelated asset is forced",
      },
      {
        id: "S-02-A4",
        check: "Selection metadata is concrete",
        failWhen: 'intentSummary is boilerplate such as "Community SVG"',
      },
      {
        id: "S-02-A5",
        check: "Licenses are allowed",
        failWhen: "a candidate is used outside the caller's allowedLicenses",
      },
    ],
    numericBudgets: [
      { key: "stylePacksPerFilm", value: 1, unit: "pack", description: "A film locks one StylePack from first to last shot." },
      { key: "confidenceThreshold", value: 0.65, unit: "probability", description: "Minimum Stage-3 confidence before locking a pin." },
      { key: "selectorTopK", value: 15, unit: "candidates", description: "Stage-2 recall size handed to the SelectorPort." },
      { key: "maxDistinctFontFamilies", value: 2, unit: "families", description: "Heading + body at most; no third display face." },
    ],
    selectionMeta: {
      intentSummary:
        "Lock a single StylePack, compose environment/layout/subject, then route every asset decision through the three-stage selector and its gap tickets.",
      domains: ["asset-selection", "style", "routing", "governance"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [30, 1800],
      capacity: { textSlots: 0, acceptsMediaSlot: true },
      tempo: "measured",
      negativeUseCases: [
        "authoring a single visual asset",
        "mixing multiple style systems in one film",
        "forcing an asset when selector confidence is low",
      ],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "skill.S-03-motion-choreography",
    code: "S-03",
    stage: "motion",
    title: "Motion Choreography",
    summary:
      "Snappy entrances, faster exits, tight stagger and at most one elastic bounce per shot.",
    rules: [
      {
        id: "S-03-R1",
        rule: "Enter fast and leave faster: set the exit duration to roughly 70% of the entrance duration.",
        rationale: "Exits that linger steal attention from the next beat.",
      },
      {
        id: "S-03-R2",
        rule: "Stagger sibling elements by 3–5 frames; never animate a whole group in perfect unison.",
        rationale: "A small stagger reads as intentional choreography.",
      },
      {
        id: "S-03-R3",
        rule: "Allow at most one explicit elastic/spring bounce per shot, and only on the hero element.",
        rationale: "Repeated bounce is the most recognizable AI-slop tell.",
      },
      {
        id: "S-03-R4",
        rule: "Tie every motion to hierarchy or causality; remove motion that carries no meaning.",
        rationale: "Motion is information, not decoration.",
      },
    ],
    antiSlopChecks: [
      { id: "S-03-A1", check: "Exit is faster than entrance", failWhen: "exit duration is >= entrance duration" },
      { id: "S-03-A2", check: "Stagger is in range", failWhen: "stagger is below 3 frames or above 5 frames" },
      { id: "S-03-A3", check: "At most one elastic bounce", failWhen: "two or more elements use spring/elastic easing in one shot" },
      { id: "S-03-A4", check: "Every element moves for a reason", failWhen: "decorative motion is applied to non-hierarchical or background elements" },
    ],
    numericBudgets: [
      { key: "exitSpeedupRatio", value: 0.7, unit: "ratio", description: "Exit duration is ~30% shorter than the entrance." },
      { key: "staggerMinFrames", value: 3, unit: "frames", description: "Minimum sibling stagger." },
      { key: "staggerMaxFrames", value: 5, unit: "frames", description: "Maximum sibling stagger." },
      { key: "maxElasticBouncesPerShot", value: 1, unit: "bounce", description: "One explicit elastic bounce at most." },
      { key: "snappyEnterFrames", value: 10, unit: "frames", description: "Target entrance length for a snappy reveal." },
    ],
    selectionMeta: {
      intentSummary:
        "Choreograph short-shot entrances and exits with 3–5 frame stagger and at most one hero elastic bounce.",
      domains: ["motion", "choreography", "animation", "pacing"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [12, 240],
      capacity: { textSlots: 0, acceptsMediaSlot: false },
      tempo: "snappy",
      negativeUseCases: [
        "story spine planning",
        "static poster layout",
        "narration rate budgeting",
      ],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "skill.S-04-cinematic-ui-dp",
    code: "S-04",
    stage: "ui-dp",
    title: "Cinematic UI Director of Photography",
    summary:
      "Give the proof zone most of the frame, keep type legible and stage hover/click response into a cut on action.",
    rules: [
      {
        id: "S-04-R1",
        rule: "Allocate at least 55% of frame width to the proof zone (real UI, code, chart or terminal).",
        rationale: "Proof is the product; chrome is support.",
      },
      {
        id: "S-04-R2",
        rule: "Keep body text at or above 4% of frame height and preserve safe margins.",
        rationale: "Unreadable text is a failed shot regardless of motion quality.",
      },
      {
        id: "S-04-R3",
        rule: "Stage interaction as 6-frame hover → 3-frame click → visible response → cut on action.",
        rationale: "A response the viewer sees makes the action believable.",
      },
      {
        id: "S-04-R4",
        rule: "Motivate camera moves with subject or proof focus; never drift without a target.",
        rationale: "Unmotivated camera motion reads as stock filler.",
      },
      {
        id: "S-04-R5",
        rule: "Cut on action, not after the action has visibly finished.",
        rationale: "Cutting before the settle keeps energy across the seam.",
      },
    ],
    antiSlopChecks: [
      { id: "S-04-A1", check: "Proof zone dominates", failWhen: "the proof zone is narrower than 55% of frame width" },
      { id: "S-04-A2", check: "Text is legible", failWhen: "body text is below 4% of frame height" },
      { id: "S-04-A3", check: "Interaction has a visible response", failWhen: "the click fires but no response is shown before the cut" },
      { id: "S-04-A4", check: "No fake HUD clutter", failWhen: "decorative REC dots, timestamps or page counters appear" },
    ],
    numericBudgets: [
      { key: "proofZoneMinWidthRatio", value: 0.55, unit: "ratio", description: "Minimum proof-zone width share." },
      { key: "minTextHeightRatio", value: 0.04, unit: "ratio", description: "Minimum body-text height share." },
      { key: "hoverFrames", value: 6, unit: "frames", description: "Hover dwell before click." },
      { key: "clickFrames", value: 3, unit: "frames", description: "Click-to-response window." },
      { key: "safeMarginRatio", value: 0.05, unit: "ratio", description: "Minimum inset from every frame edge." },
    ],
    selectionMeta: {
      intentSummary:
        "Compose UI proof shots with a dominant proof zone, legible type and a staged hover→click→response cut on action.",
      domains: ["ui", "product", "cinematography", "layout"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [24, 300],
      capacity: { textSlots: 4, maxHeadlineChars: 60, maxDataItems: 8, acceptsMediaSlot: true },
      tempo: "balanced",
      negativeUseCases: [
        "abstract art title cards",
        "voice-over script trimming",
        "ornamental HUD clutter",
      ],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "skill.S-05-voice-and-rhythm",
    code: "S-05",
    stage: "voice",
    title: "Voice and Rhythm",
    summary:
      "Write for the ear, respect locale rate budgets and lead each spoken word with a 1–2 frame visual cue.",
    rules: [
      {
        id: "S-05-R1",
        rule: "Trim spoken copy to what the picture cannot already show; write for the ear, not the page.",
        rationale: "Narration should add meaning, not duplicate captions.",
      },
      {
        id: "S-05-R2",
        rule: "Respect locale rate budgets instead of racing the narrator.",
        rationale: "Overspeed narration is the fastest way to sound synthetic.",
      },
      {
        id: "S-05-R3",
        rule: "Lead each spoken word with a 1–2 frame `@word:` visual cue so text and voice land together.",
        rationale: "A tiny visual lead makes sync feel intentional.",
      },
      {
        id: "S-05-R4",
        rule: "Break sentences at breathing points and keep captions identical to the spoken copy.",
        rationale: "Mismatched captions break trust immediately.",
      },
    ],
    antiSlopChecks: [
      { id: "S-05-A1", check: "Narration stays inside the locale rate", failWhen: "the spoken rate exceeds the locale budget" },
      { id: "S-05-A2", check: "Visual cue leads by 1–2 frames", failWhen: "the `@word:` cue lags the audio or leads by more than 2 frames" },
      { id: "S-05-A3", check: "Captions mirror speech", failWhen: "caption text differs from the spoken copy" },
      { id: "S-05-A4", check: "Sentences breathe", failWhen: "a single sentence runs longer than 6 seconds without a pause" },
    ],
    numericBudgets: [
      { key: "visualLeadMinFrames", value: 1, unit: "frames", description: "Minimum `@word:` visual lead." },
      { key: "visualLeadMaxFrames", value: 2, unit: "frames", description: "Maximum `@word:` visual lead." },
      { key: "zhCjkCharsPerSecond", value: 5, unit: "chars/s", description: "Comfortable Mandarin narration rate." },
      { key: "enWordsPerSecond", value: 2.8, unit: "words/s", description: "Comfortable English narration rate." },
      { key: "maxSentenceSeconds", value: 6, unit: "seconds", description: "Longest sentence before a breath." },
    ],
    selectionMeta: {
      intentSummary:
        "Trim narration to picture-additive copy, hold locale rate budgets and sync each word with a 1–2 frame visual lead.",
      domains: ["voice", "narration", "rhythm", "captions"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [30, 1800],
      capacity: { textSlots: 0, acceptsMediaSlot: false },
      tempo: "measured",
      negativeUseCases: [
        "silent visual-only shots",
        "motion easing selection",
        "style pack selection",
      ],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "skill.S-06-visual-critic",
    code: "S-06",
    stage: "critic",
    title: "Visual Critic",
    summary:
      "Review a contact sheet against a fixed checklist and remediate only the failing shots with targeted update_shot calls.",
    rules: [
      {
        id: "S-06-R1",
        rule: "Review a contact sheet of at least four key frames before approving any film.",
        rationale: "A poster-frame glance cannot catch continuity or legibility defects.",
      },
      {
        id: "S-06-R2",
        rule: "Run the fixed checklist: non-empty frame 0, visible proof, readable headline, coherent palette, honest motion, safe captions.",
        rationale: "The same checklist every review keeps findings comparable.",
      },
      {
        id: "S-06-R3",
        rule: "Remediate with targeted `update_shot` patches, never a full re-authoring for one defect.",
        rationale: "Bounded repair preserves what already works.",
      },
      {
        id: "S-06-R4",
        rule: "Attach frame/timecode evidence to every finding and re-render only the affected shots.",
        rationale: "Evidence makes the repair reviewable and the cost bounded.",
      },
    ],
    antiSlopChecks: [
      { id: "S-06-A1", check: "Contact sheet exists", failWhen: "a film is approved without a contact-sheet review" },
      { id: "S-06-A2", check: "Findings are specific", failWhen: 'a finding says only "looks bad" with no evidence ref or timecode' },
      { id: "S-06-A3", check: "Repair is bounded", failWhen: "one defect triggers a full re-authoring of every shot" },
      { id: "S-06-A4", check: "Unmeasured checks are not passes", failWhen: "a check with no producer measurement is reported as passing" },
    ],
    numericBudgets: [
      { key: "contactSheetMinFrames", value: 4, unit: "frames", description: "Minimum key frames in a review contact sheet." },
      { key: "evidenceRefsPerFinding", value: 1, unit: "ref", description: "At least one evidence reference per finding." },
      { key: "maxRemediationShotsPerFinding", value: 1, unit: "shot", description: "One targeted shot patch per finding." },
    ],
    selectionMeta: {
      intentSummary:
        "Audit a film's contact sheet against a fixed checklist and repair only failing shots with targeted, evidence-backed patches.",
      domains: ["review", "quality", "critique", "remediation"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [30, 1800],
      capacity: { textSlots: 0, acceptsMediaSlot: true },
      tempo: "measured",
      negativeUseCases: [
        "authoring new shots",
        "approving a film from one poster frame",
        "full re-authoring for a single defect",
      ],
      originTier: "frontier-distilled",
    },
  },
];

function skillCandidate(skill) {
  const content = {
    kind: "skill",
    skillCode: skill.code,
    stage: skill.stage,
    version: VERSION,
    title: skill.title,
    summary: skill.summary,
    rules: skill.rules,
    antiSlopChecks: skill.antiSlopChecks,
    numericBudgets: skill.numericBudgets,
  };
  return {
    id: skill.id,
    version: VERSION,
    kind: "skill",
    title: skill.title,
    description: skill.summary,
    tags: ["skill", "director-skill", skill.code, skill.stage],
    sourceRepo: `${SRC_REPO}/packages/core/src/director-skills`,
    sourceUrl: `https://video-master.local/director-skills/${skill.id}`,
    upstreamRef: `${SRC_REPO}@${SRC_COMMIT}#packages/core/src/director-skills/catalog.ts`,
    commit: SRC_COMMIT,
    license: "Apache-2.0",
    originTier: "frontier-distilled",
    attribution:
      `Video Master director-skill specification ${skill.code} ` +
      `(re-authored for video-master-assets under Apache-2.0)`,
    source: { type: "authored" },
    content,
    slots: [],
    requires: { adapterId: "core-director-skills" },
    selectionMeta: skill.selectionMeta,
    metadata: {
      skillCode: skill.code,
      stage: skill.stage,
      specSource: `${SRC_REPO}@${SRC_COMMIT}`,
      pureData: true,
    },
  };
}

/* -------------------------------------------------------- 3 × environments */

function envSlot(name, type, defaultValue, description) {
  const slot = { name, type, required: false, defaultValue, description };
  // `cameraPreset` is an enum: declare its closed value domain so the canonical
  // Library V2 parameter validator can enforce it instead of accepting any string.
  if (name === "cameraPreset") {
    slot.enum = ["hero-dolly-in", "orbit-reveal", "static-hero"];
  }
  return slot;
}

const ENVIRONMENTS = [
  {
    id: "blender.frosted-glass-showcase",
    stage: "frosted-glass-showcase",
    title: "Frosted Glass Showcase",
    description:
      "Refractive frosted-glass panels on a dark studio stage for premium product and brand reveals.",
    defaultSamples: 32,
    slots: [
      envSlot("title", "string", "Frosted Glass Showcase", "Hero title rendered on the glass panel."),
      envSlot("accentColor", "color", "#67e8f9", "Accent light and rim colour."),
      envSlot("primaryColor", "color", "#22d3ee", "Primary glass tint."),
      envSlot("secondaryColor", "color", "#a78bfa", "Secondary rim tint."),
      envSlot("values", "string", "0.18,0.42,0.76,0.58,0.31,0.64", "Comma-separated number list (numberList in the Blender descriptor)."),
      envSlot("lightIntensity", "number", 4, "Studio light intensity."),
      envSlot("roughness", "number", 0.05, "Glass surface roughness."),
      envSlot("metallic", "number", 0, "Metallic weight."),
      envSlot("cameraPreset", "enum", "hero-dolly-in", "Camera rig preset: hero-dolly-in | orbit-reveal | static-hero."),
      envSlot("focalLengthMm", "number", 50, "Focal length in millimetres."),
      envSlot("fStop", "number", 2, "Aperture f-stop."),
      envSlot("transparentBackground", "boolean", true, "Render with an alpha background."),
    ],
    blenderSelectionMeta: {
      intentSummary:
        "Film-grade frosted-glass product reveal with soft refraction, caustics and premium translucency.",
      domains: ["product", "brand", "saas", "hardware"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: { min: 48, max: 240 },
      tempo: "measured",
      negativeUseCases: ["fast-cut social montage", "dense multi-series data charts", "flat 2D explainer"],
    },
    librarySelectionMeta: {
      intentSummary:
        "Film-grade frosted-glass product reveal with soft refraction, caustics and premium translucency.",
      domains: ["product", "brand", "saas", "hardware"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [48, 240],
      capacity: { textSlots: 2, maxHeadlineChars: 60, acceptsMediaSlot: true },
      tempo: "balanced",
      negativeUseCases: ["fast-cut social montage", "dense multi-series data charts", "flat 2D explainer"],
      originTier: "frontier-distilled",
    },
    adapterId: "renderer-blender",
    pbr: { roughness: 0.05, metallic: 0, transmission: 0.92 },
  },
  {
    id: "blender.obsidian-metal-data-stage",
    stage: "obsidian-metal-data-stage",
    title: "Obsidian Metal Data Stage",
    description:
      "Polished obsidian and brushed-metal data plinths for enterprise dashboards and financial storytelling.",
    defaultSamples: 48,
    slots: [
      envSlot("title", "string", "Obsidian Metal Data Stage", "Hero title on the data plinth."),
      envSlot("accentColor", "color", "#f59e0b", "Accent light and chart highlight."),
      envSlot("primaryColor", "color", "#0b0f19", "Obsidian base colour."),
      envSlot("secondaryColor", "color", "#1f2937", "Metal plinth colour."),
      envSlot("values", "string", "0.9,0.65,0.4,0.8,0.25", "Comma-separated number list (numberList in the Blender descriptor)."),
      envSlot("lightIntensity", "number", 3, "Studio light intensity."),
      envSlot("roughness", "number", 0.22, "Brushed-metal roughness."),
      envSlot("metallic", "number", 0.95, "Metallic weight."),
      envSlot("cameraPreset", "enum", "orbit-reveal", "Camera rig preset: hero-dolly-in | orbit-reveal | static-hero."),
      envSlot("focalLengthMm", "number", 35, "Focal length in millimetres."),
      envSlot("fStop", "number", 4, "Aperture f-stop."),
      envSlot("transparentBackground", "boolean", false, "Render with an alpha background."),
    ],
    blenderSelectionMeta: {
      intentSummary:
        "High-contrast obsidian/metal data stage with an orbiting hero camera for analytics and finance narratives.",
      domains: ["data", "finance", "enterprise", "dashboard"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: { min: 60, max: 300 },
      tempo: "calm",
      negativeUseCases: ["playful kids content", "warm lifestyle b-roll", "hand-drawn illustration"],
    },
    librarySelectionMeta: {
      intentSummary:
        "High-contrast obsidian/metal data stage with an orbiting hero camera for analytics and finance narratives.",
      domains: ["data", "finance", "enterprise", "dashboard"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [60, 300],
      capacity: { textSlots: 4, maxHeadlineChars: 48, maxDataItems: 6, acceptsMediaSlot: true },
      tempo: "measured",
      negativeUseCases: ["playful kids content", "warm lifestyle b-roll", "hand-drawn illustration"],
      originTier: "frontier-distilled",
    },
    adapterId: "renderer-blender",
    pbr: { roughness: 0.22, metallic: 0.95, transmission: 0 },
  },
  {
    id: "blender.storybook-miniature-diorama",
    stage: "storybook-miniature-diorama",
    title: "Storybook Miniature Diorama",
    description:
      "A warm tilt-shift miniature diorama for education, onboarding and narrative explainers.",
    defaultSamples: 32,
    slots: [
      envSlot("title", "string", "Storybook Miniature Diorama", "Hero title in the diorama scene."),
      envSlot("accentColor", "color", "#fb7185", "Accent prop colour."),
      envSlot("primaryColor", "color", "#fbbf24", "Warm key-light colour."),
      envSlot("secondaryColor", "color", "#34d399", "Foliage and secondary prop colour."),
      envSlot("values", "string", "0.3,0.55,0.7,0.45", "Comma-separated number list (numberList in the Blender descriptor)."),
      envSlot("lightIntensity", "number", 5, "Studio light intensity."),
      envSlot("roughness", "number", 0.55, "Material roughness."),
      envSlot("metallic", "number", 0.05, "Metallic weight."),
      envSlot("cameraPreset", "enum", "static-hero", "Camera rig preset: hero-dolly-in | orbit-reveal | static-hero."),
      envSlot("focalLengthMm", "number", 85, "Focal length in millimetres."),
      envSlot("fStop", "number", 5.6, "Aperture f-stop."),
      envSlot("transparentBackground", "boolean", false, "Render with an alpha background."),
    ],
    blenderSelectionMeta: {
      intentSummary:
        "Charming tilt-shift miniature diorama with warm storybook lighting for narrative explainers.",
      domains: ["education", "storytelling", "kids", "onboarding"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: { min: 36, max: 180 },
      tempo: "energetic",
      negativeUseCases: ["enterprise data dashboards", "photoreal product photography", "dark cinematic thriller"],
    },
    librarySelectionMeta: {
      intentSummary:
        "Charming tilt-shift miniature diorama with warm storybook lighting for narrative explainers.",
      domains: ["education", "storytelling", "kids", "onboarding"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [36, 180],
      capacity: { textSlots: 3, maxHeadlineChars: 52, acceptsMediaSlot: true },
      tempo: "snappy",
      negativeUseCases: ["enterprise data dashboards", "photoreal product photography", "dark cinematic thriller"],
      originTier: "frontier-distilled",
    },
    adapterId: "renderer-blender",
    pbr: { roughness: 0.55, metallic: 0.05, transmission: 0 },
  },
];

function environmentCandidate(env) {
  const content = {
    kind: "environment",
    engine: "blender",
    stagePackId: env.id,
    stage: env.stage,
    descriptorVersion: "2.0.0",
    defaultSamples: env.defaultSamples,
    pbr: env.pbr,
    cameraPresets: ["hero-dolly-in", "orbit-reveal", "static-hero"],
    blenderSelectionMeta: env.blenderSelectionMeta,
  };
  return {
    id: env.id,
    version: VERSION,
    kind: "environment",
    title: env.title,
    description: env.description,
    tags: ["environment", "blender", "pbr", "stage-pack", env.stage],
    sourceRepo: `${SRC_REPO}/packages/renderer-blender/src/v2-stage-packs.ts`,
    sourceUrl: `https://video-master.local/renderer-blender/v2-stage-packs#${env.id}`,
    upstreamRef: `${SRC_REPO}@${SRC_COMMIT}#packages/renderer-blender/src/v2-stage-packs.ts`,
    commit: SRC_COMMIT,
    license: "Apache-2.0",
    originTier: "frontier-distilled",
    attribution:
      `Video Master Blender V2 stage pack ${env.id} ` +
      `(re-authored for video-master-assets under Apache-2.0)`,
    source: { type: "authored" },
    content,
    slots: env.slots,
    requires: { adapterId: env.adapterId, minAdapterBuild: "2.0.0" },
    selectionMeta: env.librarySelectionMeta,
    metadata: {
      engine: "blender",
      stage: env.stage,
      blenderTempo: env.blenderSelectionMeta.tempo,
      specSource: `${SRC_REPO}@${SRC_COMMIT}`,
    },
  };
}

/* ------------------------------------------------------------ 6 × styles */

const STYLE_VARIANTS = [
  {
    id: "cel-anime.cyber-sunset",
    algorithmId: "vcg.art.cel-anime",
    label: "Cyber Sunset",
    data: {
      title: "NEON VELOCITY",
      subtitle: "CYBER SUNSET // 1986",
      palette: {
        skyTop: "#2b1055",
        skyBottom: "#ff6b9d",
        ink: "#12041f",
        accent: "#ff2e88",
        highlight: "#ffe66d",
        shadow: "#4a044e",
      },
      motif: "speedlines",
      particleCount: 48,
      tempo: 1.2,
      halationIntensity: 0.55,
    },
    slots: [
      envSlot("title", "string", "NEON VELOCITY", "Display title."),
      envSlot("subtitle", "string", "CYBER SUNSET // 1986", "Secondary line."),
      envSlot("tempo", "number", 1.2, "Motion tempo multiplier."),
      envSlot("particleCount", "number", 48, "Speed-line particle count."),
      envSlot("halationIntensity", "number", 0.55, "Neon halation strength."),
    ],
    selectionMeta: {
      intentSummary:
        "Retro-futurist cel-anime title card with a violet-to-pink sunset, speed lines and neon halation.",
      domains: ["anime", "title-card", "retro-futurism", "music-video"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [36, 180],
      capacity: { textSlots: 2, maxHeadlineChars: 28, acceptsMediaSlot: false },
      tempo: "snappy",
      negativeUseCases: ["corporate data dashboard", "photoreal product shot", "minimal white editorial"],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "cel-anime.mecha-dawn",
    algorithmId: "vcg.art.cel-anime",
    label: "Mecha Dawn",
    data: {
      title: "IRON DAWN",
      subtitle: "MECHA DIVISION // PILOT 07",
      palette: {
        skyTop: "#0b1d3a",
        skyBottom: "#f4a259",
        ink: "#0a0f1c",
        accent: "#ff7b00",
        highlight: "#fff3b0",
        shadow: "#1b263b",
      },
      motif: "sakura",
      particleCount: 36,
      tempo: 0.85,
      halationIntensity: 0.35,
    },
    slots: [
      envSlot("title", "string", "IRON DAWN", "Display title."),
      envSlot("subtitle", "string", "MECHA DIVISION // PILOT 07", "Secondary line."),
      envSlot("tempo", "number", 0.85, "Motion tempo multiplier."),
      envSlot("particleCount", "number", 36, "Sakura particle count."),
      envSlot("halationIntensity", "number", 0.35, "Glow halation strength."),
    ],
    selectionMeta: {
      intentSummary:
        "Mecha-dawn cel-anime card with a navy-to-amber sky, sakura particles and a disciplined pilot-briefing tone.",
      domains: ["anime", "mecha", "sci-fi", "trailer"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [48, 240],
      capacity: { textSlots: 2, maxHeadlineChars: 30, acceptsMediaSlot: false },
      tempo: "balanced",
      negativeUseCases: ["soft lifestyle brand film", "financial data dashboard", "minimal editorial layout"],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "art-deco.gatsby-gold",
    algorithmId: "vcg.art.art-deco",
    label: "Gatsby Gold",
    data: {
      title: "THE GREAT GATSBY",
      subtitle: "LONG ISLAND · 1926",
      palette: {
        backdrop: "#0b0b10",
        gold: "#d4af37",
        brass: "#8c6d1f",
        accent: "#f5e6a8",
        ink: "#05050a",
      },
      rayCount: 36,
      archLayers: 5,
      sheenSpeed: 1.1,
      tempo: 1,
    },
    slots: [
      envSlot("title", "string", "THE GREAT GATSBY", "Display title."),
      envSlot("subtitle", "string", "LONG ISLAND · 1926", "Secondary line."),
      envSlot("rayCount", "number", 36, "Sunray count."),
      envSlot("archLayers", "number", 5, "Stepped arch layers."),
      envSlot("sheenSpeed", "number", 1.1, "Gold sheen speed."),
      envSlot("tempo", "number", 1, "Motion tempo multiplier."),
    ],
    selectionMeta: {
      intentSummary:
        "1920s art-deco title card with gold sunrays, stepped arches and a black-tie Gatsby luxury mood.",
      domains: ["art-deco", "luxury", "title-card", "brand"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [48, 240],
      capacity: { textSlots: 2, maxHeadlineChars: 26, acceptsMediaSlot: false },
      tempo: "balanced",
      negativeUseCases: ["playful kids explainer", "neon cyberpunk montage", "dense analytics UI"],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "art-deco.emerald-metropolis",
    algorithmId: "vcg.art.art-deco",
    label: "Emerald Metropolis",
    data: {
      title: "METROPOLIS",
      subtitle: "EMERALD CITY · 1927",
      palette: {
        backdrop: "#04140f",
        gold: "#2fbf8f",
        brass: "#146b4c",
        accent: "#a7f3d0",
        ink: "#010805",
      },
      rayCount: 28,
      archLayers: 4,
      sheenSpeed: 0.8,
      tempo: 0.9,
    },
    slots: [
      envSlot("title", "string", "METROPOLIS", "Display title."),
      envSlot("subtitle", "string", "EMERALD CITY · 1927", "Secondary line."),
      envSlot("rayCount", "number", 28, "Sunray count."),
      envSlot("archLayers", "number", 4, "Stepped arch layers."),
      envSlot("sheenSpeed", "number", 0.8, "Emerald sheen speed."),
      envSlot("tempo", "number", 0.9, "Motion tempo multiplier."),
    ],
    selectionMeta: {
      intentSummary:
        "Emerald art-deco metropolis card with green-gold rays and stepped arches for architectural sci-fi branding.",
      domains: ["art-deco", "architecture", "sci-fi", "brand"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [48, 240],
      capacity: { textSlots: 2, maxHeadlineChars: 26, acceptsMediaSlot: false },
      tempo: "balanced",
      negativeUseCases: ["warm storybook kids content", "hand-drawn ukiyo-e", "sports highlight reel"],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "ukiyo-e.great-wave",
    algorithmId: "vcg.art.ukiyo-e",
    label: "Great Wave",
    data: {
      title: "THE GREAT WAVE",
      subtitle: "OFF KANAGAWA",
      hankoText: "波",
      palette: {
        paper: "#f4e4c1",
        indigo: "#1b3a5c",
        prussian: "#0f2a44",
        foam: "#f8f4e6",
        sun: "#e8c07d",
        vermilion: "#c1352a",
        ink: "#14212e",
      },
      waveLayers: 5,
      sunElevation: 22,
      tempo: 1,
      paperGrain: 0.5,
    },
    slots: [
      envSlot("title", "string", "THE GREAT WAVE", "Display title."),
      envSlot("subtitle", "string", "OFF KANAGAWA", "Secondary line."),
      envSlot("hankoText", "string", "波", "Hanko seal glyph."),
      envSlot("waveLayers", "number", 5, "Layered wave count."),
      envSlot("sunElevation", "number", 22, "Sun elevation in degrees."),
      envSlot("tempo", "number", 1, "Motion tempo multiplier."),
      envSlot("paperGrain", "number", 0.5, "Paper grain strength."),
    ],
    selectionMeta: {
      intentSummary:
        "Ukiyo-e Great Wave title card with indigo layered seas, vermilion accents and woodblock paper grain.",
      domains: ["ukiyo-e", "traditional", "title-card", "documentary"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [48, 240],
      capacity: { textSlots: 2, maxHeadlineChars: 24, acceptsMediaSlot: false },
      tempo: "balanced",
      negativeUseCases: ["neon cyberpunk montage", "corporate SaaS dashboard", "photoreal product shot"],
      originTier: "frontier-distilled",
    },
  },
  {
    id: "ukiyo-e.autumn-fuji",
    algorithmId: "vcg.art.ukiyo-e",
    label: "Autumn Fuji",
    data: {
      title: "AUTUMN FUJI",
      subtitle: "MT. FUJI AT DUSK",
      hankoText: "富",
      palette: {
        paper: "#f7ecd0",
        indigo: "#2c4a6e",
        prussian: "#1e3550",
        foam: "#fdf8ec",
        sun: "#d97742",
        vermilion: "#b23a2c",
        ink: "#1a2430",
      },
      waveLayers: 3,
      sunElevation: 48,
      tempo: 0.7,
      paperGrain: 0.65,
    },
    slots: [
      envSlot("title", "string", "AUTUMN FUJI", "Display title."),
      envSlot("subtitle", "string", "MT. FUJI AT DUSK", "Secondary line."),
      envSlot("hankoText", "string", "富", "Hanko seal glyph."),
      envSlot("waveLayers", "number", 3, "Layered wave count."),
      envSlot("sunElevation", "number", 48, "Sun elevation in degrees."),
      envSlot("tempo", "number", 0.7, "Motion tempo multiplier."),
      envSlot("paperGrain", "number", 0.65, "Paper grain strength."),
    ],
    selectionMeta: {
      intentSummary:
        "Calm ukiyo-e Mount Fuji card at dusk with warm paper grain and a low-contrast woodblock palette.",
      domains: ["ukiyo-e", "traditional", "calm", "documentary"],
      supportedAspects: ALL_ASPECTS,
      recommendedFrames: [60, 300],
      capacity: { textSlots: 2, maxHeadlineChars: 24, acceptsMediaSlot: false },
      tempo: "measured",
      negativeUseCases: ["fast action trailer", "neon nightlife montage", "enterprise analytics"],
      originTier: "frontier-distilled",
    },
  },
];

function styleCandidate(variant) {
  const content = {
    kind: "style-pack",
    packId: variant.id,
    algorithmId: variant.algorithmId,
    variantId: variant.id,
    label: variant.label,
    palette: variant.data.palette,
    data: variant.data,
    // This is a pure-data native art variant, not a pre-built template pack.
    starterInstances: [],
  };
  return {
    id: variant.id,
    version: VERSION,
    kind: "style-pack",
    title: `${variant.label} (${variant.algorithmId})`,
    description: variant.selectionMeta.intentSummary,
    tags: ["style-pack", "native-art", variant.algorithmId.replace("vcg.art.", ""), variant.label.toLowerCase()],
    sourceRepo: `${SRC_REPO}/packages/core/src/style-algorithms`,
    sourceUrl: `https://video-master.local/style-algorithms/${variant.id}`,
    upstreamRef: `${SRC_REPO}@${SRC_COMMIT}#packages/core/src/style-algorithms/variants.ts`,
    commit: SRC_COMMIT,
    license: "Apache-2.0",
    originTier: "frontier-distilled",
    attribution:
      `Video Master native art style variant ${variant.id} ` +
      `(re-authored for video-master-assets under Apache-2.0)`,
    source: { type: "authored" },
    content,
    slots: variant.slots,
    requires: { adapterId: "renderer-native", minAdapterBuild: "2.0.0" },
    selectionMeta: variant.selectionMeta,
    metadata: {
      algorithmId: variant.algorithmId,
      variantId: variant.id,
      pureData: true,
      templateInstances: "none — pure-data native art variant",
      specSource: `${SRC_REPO}@${SRC_COMMIT}`,
    },
  };
}

/* ------------------------------------------------------------------ build */

export function buildSeedCandidates() {
  return [
    ...SKILLS.map(skillCandidate),
    ...ENVIRONMENTS.map(environmentCandidate),
    ...STYLE_VARIANTS.map(styleCandidate),
  ];
}

export function buildSeedPackages({ now = SEED_NOW } = {}) {
  const candidates = buildSeedCandidates();
  const built = [];
  const failures = [];
  for (const candidate of candidates) {
    const result = buildV2Package(candidate, { now });
    if (!result.ok) {
      failures.push({ id: candidate.id, issues: result.issues });
    } else {
      built.push(result.package);
    }
  }
  return { packages: built, failures, candidates };
}

function parseArgs(argv) {
  const args = { root: DEFAULT_ROOT, dryRun: false, check: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--root") args.root = resolvePath(argv[++i] ?? DEFAULT_ROOT);
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--check") args.check = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return args;
}

function resolvePath(path) {
  return resolve(path);
}

const HELP = `Seed the 15 M7-02 V2 packages.

Usage:
  node scripts/seed-v2-packages.mjs [--root <repo>] [--dry-run] [--check]

  6 skills       S-01..S-06                    packages/skills/
  3 environments blender.* PBR stages          packages/environments/
  6 styles       cel-anime / art-deco / ukiyo-e packages/styles/

All candidates pass the 5-step pipeline. Lifecycle is "compiled" (unverified);
no package claims passed:true.`;

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(HELP);
    return 0;
  }
  const { packages, failures } = buildSeedPackages();
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`FAILED ${failure.id}`);
      for (const entry of failure.issues) {
        console.error(`  ${entry.code} ${entry.path}: ${entry.message}`);
      }
    }
    return 1;
  }

  if (args.check) {
    for (const pkg of packages) {
      const full = join(args.root, packageRelativePath(pkg));
      if (!existsSync(full)) {
        console.error(`missing seeded package: ${packageRelativePath(pkg)}`);
        return 1;
      }
      const existing = JSON.parse(readFileSync(full, "utf8"));
      if (existing?.pin?.digest !== pkg.pin.digest) {
        console.error(
          `stale seeded package: ${packageRelativePath(pkg)} (${existing?.pin?.digest} != ${pkg.pin.digest})`,
        );
        return 1;
      }
    }
    console.log(`seed check OK: ${packages.length} packages match their digests`);
    return 0;
  }

  if (!args.dryRun) {
    for (const pkg of packages) writeV2Package(args.root, pkg);
    updateV2Index(args.root, packages, { now: SEED_NOW });
  }

  const byKind = {};
  for (const pkg of packages) byKind[pkg.kind] = (byKind[pkg.kind] ?? 0) + 1;
  console.log(
    `${args.dryRun ? "would write" : "wrote"} ${packages.length} V2 packages ` +
      `(${Object.entries(byKind).map(([k, v]) => `${k}=${v}`).join(" ")})`,
  );
  for (const pkg of packages) {
    console.log(`  ${pkg.pin.id}@${pkg.pin.version} ${pkg.pin.digest} ${pkg.lifecycle.lifecycleStage}`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`seed failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
