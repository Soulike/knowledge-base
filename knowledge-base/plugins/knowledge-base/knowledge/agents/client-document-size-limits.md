# Client document size limits for AI agents

## Scope

This document records the empirical UTF-8 byte limits enforced by GitHub
Copilot CLI and OpenAI Codex CLI on Agent-read files, tool output, project
instructions, and explicit Skill injection, alongside their failure modes and
portable sizing rules. Model-facing tool interface design and client-host
configuration fall outside its scope.

## When to update

Update this document when GitHub Copilot CLI changes its built-in file viewer
byte limit, measurement unit, or ranged-read behavior, or when OpenAI Codex CLI
changes its explicit Skill prompt byte cap, truncation behavior, shell or tool
output truncation policy, or project-instruction file cap.

## Evidence boundary

Observed empirically on GitHub Copilot CLI `v1.0.114` and verified in
[`openai/codex` commit `7ce4437`](https://github.com/openai/codex/tree/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193).
Treat these figures as current baselines rather than permanent client
guarantees, and re-verify on client updates.

## Client limits overview

| Client             | Surface                                  | Limit                                                    | Unit            | Observable failure mode                                 |
| ------------------ | ---------------------------------------- | -------------------------------------------------------- | --------------- | ------------------------------------------------------- |
| GitHub Copilot CLI | Unranged file view (`view`)              | `20,480` B (`20 KiB`)                                    | UTF-8 bytes     | Read refused with zero file content returned            |
| OpenAI Codex CLI   | Explicit Skill prompt injection          | `8,000` B                                                | UTF-8 bytes     | Prefix slice only; no inline marker in injected content |
| OpenAI Codex CLI   | Shell / tool output (standard models)    | `~40,000` B (`10,000` approx. tokens at `4` bytes/token) | Approx. UTF-8 B | Middle truncation (`…N tokens truncated…`)              |
| OpenAI Codex CLI   | Shell / tool output (fallback models)    | `10,000` B                                               | UTF-8 bytes     | Middle truncation (`…N bytes truncated…`)               |
| OpenAI Codex CLI   | Project instructions (`AGENTS.md` chain) | `32,768` B (`32 KiB`) combined                           | UTF-8 bytes     | Combined chain truncated/skipped past budget            |

## GitHub Copilot CLI single-file reading

Built-in `view` refuses unranged whole-file reads strictly above `20,480` UTF-8
bytes (`20 * 1,024 = 20 KiB`, backed by `largeOutput.maxSizeBytes`, shared with
temp-file spilling for oversized tool output). On `v1.0.114`, `20,480` B
returned full content; `20,481` B returned zero content with
`"File too large to read at once (20.0 KB)..."`.

- **Strictly UTF-8 bytes:** Multi-byte Unicode (CJK, emoji, symbols at 2–4
  B/char) trips `20,480` B well before `20,480` characters, while a 2,000-line
  `10,000`-byte file succeeds in one read.
- **Unranged `view` is the default path:** Agents following links try unranged
  `view` before `view_range`; after refusal they often inspect only opening
  lines or headings—or abandon the file—silently missing tail rules while
  appearing to have read it.

## OpenAI Codex CLI Skill injection, shell reads, and project docs

- **Silent Skill-prompt prefix truncation (`8,000` UTF-8 B):** On explicit
  `$skill` invocation,
  [`truncate_main_prompt_contents`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/ext/skills/src/render.rs#L1206-L1208)
  slices injected `SKILL.md` on a UTF-8 char boundary at
  [`MAX_SKILL_PROMPT_BYTES = 8_000`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/ext/skills/src/render.rs#L25)
  for both Agent Plugin Skills
  ([`host_prompt.rs`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/ext/skills/src/host_prompt.rs#L84-L88))
  and extension-managed Skills
  ([`extension.rs`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/ext/skills/src/extension.rs#L446-L451)).
  Only a host-side UI/log warning is emitted—**no inline marker appears in
  model-visible `SkillInstructions.contents`**—so tail stopping, verification,
  output, and completion gates silently vanish unless read from disk.
- **Shell/tool output truncation (`~40,000` B standard, `10,000` B fallback):**
  Without a built-in workspace file reader, Codex reads files via
  `shell_command` or `exec_command`. Cataloged `models.json` models apply
  `DEFAULT_MAX_OUTPUT_TOKENS` (`10,000`) × `APPROX_BYTES_PER_TOKEN = 4`
  ([`truncate.rs`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/utils/string/src/truncate.rs#L6),
  `~40,000` B) with middle truncation (`…N tokens truncated…`); uncataloged
  fallback models default to `TruncationPolicyConfig::bytes(10_000)` (`10,000`
  B, [`model_info.rs`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/models-manager/src/model_info.rs#L126)).
  (Executor/cloud `skills.read` paginates separately up to
  `min(512 KiB, truncation_policy * 1.2)` with a `1 MiB` resource limit, while
  ordinary workspace and plugin reads use shell output.)
- **Aggregate `AGENTS.md` chain budget (`32,768` B combined):**
  [`DEFAULT_PROJECT_DOC_MAX_BYTES`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/config/src/config_toml.rs#L76)
  (`project_doc_max_bytes = 32 * 1024`) is shared across the full
  root-to-working-directory chain and active environments
  ([`agents_md.rs`](https://github.com/openai/codex/blob/7ce4437488c69950fe87f1d8ab4b00bdb4bbd193/codex-rs/core/src/agents_md.rs#L69-L165)).
  Once exhausted, nested files are truncated or skipped with only a warning.

## Practical sizing implications for portable documentation and Skills

- **`SKILL.md` `<= 8,000` UTF-8 B (leave edit headroom):** Clears Codex's exact
  silent-truncation cap (no built-in buffer) and Copilot's `20,480` B cap. Keep
  invocation boundaries, primary flow, reference selectors, failure/stopping
  rules, output contracts, and completion criteria in `SKILL.md`; disclose
  branch-only procedures, checklists, templates, and worked examples into
  Skill-local references.
- **On-demand references and guides `<= 20,480` UTF-8 B (`20 KiB`):** Ensures
  single-call unranged Copilot `view` reads and stays below Codex's `~40,000` B
  standard shell limit. Keep high-frequency single-read references `<= 10,000`
  B (or chunked) when targeting uncataloged Codex fallback models.
- **`AGENTS.md` chain `< 32,768` B combined and `<= 20,480` B per file:** Stay
  comfortably below Codex's `32 KiB` root-to-deepest-cwd aggregate cap (two
  `18,000` B files pass per-file checks yet drop nested tail content) while
  keeping each file within Copilot's `20,480` B direct `view` limit.
- **Measure UTF-8 bytes directly; split rather than drop rules:** Check length
  via `wc -c`, `Buffer.byteLength(text, "utf8")`, or
  `len(text.encode("utf-8"))`. Shrink oversized files via progressive
  disclosure or self-contained responsibility splits rather than deleting edge
  cases, preconditions, or stopping rules.
