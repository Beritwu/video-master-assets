# Video Master Asset Library (`video-master-assets`)

Versioned, security-sanitized asset library for **Video Master**. This repository now carries **two catalogs** with different compatibility guarantees:

- **V2 Catalog** (`catalog/v2-index.json`, mirrored by `catalog/index.json`): **15 verified V2 packages** — 6 StylePacks, 3 Blender Environments and 6 Director Skills. Every entry uses an index-relative `../packages/...` path, carries an exact SHA-256 `digest`, and is produced by the 5-step lossless ingest pipeline (`scripts/ingest-v2-pipeline.mjs`). Payloads are consumable by `@motion/renderer-native` (Chrome CDP + `SelectorPort`), `@motion/renderer-blender` (Cycles) and the `@motion/core` Director Skill engine.
- **Legacy V1 Catalog** (`index.json`): **130 historical packages** preserved unchanged for backward compatibility. Their honest, non-inflated audit classification lives in [`catalog/INVENTORY-130.md`](./catalog/INVENTORY-130.md) and [`catalog/inventory-130-audit.json`](./catalog/inventory-130-audit.json).

**Compatibility references:**

- [V2 + Legacy Compatibility Matrix](./catalog/COMPATIBILITY-MATRIX.md)
- [Legacy 130-Package Inventory Audit](./catalog/INVENTORY-130.md)
- V2 index (raw): `https://raw.githubusercontent.com/Beritwu/video-master-assets/main/catalog/v2-index.json`
- Legacy index (raw): `https://raw.githubusercontent.com/Beritwu/video-master-assets/main/index.json`

- **Architecture**: Strong models act as Director & Asset-Pack Designer; fast/affordable models (e.g. DeepSeek V4.1 Flash) assemble & deliver videos by reusing this library.
- **Security & Licensing**: Strictly permissive open-license sources (MIT / CC0-1.0 / Apache-2.0 / ISC), sanitized/validated against `vcg.vector.scene`; V2 packages are additionally SHA-256 pinned.

## V2 Verified Packages (15)

Read exactly from `catalog/v2-index.json` (`schemaVersion: 2`, `totalCount: 15`, categories `styles: 6`, `environments: 3`, `skills: 6`). `catalog/index.json` mirrors the same rows in the same order. Paths are index-relative; each digest is the exact index `digest` value and equals the SHA-256 of the package's canonical immutable `payload` object (lexicographic-key JSON), verified 15/15 against the files on disk.

| ID | Kind | Version | License | Path | SHA-256 digest |
| --- | --- | --- | --- | --- | --- |
| `art-deco.emerald-metropolis` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/art-deco.emerald-metropolis@1.0.0.json`](./packages/styles/art-deco.emerald-metropolis@1.0.0.json) | `sha256:b22f977bf5f7df7e2af3831513f2c59b8e74efa7ec0574adc03634ddea3d7d29` |
| `art-deco.gatsby-gold` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/art-deco.gatsby-gold@1.0.0.json`](./packages/styles/art-deco.gatsby-gold@1.0.0.json) | `sha256:1ba37047533e97c8dfbb208190d3ec3406249ecec1b68b12d8fd990fb280ab10` |
| `cel-anime.cyber-sunset` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/cel-anime.cyber-sunset@1.0.0.json`](./packages/styles/cel-anime.cyber-sunset@1.0.0.json) | `sha256:a56c5d5363a1ff87710558d3c564ffcec18ef5c835a465d449bfec9715735440` |
| `cel-anime.mecha-dawn` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/cel-anime.mecha-dawn@1.0.0.json`](./packages/styles/cel-anime.mecha-dawn@1.0.0.json) | `sha256:4315bed7ed3f5ecf790d1180426cbe2406e25fa3ab1c5cfec13e9ed22d44584a` |
| `ukiyo-e.autumn-fuji` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/ukiyo-e.autumn-fuji@1.0.0.json`](./packages/styles/ukiyo-e.autumn-fuji@1.0.0.json) | `sha256:ff9953f60e6e444fec58a93495d22304d7ec943217450d439c372a53e8322f4b` |
| `ukiyo-e.great-wave` | `style-pack` | 1.0.0 | Apache-2.0 | [`../packages/styles/ukiyo-e.great-wave@1.0.0.json`](./packages/styles/ukiyo-e.great-wave@1.0.0.json) | `sha256:ce99efad836f69bc4fa240d945e970ad9bb233de087fb01573002e3b4874750f` |
| `blender.frosted-glass-showcase` | `environment` | 1.0.0 | Apache-2.0 | [`../packages/environments/blender.frosted-glass-showcase@1.0.0.json`](./packages/environments/blender.frosted-glass-showcase@1.0.0.json) | `sha256:a5e5b61875e851d9659fa20512991115f6b22997af5a65c71c64f4704cb4f115` |
| `blender.obsidian-metal-data-stage` | `environment` | 1.0.0 | Apache-2.0 | [`../packages/environments/blender.obsidian-metal-data-stage@1.0.0.json`](./packages/environments/blender.obsidian-metal-data-stage@1.0.0.json) | `sha256:27710941a39f2c501633f7c642073032712e2c53e69e582fb3cee7139addf429` |
| `blender.storybook-miniature-diorama` | `environment` | 1.0.0 | Apache-2.0 | [`../packages/environments/blender.storybook-miniature-diorama@1.0.0.json`](./packages/environments/blender.storybook-miniature-diorama@1.0.0.json) | `sha256:fe3e17985504d6e1a7552dbd045a71cfddcdb953cee58d286de5399181d1c356` |
| `skill.S-01-director-storyboard` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-01-director-storyboard@1.0.0.json`](./packages/skills/skill.S-01-director-storyboard@1.0.0.json) | `sha256:af6a921718b059d402cbdde1b002dcd8d558a76073b8bed4565cfd569145864f` |
| `skill.S-02-style-and-asset-router` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-02-style-and-asset-router@1.0.0.json`](./packages/skills/skill.S-02-style-and-asset-router@1.0.0.json) | `sha256:63cd516289531c6e095ae4123b59b22f72424e7dddbf33595602344d904a001d` |
| `skill.S-03-motion-choreography` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-03-motion-choreography@1.0.0.json`](./packages/skills/skill.S-03-motion-choreography@1.0.0.json) | `sha256:ab1daeeeea3af2ec323efe851f6a915d0f9fab91421ead554746e69a7097a621` |
| `skill.S-04-cinematic-ui-dp` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-04-cinematic-ui-dp@1.0.0.json`](./packages/skills/skill.S-04-cinematic-ui-dp@1.0.0.json) | `sha256:069e4ee3329664f1a94e1775cf4761d7fcf6819ab4bc7b93a7b3143e848a4972` |
| `skill.S-05-voice-and-rhythm` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-05-voice-and-rhythm@1.0.0.json`](./packages/skills/skill.S-05-voice-and-rhythm@1.0.0.json) | `sha256:42f07217f76ac6717c1b71879f866239e34f78769e7f75436892c114c6d06c85` |
| `skill.S-06-visual-critic` | `skill` | 1.0.0 | Apache-2.0 | [`../packages/skills/skill.S-06-visual-critic@1.0.0.json`](./packages/skills/skill.S-06-visual-critic@1.0.0.json) | `sha256:6e429351715c9c733be088774efe5acdad15ae5f71de3c4136b260bd5fea7f9a` |

