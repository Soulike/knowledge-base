# Natural-language prompting for generated still images

## Scope

This document defines model-independent principles for expressing and evaluating
a generated still image as a natural-language prompt and for diagnosing an
existing generation attempt from its prompt, result, or paired iterations. It
owns the separation among intent fit, visual design, prompt specification, and
generator execution; semantic completeness and specificity; multi-subject
binding; image-reference semantics; constraint framing; and prompt-alignment
diagnosis, without prescribing provider syntax, length, or serialization.

## When to update

Update this document when image-model capabilities, provider guidance,
reference-image mechanisms, prompt-alignment evidence, or repeated execution
failures change the model-independent rules for specifying or evaluating a
generated still image.

## Separate the picture, its specification, and its execution

Separate four independent axes before attributing a flaw:

1. **Intent fit:** Does the intended or generated frame answer the user's goal,
   priorities, and hard constraints?
2. **Visual-design quality:** Does the frame work as an image independently of
   any generator?
3. **Prompt-specification quality:** Does the prompt state every material visual
   decision coherently without binding ambiguity?
4. **Generator execution:** Did the target model honor those conditions within
   its capabilities and stochastic variance?

An appealing output can depict the wrong scene; a complete prompt can execute
poorly; a generator can render a weak design faithfully. A single failed sample
is an observation, never proof of a wording defect.

Bound causal claims to available evidence: a prompt alone supports prospective
review only; a result alone supports visual critique and next-prompt design
without blaming uninspected wording. With multiple attempts, pair prompts,
declared input contracts, results, and feedback by iteration—repeated failures
outweigh single stochastic outliers, a defect toggling across one edit isolates
a likely lever, and a dropped requirement in a later draft is a regression, not
evidence that the earlier constraint was unnecessary. State causal confidence
and evidence limits explicitly.

## Write a visible contract

Describe the final visible frame, omitting authoring conversation and
instruction sequences. Convert abstract intent and backstory into observable
carriers (subjects, actions, relationships, setting, composition, light, color,
materials, expression); retain an abstract mood or theme only after its visible
carriers are defined.

Include every dimension that materially controls the frame—artifact form and
controlling idea, target canvas (orientation, aspect ratio, crop, required
negative space), bound people and attributes, action instant and interactions,
viewpoint/depth/hierarchy, setting, medium behavior, and hard invariants—while
omitting inert dimensions and adding image-specific ones. State target canvas in
visible terms (e.g., vertical 2:3 or wide 16:9) even when aspect ratio is also
set externally; when references exist, declare whether a reference controls
composition and crop or adapts to the target canvas.

## Prefer sufficient specificity over length

No prompt length, paragraph layout, or field order is universally optimal:
official guidance spans brief phrases
([Midjourney prompt basics](https://docs.midjourney.com/hc/en-us/articles/32023408776205-Prompt-Basics))
to descriptive captions
([Google Cloud Imagen prompt guide](https://cloud.google.com/vertex-ai/generative-ai/docs/image/img-gen-prompt-guide)).
Use the shortest wording that preserves every material decision and binding.

- **Signal filter:** Include a detail only when it separates the desired image
  from a plausible wrong one; cut repetition, conflicting qualifiers, invisible
  exposition, and focal distractions.
- **Grouping and order:** Establish the controlling frame, keep each person's
  identity and attributes adjacent to their action and placement, and group
  medium, setting, and constraints cleanly. Assume no universal early-word
  weighting unless the target model documents it.
- **Observable language:** Generic quality tokens ("masterpiece," "best
  quality," "4K") and decorative camera brands or arbitrary lens values are
  provider-sensitive and never replace composition, light, material, line,
  color, or focus decisions.

## Bind multiple people and generation feasibility

Text-to-image models routinely fail on exact counts, per-person attribute
binding, left-right and depth placement, intricate physical contact, exact text
or layout, competing multi-reference controls, and overloaded attention budgets
where too many subjects, props, effects, and exclusions claim equal weight.

- **Local binding:** Give each person a stable, visually meaningful label and
  attach appearance, wardrobe, accessories, expression, pose, props, and actions
  locally. Name actor, receiver, object, direction, depth, and contact point
  where pronouns could drift; repeat only a critical binding locally when
  separation creates ownership ambiguity.
- **Spatial compatibility:** Resolve left and right from one viewpoint, separate
  foreground/mid-ground/background, and verify gazes, hands, held objects, and
  body contact can coexist in one frame.
- **Capacity limits and hard gate:** More prose never expands finite
  compositional capacity. Mitigate overload by simplifying the frame, tightening
  local bindings, dropping competing reference roles, prioritizing one focal
  interaction, relaxing non-essential exactness, or splitting incompatible goals
  across images. **Hard gate:** surface any mitigation that alters creative
  intent or a hard constraint to the user—never weaken constraints silently.
  Disclose residual risk when a coherent prompt still relies on
  text-unverifiable fidelity (multiple exact identities, intricate contact,
  dense text, or rigid layout).

## Treat every image input as an explicit semantic contract

Image conditioning varies across providers—general image prompts
([Midjourney image prompts](https://docs.midjourney.com/hc/en-us/articles/32040250122381-Image-Prompts)),
subject customization
([Google Cloud subject customization](https://cloud.google.com/vertex-ai/generative-ai/docs/image/subject-customization)),
style references, and structural controls (pose, depth, edges, or
[composition reference](https://helpx.adobe.com/firefly/web/work-with-images/generate-images/match-image-composition-to-reference-image.html)).
Never assume uniform semantics or support across models.

- **Analysis-only vs. model input:** Translate analysis-only images into
  observable text; a prompt must never rely on an undeclared image.
- **Declared role and adaptation:** For every model-input image, state what it
  controls (identity, character design, wardrobe, pose, interaction,
  composition, setting, color, line, style, or material), what must stay
  recognizable, what adapts, and what is ignored. Avoid redundant transcription
  when the image is authoritative for identity or style; use text for role,
  invariants, disambiguation, and changes.
- **Fidelity boundary:** Exact identity, multiple distinct identities,
  subject-plus-style combinations, and exact structural controls are
  model-dependent; state the contract and disclose uncertainty without promising
  fidelity.

## Express constraints economically

State the desired positive configuration first; add explicit exclusions only for
hard boundaries or likely request-specific failures (portable prose cannot rely
on provider-specific negative prompts, weights, or negation syntax). Check
exclusions for contradiction with positive requirements ("no background detail"
vs. environmental portrait; "no overlap" vs. embrace; "no motion blur" vs. speed
effect), and replace generic defect rosters with a clear target state or narrow
composition-specific constraint.

For required text, quote exact wording with visible placement and treatment,
keep it as short as the artifact allows, and disclose model-dependent rendering
limits.

## Diagnose before rewriting

Classify mismatches along six causal axes before revising:

- **Intent gap:** target goal or priority was never established.
- **Visual-design gap:** frame, pose, relationship, hierarchy, or medium
  treatment is weak or internally incompatible.
- **Research gap:** a factual, cultural, physical, identity, or reference
  decision was guessed or unresolved.
- **Specification gap:** the prompt omits, contradicts, misbinds, or obscures a
  material decision.
- **Input-contract gap:** an image's destination, role, invariant, or permitted
  adaptation is missing or ambiguous.
- **Execution gap:** prompt and inputs are clear, yet the model omits, swaps,
  deforms, or misplaces the requirement.

Observable symptoms—miscounts, migrated wardrobe/props, inverted left-right or
depth placement, implausible contact, dropped low-priority details, identity
mixing, layout failure, and text errors—are diagnostic cues, never automatic
proof of prompt blame. Separate craft defects (unclear hierarchy, unreadable
action, incompatible geometry, accidental emptiness, conflicting light,
incoherent medium) from user-owned aesthetic preferences (rich vs. restrained,
soft vs. dramatic, realistic vs. exaggerated).

Target the smallest high-impact causal set, separating required fixes from
optional refinements and execution limits. Rewrite one complete coherent prompt
when the semantic contract changes (omit conversational patches and appended
keywords); when the prompt is already coherent, report that finding directly
without manufacturing edits to mask model variance or capability limits.