> **Honest status:** every V2 payload is `compiled`, with `verificationStatus: "unverified"` in the index. The SHA-256 digest/path checks pass and real render consumption is proven by the source repo's CLOSURE-S1 tests, but the catalog does not upgrade `compiled` to `verified` without per-package frame-hash proof.

### V2 ingest pipeline (5 lossless steps)

`scripts/ingest-v2-pipeline.mjs` publishes every V2 package through five fail-closed steps: (1) license/origin-tier gate, (2) lossless routing with no synthesized motion and an explicit capability-gap report, (3) parameter-slot and `selectionMeta` validation, (4) honest lifecycle staging (`compiled` / `unverified`, never fabricated `passed: true`), and (5) deterministic canonical-payload digest with immutable publication into `catalog/v2-index.json`.

## Legacy V1 Catalog (130 Packages — Preserved for Compatibility)

The 130 historical packages below are preserved exactly as published. They are **not** retroactively re-rendered or re-verified. `catalog/inventory-130-audit.json` records 0 packages with original source bytes, 0 with real render proof, and 0 independently verified claims; `catalog/INVENTORY-130.md` gives the per-package classification and remediation route.

| Classification | Packages |
| --- | ---: |
| `degraded-color-only` | 39 |
| `degraded-unexecuted-waves` | 71 |
| `unverified-generic-animation` | 20 |
| `review-pending` | 0 |
| **Total** | **130** |

### Legacy V1 catalog tables

### ai-animated-scenes (71)

| ID | Kind | Model Origin | Title | License | Package |
| --- | --- | --- | --- | --- | --- |
| `scene.ai-reviewer` | `recipe` | `claude-opus-5.5` | AI Reviewer Badge | MIT | [scene.ai-reviewer@1.0.0.json](./packages/ai-animated-scenes/scene.ai-reviewer@1.0.0.json) |
| `scene.banner-arena` | `recipe` | `claude-opus-5.5` | Vibe Coding Arena Banner | MIT | [scene.banner-arena@1.0.0.json](./packages/ai-animated-scenes/scene.banner-arena@1.0.0.json) |
| `scene.banner-models` | `recipe` | `claude-opus-5.5` | AI Models Banner | MIT | [scene.banner-models@1.0.0.json](./packages/ai-animated-scenes/scene.banner-models@1.0.0.json) |
| `scene.banner-pills` | `recipe` | `claude-opus-5.5` | AI Coding Tools Banner | MIT | [scene.banner-pills@1.0.0.json](./packages/ai-animated-scenes/scene.banner-pills@1.0.0.json) |
| `scene.banner-workflow` | `recipe` | `claude-opus-5.5` | Agentic Workflow Banner | MIT | [scene.banner-workflow@1.0.0.json](./packages/ai-animated-scenes/scene.banner-workflow@1.0.0.json) |
| `scene.claude-bug-hunting` | `recipe` | `claude-opus-5.5` | Claude Bug Hunting Story | MIT | [scene.claude-bug-hunting@1.0.0.json](./packages/ai-animated-scenes/scene.claude-bug-hunting@1.0.0.json) |
| `scene.claude-code-agent-conductor` | `recipe` | `claude-opus-5.5` | Claude Code Agent Conductor | MIT | [scene.claude-code-agent-conductor@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-agent-conductor@1.0.0.json) |
| `scene.claude-code-balloon-float` | `recipe` | `claude-opus-5.5` | Claude Code Balloon Float | MIT | [scene.claude-code-balloon-float@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-balloon-float@1.0.0.json) |
| `scene.claude-code-branch-swing` | `recipe` | `claude-opus-5.5` | Claude Code Branch Swing | MIT | [scene.claude-code-branch-swing@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-branch-swing@1.0.0.json) |
| `scene.claude-code-breakdance-windmill` | `recipe` | `claude-opus-5.5` | Claude Code Breakdance Windmill | MIT | [scene.claude-code-breakdance-windmill@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-breakdance-windmill@1.0.0.json) |
| `scene.claude-code-bug-hunt` | `recipe` | `claude-opus-5.5` | Claude Code Bug Hunt | MIT | [scene.claude-code-bug-hunt@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-bug-hunt@1.0.0.json) |
| `scene.claude-code-build-sleep` | `recipe` | `claude-opus-5.5` | Claude Code Build Sleep | MIT | [scene.claude-code-build-sleep@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-build-sleep@1.0.0.json) |
| `scene.claude-code-coffee-compile` | `recipe` | `claude-opus-5.5` | Claude Code Coffee Compile | MIT | [scene.claude-code-coffee-compile@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-coffee-compile@1.0.0.json) |
| `scene.claude-code-context-juggle` | `recipe` | `claude-opus-5.5` | Claude Code Context Juggle | MIT | [scene.claude-code-context-juggle@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-context-juggle@1.0.0.json) |
| `scene.claude-code-dj-scratch` | `recipe` | `claude-opus-5.5` | Claude Code DJ Scratch | MIT | [scene.claude-code-dj-scratch@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-dj-scratch@1.0.0.json) |
| `scene.claude-code-focus-lock` | `recipe` | `claude-opus-5.5` | Claude Code Focus Lock | MIT | [scene.claude-code-focus-lock@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-focus-lock@1.0.0.json) |
| `scene.claude-code-git-merge` | `recipe` | `claude-opus-5.5` | Claude Code Git Merge | MIT | [scene.claude-code-git-merge@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-git-merge@1.0.0.json) |
| `scene.claude-code-incident-response` | `recipe` | `claude-opus-5.5` | Claude Code Incident Response | MIT | [scene.claude-code-incident-response@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-incident-response@1.0.0.json) |
| `scene.claude-code-jack-in-the-box` | `recipe` | `claude-opus-5.5` | Claude Code Jack-In-The-Box | MIT | [scene.claude-code-jack-in-the-box@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-jack-in-the-box@1.0.0.json) |
| `scene.claude-code-magician-hat` | `recipe` | `claude-opus-5.5` | Claude Code Magician Hat | MIT | [scene.claude-code-magician-hat@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-magician-hat@1.0.0.json) |
| `scene.claude-code-memory-search` | `recipe` | `claude-opus-5.5` | Claude Code Memory Search | MIT | [scene.claude-code-memory-search@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-memory-search@1.0.0.json) |
| `scene.claude-code-ninja-dash` | `recipe` | `claude-opus-5.5` | Claude Code Ninja Dash | MIT | [scene.claude-code-ninja-dash@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-ninja-dash@1.0.0.json) |
| `scene.claude-code-package-drop` | `recipe` | `claude-opus-5.5` | Claude Code Package Drop | MIT | [scene.claude-code-package-drop@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-package-drop@1.0.0.json) |
| `scene.claude-code-pair-session` | `recipe` | `claude-opus-5.5` | Claude Code Pair Session | MIT | [scene.claude-code-pair-session@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-pair-session@1.0.0.json) |
| `scene.claude-code-pinball-bumper` | `recipe` | `claude-opus-5.5` | Claude Code Pinball Bumper | MIT | [scene.claude-code-pinball-bumper@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-pinball-bumper@1.0.0.json) |
| `scene.claude-code-prompt-fishing` | `recipe` | `claude-opus-5.5` | Claude Code Prompt Fishing | MIT | [scene.claude-code-prompt-fishing@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-prompt-fishing@1.0.0.json) |
| `scene.claude-code-refactor-pull` | `recipe` | `claude-opus-5.5` | Claude Code Refactor Pull | MIT | [scene.claude-code-refactor-pull@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-refactor-pull@1.0.0.json) |
| `scene.claude-code-release-launch` | `recipe` | `claude-opus-5.5` | Claude Code Release Launch | MIT | [scene.claude-code-release-launch@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-release-launch@1.0.0.json) |
| `scene.claude-code-review-pass` | `recipe` | `claude-opus-5.5` | Claude Code Review Pass | MIT | [scene.claude-code-review-pass@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-review-pass@1.0.0.json) |
| `scene.claude-code-review` | `recipe` | `claude-opus-5.5` | Claude Code Review Story | MIT | [scene.claude-code-review@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-review@1.0.0.json) |
| `scene.claude-code-skate-grind` | `recipe` | `claude-opus-5.5` | Claude Code Skate Grind | MIT | [scene.claude-code-skate-grind@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-skate-grind@1.0.0.json) |
| `scene.claude-code-terminal-sprint` | `recipe` | `claude-opus-5.5` | Claude Code Terminal Sprint | MIT | [scene.claude-code-terminal-sprint@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-terminal-sprint@1.0.0.json) |
| `scene.claude-code-test-lab` | `recipe` | `claude-opus-5.5` | Claude Code Test Lab | MIT | [scene.claude-code-test-lab@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-test-lab@1.0.0.json) |
| `scene.claude-code-token-rain` | `recipe` | `claude-opus-5.5` | Claude Code Token Rain | MIT | [scene.claude-code-token-rain@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-token-rain@1.0.0.json) |
| `scene.claude-code-trampoline-bounce` | `recipe` | `claude-opus-5.5` | Claude Code Trampoline Bounce | MIT | [scene.claude-code-trampoline-bounce@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-trampoline-bounce@1.0.0.json) |
| `scene.claude-code-victory-dance` | `recipe` | `claude-opus-5.5` | Claude Code Victory Dance | MIT | [scene.claude-code-victory-dance@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-victory-dance@1.0.0.json) |
| `scene.claude-code-weightlifter` | `recipe` | `claude-opus-5.5` | Claude Code Weightlifter | MIT | [scene.claude-code-weightlifter@1.0.0.json](./packages/ai-animated-scenes/scene.claude-code-weightlifter@1.0.0.json) |
| `scene.claude-coffee-break` | `recipe` | `claude-opus-5.5` | Claude Coffee Break Story | MIT | [scene.claude-coffee-break@1.0.0.json](./packages/ai-animated-scenes/scene.claude-coffee-break@1.0.0.json) |
| `scene.claude-context-overflow` | `recipe` | `claude-opus-5.5` | Claude Context Overflow Story | MIT | [scene.claude-context-overflow@1.0.0.json](./packages/ai-animated-scenes/scene.claude-context-overflow@1.0.0.json) |
| `scene.claude-debugging` | `recipe` | `claude-opus-5.5` | Claude Debugging Scene | MIT | [scene.claude-debugging@1.0.0.json](./packages/ai-animated-scenes/scene.claude-debugging@1.0.0.json) |
| `scene.claude-deep-thinking` | `recipe` | `claude-opus-5.5` | Claude Deep Thinking Story | MIT | [scene.claude-deep-thinking@1.0.0.json](./packages/ai-animated-scenes/scene.claude-deep-thinking@1.0.0.json) |
| `scene.claude-jumping` | `recipe` | `claude-opus-5.5` | Claude Jumping Community Mascot | MIT | [scene.claude-jumping@1.0.0.json](./packages/ai-animated-scenes/scene.claude-jumping@1.0.0.json) |
| `scene.claude-mascot` | `character` | `claude-opus-5.5` | Claude Community Mascot | MIT | [scene.claude-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.claude-mascot@1.0.0.json) |
| `scene.claude-orchestrating` | `recipe` | `claude-opus-5.5` | Claude Orchestrating Story | MIT | [scene.claude-orchestrating@1.0.0.json](./packages/ai-animated-scenes/scene.claude-orchestrating@1.0.0.json) |
| `scene.claude-pair-programming` | `recipe` | `claude-opus-5.5` | Claude Pair Programming Story | MIT | [scene.claude-pair-programming@1.0.0.json](./packages/ai-animated-scenes/scene.claude-pair-programming@1.0.0.json) |
| `scene.claude-prompt-engineering` | `recipe` | `claude-opus-5.5` | Claude Prompt Engineering Story | MIT | [scene.claude-prompt-engineering@1.0.0.json](./packages/ai-animated-scenes/scene.claude-prompt-engineering@1.0.0.json) |
| `scene.claude-refactoring` | `recipe` | `claude-opus-5.5` | Claude Refactoring Story | MIT | [scene.claude-refactoring@1.0.0.json](./packages/ai-animated-scenes/scene.claude-refactoring@1.0.0.json) |
| `scene.claude-shipping` | `recipe` | `claude-opus-5.5` | Claude Shipping Story | MIT | [scene.claude-shipping@1.0.0.json](./packages/ai-animated-scenes/scene.claude-shipping@1.0.0.json) |
| `scene.claude-sleeping` | `recipe` | `claude-opus-5.5` | Claude Sleeping Scene | MIT | [scene.claude-sleeping@1.0.0.json](./packages/ai-animated-scenes/scene.claude-sleeping@1.0.0.json) |
| `scene.claude-speaking` | `recipe` | `claude-opus-5.5` | Claude Speaking Scene | MIT | [scene.claude-speaking@1.0.0.json](./packages/ai-animated-scenes/scene.claude-speaking@1.0.0.json) |
| `scene.codex-hallucinating` | `recipe` | `claude-opus-5.5` | Codex Hallucination Scene | MIT | [scene.codex-hallucinating@1.0.0.json](./packages/ai-animated-scenes/scene.codex-hallucinating@1.0.0.json) |
| `scene.codex-jumping` | `recipe` | `claude-opus-5.5` | Codex Jumping Scene | MIT | [scene.codex-jumping@1.0.0.json](./packages/ai-animated-scenes/scene.codex-jumping@1.0.0.json) |
| `scene.codex-mascot` | `character` | `claude-opus-5.5` | Codex Community Mascot | MIT | [scene.codex-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.codex-mascot@1.0.0.json) |
| `scene.codex-speaking` | `recipe` | `claude-opus-5.5` | Codex Speaking Scene | MIT | [scene.codex-speaking@1.0.0.json](./packages/ai-animated-scenes/scene.codex-speaking@1.0.0.json) |
| `scene.context-exceeded` | `recipe` | `claude-opus-5.5` | Context Window Badge | MIT | [scene.context-exceeded@1.0.0.json](./packages/ai-animated-scenes/scene.context-exceeded@1.0.0.json) |
| `scene.copilot-mascot` | `character` | `claude-opus-5.5` | Copilot Community Mascot | MIT | [scene.copilot-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.copilot-mascot@1.0.0.json) |
| `scene.copilot-ninja` | `recipe` | `claude-opus-5.5` | Copilot Ninja Scene | MIT | [scene.copilot-ninja@1.0.0.json](./packages/ai-animated-scenes/scene.copilot-ninja@1.0.0.json) |
| `scene.cursor-mascot` | `character` | `claude-opus-5.5` | Cursor Community Mascot | MIT | [scene.cursor-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.cursor-mascot@1.0.0.json) |
| `scene.cursor-rage-autotab` | `recipe` | `claude-opus-5.5` | Cursor Auto-Tab Scene | MIT | [scene.cursor-rage-autotab@1.0.0.json](./packages/ai-animated-scenes/scene.cursor-rage-autotab@1.0.0.json) |
| `scene.deepseek-diving` | `recipe` | `claude-opus-5.5` | DeepSeek Diving Scene | MIT | [scene.deepseek-diving@1.0.0.json](./packages/ai-animated-scenes/scene.deepseek-diving@1.0.0.json) |
| `scene.deepseek-mascot` | `character` | `claude-opus-5.5` | DeepSeek Community Mascot | MIT | [scene.deepseek-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.deepseek-mascot@1.0.0.json) |
| `scene.deepseek-suite-hd` | `recipe` | `claude-opus-5.5` | DeepSeek Suite HD Banner | MIT | [scene.deepseek-suite-hd@1.0.0.json](./packages/ai-animated-scenes/scene.deepseek-suite-hd@1.0.0.json) |
| `scene.gemini-jumping` | `recipe` | `claude-opus-5.5` | Gemini Jumping Scene | MIT | [scene.gemini-jumping@1.0.0.json](./packages/ai-animated-scenes/scene.gemini-jumping@1.0.0.json) |
| `scene.gemini-levitating` | `recipe` | `claude-opus-5.5` | Gemini Levitating Scene | MIT | [scene.gemini-levitating@1.0.0.json](./packages/ai-animated-scenes/scene.gemini-levitating@1.0.0.json) |
| `scene.gemini-mascot` | `character` | `claude-opus-5.5` | Gemini Community Mascot | MIT | [scene.gemini-mascot@1.0.0.json](./packages/ai-animated-scenes/scene.gemini-mascot@1.0.0.json) |
| `scene.gemini-speaking` | `recipe` | `claude-opus-5.5` | Gemini Speaking Scene | MIT | [scene.gemini-speaking@1.0.0.json](./packages/ai-animated-scenes/scene.gemini-speaking@1.0.0.json) |
| `scene.prompt-pray` | `recipe` | `claude-opus-5.5` | Prompt and Pray Badge | MIT | [scene.prompt-pray@1.0.0.json](./packages/ai-animated-scenes/scene.prompt-pray@1.0.0.json) |
| `scene.refactored-claude` | `recipe` | `claude-opus-5.5` | Refactored Code Badge | MIT | [scene.refactored-claude@1.0.0.json](./packages/ai-animated-scenes/scene.refactored-claude@1.0.0.json) |
| `scene.vibe-certified` | `recipe` | `claude-opus-5.5` | Vibe Coding Certified Badge | MIT | [scene.vibe-certified@1.0.0.json](./packages/ai-animated-scenes/scene.vibe-certified@1.0.0.json) |
| `scene.yolo-deploy` | `recipe` | `claude-opus-5.5` | YOLO Deploy Badge | MIT | [scene.yolo-deploy@1.0.0.json](./packages/ai-animated-scenes/scene.yolo-deploy@1.0.0.json) |
| `scene.zero-human` | `recipe` | `claude-opus-5.5` | Zero Human Code Badge | MIT | [scene.zero-human@1.0.0.json](./packages/ai-animated-scenes/scene.zero-human@1.0.0.json) |

### astra-6 (1)

| ID | Kind | Model Origin | Title | License | Package |
| --- | --- | --- | --- | --- | --- |
| `scene.astra-showcase-banner` | `recipe` | `gpt-6-astra` | Awesome GPT-6 Astra | CC0-1.0 | [scene.astra-showcase-banner@1.0.0.json](./packages/astra-6/scene.astra-showcase-banner@1.0.0.json) |

### fable-5-2 (1)

| ID | Kind | Model Origin | Title | License | Package |
| --- | --- | --- | --- | --- | --- |
| `scene.fable-showcase-banner` | `recipe` | `claude-fable-5.2` | Awesome Fable 5.2 — Banner | CC0-1.0 | [scene.fable-showcase-banner@1.0.0.json](./packages/fable-5-2/scene.fable-showcase-banner@1.0.0.json) |

### opus-5-5 (18)

| ID | Kind | Model Origin | Title | License | Package |
| --- | --- | --- | --- | --- | --- |
| `scene.claude-svg-accent-card` | `recipe` | `claude-opus-5.5` | Accent card | MIT | [scene.claude-svg-accent-card@1.0.0.json](./packages/opus-5-5/scene.claude-svg-accent-card@1.0.0.json) |
| `scene.claude-svg-bounce-char` | `character` | `claude-opus-5.5` | Bouncing pixel character | MIT | [scene.claude-svg-bounce-char@1.0.0.json](./packages/opus-5-5/scene.claude-svg-bounce-char@1.0.0.json) |
| `scene.claude-svg-brand-cover` | `recipe` | `claude-opus-5.5` | Your Name — animated brand cover | MIT | [scene.claude-svg-brand-cover@1.0.0.json](./packages/opus-5-5/scene.claude-svg-brand-cover@1.0.0.json) |
| `scene.claude-svg-claude-jumping` | `character` | `claude-opus-5.5` | Claude character jumping | MIT | [scene.claude-svg-claude-jumping@1.0.0.json](./packages/opus-5-5/scene.claude-svg-claude-jumping@1.0.0.json) |
| `scene.claude-svg-claude-speaking` | `character` | `claude-opus-5.5` | Claude character speaking | MIT | [scene.claude-svg-claude-speaking@1.0.0.json](./packages/opus-5-5/scene.claude-svg-claude-speaking@1.0.0.json) |
| `scene.claude-svg-codex-jumping` | `character` | `claude-opus-5.5` | Codex character jumping | MIT | [scene.claude-svg-codex-jumping@1.0.0.json](./packages/opus-5-5/scene.claude-svg-codex-jumping@1.0.0.json) |
| `scene.claude-svg-codex-speaking` | `character` | `claude-opus-5.5` | Codex character speaking | MIT | [scene.claude-svg-codex-speaking@1.0.0.json](./packages/opus-5-5/scene.claude-svg-codex-speaking@1.0.0.json) |
| `scene.claude-svg-drift-field` | `recipe` | `claude-opus-5.5` | Drifting accent field | MIT | [scene.claude-svg-drift-field@1.0.0.json](./packages/opus-5-5/scene.claude-svg-drift-field@1.0.0.json) |
| `scene.claude-svg-film-strip` | `recipe` | `claude-opus-5.5` | Film strip and cross-fade | MIT | [scene.claude-svg-film-strip@1.0.0.json](./packages/opus-5-5/scene.claude-svg-film-strip@1.0.0.json) |
| `scene.claude-svg-gleam-banner` | `recipe` | `claude-opus-5.5` | Gleam banner | MIT | [scene.claude-svg-gleam-banner@1.0.0.json](./packages/opus-5-5/scene.claude-svg-gleam-banner@1.0.0.json) |
| `scene.claude-svg-gradient-cover` | `recipe` | `claude-opus-5.5` | Your Name — gradient cover | MIT | [scene.claude-svg-gradient-cover@1.0.0.json](./packages/opus-5-5/scene.claude-svg-gradient-cover@1.0.0.json) |
| `scene.claude-svg-hero-strip` | `recipe` | `claude-opus-5.5` | your-project — hero banner | MIT | [scene.claude-svg-hero-strip@1.0.0.json](./packages/opus-5-5/scene.claude-svg-hero-strip@1.0.0.json) |
| `scene.claude-svg-pill-chan-meng` | `recipe` | `claude-opus-5.5` | Chan Meng | MIT | [scene.claude-svg-pill-chan-meng@1.0.0.json](./packages/opus-5-5/scene.claude-svg-pill-chan-meng@1.0.0.json) |
| `scene.claude-svg-pill-install` | `recipe` | `claude-opus-5.5` | Install | MIT | [scene.claude-svg-pill-install@1.0.0.json](./packages/opus-5-5/scene.claude-svg-pill-install@1.0.0.json) |
| `scene.claude-svg-pill-see-the-cards` | `recipe` | `claude-opus-5.5` | See the cards | MIT | [scene.claude-svg-pill-see-the-cards@1.0.0.json](./packages/opus-5-5/scene.claude-svg-pill-see-the-cards@1.0.0.json) |
| `scene.claude-svg-project-card` | `recipe` | `claude-opus-5.5` | Animation Studio: Your repo in. A moving card out. One SVG that plays inside a README. An agent is asked for a README card, reads the product, builds it and… | MIT | [scene.claude-svg-project-card@1.0.0.json](./packages/opus-5-5/scene.claude-svg-project-card@1.0.0.json) |
| `scene.claude-svg-purple-robot-jumping` | `character` | `claude-opus-5.5` | Purple robot jumping | MIT | [scene.claude-svg-purple-robot-jumping@1.0.0.json](./packages/opus-5-5/scene.claude-svg-purple-robot-jumping@1.0.0.json) |
| `scene.claude-svg-repo-hero` | `recipe` | `claude-opus-5.5` | project-name — repo banner | MIT | [scene.claude-svg-repo-hero@1.0.0.json](./packages/opus-5-5/scene.claude-svg-repo-hero@1.0.0.json) |

### style-packs (39)

| ID | Kind | Model Origin | Title | License | Package |
| --- | --- | --- | --- | --- | --- |
| `style.art-deco` | `style-pack` | `claude-fable-5.2` | Art deco (Print and craft) | MIT | [style.art-deco@1.0.0.json](./packages/style-packs/style.art-deco@1.0.0.json) |
| `style.blueprint` | `style-pack` | `claude-fable-5.2` | Blueprint (Drawn on a board) | MIT | [style.blueprint@1.0.0.json](./packages/style-packs/style.blueprint@1.0.0.json) |
| `style.brick-toy` | `style-pack` | `claude-fable-5.2` | Brick toy (3D look) | MIT | [style.brick-toy@1.0.0.json](./packages/style-packs/style.brick-toy@1.0.0.json) |
| `style.cel-anime-80s` | `style-pack` | `claude-fable-5.2` | 80s cel anime (Cartoon) | MIT | [style.cel-anime-80s@1.0.0.json](./packages/style-packs/style.cel-anime-80s@1.0.0.json) |
| `style.cel-line-boil` | `style-pack` | `claude-fable-5.2` | Cel line boil (Hand-drawn and painted) | MIT | [style.cel-line-boil@1.0.0.json](./packages/style-packs/style.cel-line-boil@1.0.0.json) |
| `style.chalkboard` | `style-pack` | `claude-fable-5.2` | Chalkboard (Drawn on a board) | MIT | [style.chalkboard@1.0.0.json](./packages/style-packs/style.chalkboard@1.0.0.json) |
| `style.circuit-board` | `style-pack` | `claude-fable-5.2` | Circuit board (Screens and science) | MIT | [style.circuit-board@1.0.0.json](./packages/style-packs/style.circuit-board@1.0.0.json) |
| `style.claymation` | `style-pack` | `claude-fable-5.2` | Claymation (3D look) | MIT | [style.claymation@1.0.0.json](./packages/style-packs/style.claymation@1.0.0.json) |
| `style.crayon-book` | `style-pack` | `claude-fable-5.2` | Crayon book (Hand-drawn and painted) | MIT | [style.crayon-book@1.0.0.json](./packages/style-packs/style.crayon-book@1.0.0.json) |
| `style.cut-out` | `style-pack` | `claude-fable-5.2` | Cut-out collage (Paper and puppets) | MIT | [style.cut-out@1.0.0.json](./packages/style-packs/style.cut-out@1.0.0.json) |
| `style.engraving` | `style-pack` | `claude-fable-5.2` | Engraving (Print and craft) | MIT | [style.engraving@1.0.0.json](./packages/style-packs/style.engraving@1.0.0.json) |
| `style.flat-vector` | `style-pack` | `claude-fable-5.2` | Flat vector (Cartoon) | MIT | [style.flat-vector@1.0.0.json](./packages/style-packs/style.flat-vector@1.0.0.json) |
| `style.generative-abstract` | `style-pack` | `claude-fable-5.2` | Generative abstract (Abstract) | MIT | [style.generative-abstract@1.0.0.json](./packages/style-packs/style.generative-abstract@1.0.0.json) |
| `style.glass-product` | `style-pack` | `claude-fable-5.2` | Glass product (3D look) | MIT | [style.glass-product@1.0.0.json](./packages/style-packs/style.glass-product@1.0.0.json) |
| `style.hand-drawn` | `style-pack` | `claude-fable-5.2` | Hand-drawn pencil sketch (Hand-drawn and painted) | MIT | [style.hand-drawn@1.0.0.json](./packages/style-packs/style.hand-drawn@1.0.0.json) |
| `style.hologram-hud` | `style-pack` | `claude-fable-5.2` | Hologram HUD (Screens and science) | MIT | [style.hologram-hud@1.0.0.json](./packages/style-packs/style.hologram-hud@1.0.0.json) |
| `style.lidar-survey` | `style-pack` | `claude-fable-5.2` | Lidar survey (3D look) | MIT | [style.lidar-survey@1.0.0.json](./packages/style-packs/style.lidar-survey@1.0.0.json) |
| `style.liquid-motion` | `style-pack` | `claude-fable-5.2` | Liquid motion (Abstract) | MIT | [style.liquid-motion@1.0.0.json](./packages/style-packs/style.liquid-motion@1.0.0.json) |
| `style.low-poly-island` | `style-pack` | `claude-fable-5.2` | Low-poly island (3D look) | MIT | [style.low-poly-island@1.0.0.json](./packages/style-packs/style.low-poly-island@1.0.0.json) |
| `style.math-diagram` | `style-pack` | `claude-fable-5.2` | Math diagram (Graphic and explainer) | MIT | [style.math-diagram@1.0.0.json](./packages/style-packs/style.math-diagram@1.0.0.json) |
| `style.memphis-diorama` | `style-pack` | `claude-fable-5.2` | Memphis diorama (Graphic and explainer) | MIT | [style.memphis-diorama@1.0.0.json](./packages/style-packs/style.memphis-diorama@1.0.0.json) |
| `style.microscope` | `style-pack` | `claude-fable-5.2` | Microscope (Screens and science) | MIT | [style.microscope@1.0.0.json](./packages/style-packs/style.microscope@1.0.0.json) |
| `style.newsreel` | `style-pack` | `claude-fable-5.2` | Newsreel (Cinema eras) | MIT | [style.newsreel@1.0.0.json](./packages/style-packs/style.newsreel@1.0.0.json) |
| `style.notepad-doodle` | `style-pack` | `claude-fable-5.2` | Notepad doodle (Drawn on a board) | MIT | [style.notepad-doodle@1.0.0.json](./packages/style-packs/style.notepad-doodle@1.0.0.json) |
| `style.one-line` | `style-pack` | `claude-fable-5.2` | One line (Hand-drawn and painted) | MIT | [style.one-line@1.0.0.json](./packages/style-packs/style.one-line@1.0.0.json) |
| `style.paper-pop-up` | `style-pack` | `claude-fable-5.2` | Paper pop-up (Paper and puppets) | MIT | [style.paper-pop-up@1.0.0.json](./packages/style-packs/style.paper-pop-up@1.0.0.json) |
| `style.pixel-art-rpg` | `style-pack` | `claude-fable-5.2` | Pixel art RPG (Screens and science) | MIT | [style.pixel-art-rpg@1.0.0.json](./packages/style-packs/style.pixel-art-rpg@1.0.0.json) |
| `style.red-papercut` | `style-pack` | `claude-fable-5.2` | Red papercut (Paper and puppets) | MIT | [style.red-papercut@1.0.0.json](./packages/style-packs/style.red-papercut@1.0.0.json) |
| `style.shadow-puppet` | `style-pack` | `claude-fable-5.2` | Shadow puppet (Paper and puppets) | MIT | [style.shadow-puppet@1.0.0.json](./packages/style-packs/style.shadow-puppet@1.0.0.json) |
| `style.silent-film` | `style-pack` | `claude-fable-5.2` | Silent film (Cinema eras) | MIT | [style.silent-film@1.0.0.json](./packages/style-packs/style.silent-film@1.0.0.json) |
| `style.silkscreen-poster` | `style-pack` | `claude-fable-5.2` | Silkscreen poster (Print and craft) | MIT | [style.silkscreen-poster@1.0.0.json](./packages/style-packs/style.silkscreen-poster@1.0.0.json) |
| `style.stained-glass` | `style-pack` | `claude-fable-5.2` | Stained glass (Print and craft) | MIT | [style.stained-glass@1.0.0.json](./packages/style-packs/style.stained-glass@1.0.0.json) |
| `style.stick-figure` | `style-pack` | `claude-fable-5.2` | Stick figure (Cartoon) | MIT | [style.stick-figure@1.0.0.json](./packages/style-packs/style.stick-figure@1.0.0.json) |
| `style.sticker-explainer` | `style-pack` | `claude-fable-5.2` | Sticker explainer (Graphic and explainer) | MIT | [style.sticker-explainer@1.0.0.json](./packages/style-packs/style.sticker-explainer@1.0.0.json) |
| `style.ukiyo-e` | `style-pack` | `claude-fable-5.2` | Ukiyo-e (Print and craft) | MIT | [style.ukiyo-e@1.0.0.json](./packages/style-packs/style.ukiyo-e@1.0.0.json) |
| `style.urban-sketch` | `style-pack` | `claude-fable-5.2` | Urban sketch (Hand-drawn and painted) | MIT | [style.urban-sketch@1.0.0.json](./packages/style-packs/style.urban-sketch@1.0.0.json) |
| `style.watercolour` | `style-pack` | `claude-fable-5.2` | Watercolour (Hand-drawn and painted) | MIT | [style.watercolour@1.0.0.json](./packages/style-packs/style.watercolour@1.0.0.json) |
| `style.whiteboard` | `style-pack` | `claude-fable-5.2` | Whiteboard (Drawn on a board) | MIT | [style.whiteboard@1.0.0.json](./packages/style-packs/style.whiteboard@1.0.0.json) |
| `style.woodcut` | `style-pack` | `claude-fable-5.2` | Woodcut (Print and craft) | MIT | [style.woodcut@1.0.0.json](./packages/style-packs/style.woodcut@1.0.0.json) |
