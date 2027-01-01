# Natural-language prompting for image-to-video generation

## Scope

This document defines model-independent principles for specifying and evaluating
a generated video conditioned on one or more supplied images. It owns the
separation among shot design, prompt specification, invocation controls, and
model execution; source-image role semantics and temporal text contracts;
model-independent feasibility risks; and evidence-bounded diagnosis of
unsatisfactory results.

## When to update

Update this document when image-to-video capabilities, evaluation evidence, or
cross-model prompting practice changes the durable relationship among image
conditions, natural-language motion specification, external generation controls,
temporal quality, and failure diagnosis.

## Separate the shot, its specification, and its execution

Separate four independent layers before assigning blame:

1. **Shot design:** Are performance, motion, staging, camera, timing,
   continuity, and end state coherent?
2. **Prompt specification:** Does the text express every material temporal
   decision without contradiction or binding ambiguity?
3. **Invocation contract:** Does the model receive the intended images in
   supported roles alongside matching duration, aspect ratio, audio mode, and
   external controls?
4. **Model execution:** Did the target generator honor those conditions within
   its capabilities and stochastic variance?

A coherent prompt can fail execution; a generator can render an incoherent shot
faithfully or receive mismatched inputs despite accurate prose. One failed
sample establishes an observation, never its cause. A prompt alone supports
prospective review only; a video alone supports shot critique and next-shot
design without blaming uninspected wording. Across attempts, pair prompts, input
contracts, controls, outputs, and feedback by iteration before treating a change
as causal evidence.

## Understand image conditions before prompting

Supported image roles and valid combinations (initial frame, final frame,
identity/asset reference, style reference) vary by model; file type never
establishes role or support. Separate analysis-only evidence from actual model
inputs and state each input's contribution alongside capability limits.

- **Initial frame:** Authoritative for the visible opening state (subject to
  explicit crop or reframing), never a freeze order—specify intended changes to
  subjects, objects, setting, light, or weather explicitly.
- **Reference-only generation:** Where supported (as in
  [Google's reference-image example](https://ai.google.dev/gemini-api/docs/veo#using-reference-images)),
  specify the opening state in text without an initial frame. Identity,
  wardrobe, asset, or style references govern only their assigned
  properties—never opening pose, framing, or composition unless assigned those
  roles.
- **Final frame:** Constrains the declared ending; never supplies the opening
  state.
- **Selective restatement trap:** Avoid both banning visual description (which
  drops binding and continuity anchors) and full image transcription (which
  wastes attention and invites contradiction). Restate a visible property only
  when it drives motion/interaction, disambiguates actors, conflicts with
  planned change, or must survive a high-risk transition.
- **Reference-video boundary:** Reference-video ingestion is non-universal and
  inconsistent. Keep portable prompts independent of the model receiving a
  failed video, performance reference, or camera reference by expressing needed
  timing, trajectories, performance, composition, and camera behavior in text.

## Write a temporal visible contract

Describe one observable progression from opening state (derived from a declared
initial frame or written under declared references) to an explicit **end
state**. Cover the dimensions that materially control this shot—duration,
orientation/aspect ratio and relation to any initial frame, controlling event,
bound actors/objects, consequential trajectory/speed/pause/follow-through,
ordering and sync across primary and supporting layers, camera relationship,
continuity vs. intentional change, observable end state, and conditional
audio—omitting inert dimensions. Convert abstract shifts into visible
progression ("becoming confident" becomes posture shift, steadier gaze,
controlled breath, deliberate pace, and settled pose) before retaining abstract
mood.

- **Duration as an action budget:** Fit one controlling event plus legible
  supporting changes into the allotted duration; never mask overload with abrupt
  compression, omitted endings, or simultaneous unrelated actions. Express
  temporal order at the lightest granularity that keeps sequence unambiguous
  (direct progression for one action; natural ordering cues or approximate
  seconds only where sequence or pacing would otherwise blur), keeping
  simultaneous secondary motion bound to its primary event.
- **Canvas and technical controls:** State orientation and aspect ratio visibly
  even when configured externally—an input image's shape does not universally
  fix the output canvas. Resolve how crop, extension, or reframing affects
  people, movement paths, look room, protected regions, and ending framing (or
  opening framing for reference-only mode). Mention resolution, frame rate,
  shutter character, slow motion, or time lapse in prose only when they alter
  visible motion or a real delivery need; leave provider ranges and field names
  at the invocation layer.

## Bind motion, camera, continuity, and conditional audio

- **Actors and interactions:** Use stable visible labels binding actor,
  receiver, shared object, direction, contact point, trajectory, and end state
  locally. Across multiple people, distinguish simultaneous from sequential
  action and keep left-right, depth, gaze, overlap, and contact geometry
  compatible throughout motion.
- **Camera and geometry:** Couple camera and subject motion; state a fixed
  camera positively when stationary, and specify direction, energy/speed,
  framing relation, and stopping state for camera moves. Confirm camera path,
  subject path, visible space, duration, and ending coexist geometrically—prose
  cannot rescue impossible space.
- **Continuity and mandatory end state:** Express key invariants (identity,
  anatomy, wardrobe, held objects, line/color treatment, geometry, light
  direction, contact) positively without generic negative-prompt lists.
  Continuity permits living secondary motion (hair, cloth, reflections, shadows,
  weather, handheld motion) while identity and world hold; state intentional
  transformations as controlled transitions so broad stability cues do not block
  them. Every action, transition, camera move, or loop requires a clear end
  state (completes, settles, holds, exits, reaches target framing, or returns
  near start)—beginning a change without reaching its end state is a failed
  temporal contract.
- **Conditional audio:** Native synchronized audio is model- and mode-dependent;
  confirm audio belongs in the artifact and align invocation controls first.
  Bind dialogue, action sounds, ambience, off-screen sources, and music to the
  visual progression; verbatim dialogue requires speaker, exact wording,
  language, delivery, and speech density compatible with duration and mouth
  movement.

## Feasibility risks and hard gates

Model-independent failure risk spikes with: multiple separately bound actors or
actions; intricate touch, occlusion, or object transfer; large pose, viewpoint,
wardrobe, identity, or setting shifts; high-speed motion with sparse
intermediate evidence; competing camera and subject motion; strict paths,
counts, text, or final framing; multiple images controlling overlapping
properties; and dense audio-visual events in short durations.

Mitigate risk by trimming the action budget, tightening local bindings, removing
overlapping image roles, choosing better-matched inputs, relaxing non-essential
exactness, or prioritizing one interaction. **Hard gate:** surface any
mitigation that alters creative intent, image roles, or a hard constraint to the
user—never weaken constraints silently. Disclose residual risk whenever a
coherent contract still exceeds what prose and declared inputs can guarantee.

## Diagnose the observed video before rewriting

Inspect the full accessible video end-to-end and localize failures in time
across: opening-state and image-role fidelity (after any declared crop or
reframing, with no undeclared reference-composition import), intent/prompt
alignment, actor/contact binding, sequence and end-state completion,
subject/world continuity, temporal smoothness (flicker, jumps, deformation),
dynamic fit (preserving intentional stillness while rejecting static output for
dynamic requests), frame-wise medium clarity, and conditional audio sync.

Assign the smallest supported causal gap across seven axes:

- **Intent gap:** target goal or priority was never established.
- **Shot-design gap:** performance, action budget, staging, timing, camera, or
  end state is weak or incompatible.
- **Research gap:** a factual, cultural, physical, performance, photographic,
  animation, or reference decision was guessed or unresolved.
- **Source-material gap:** a declared input conflicts with planned motion, crop,
  identity, interaction, or continuity.
- **Specification gap:** the prompt omits, contradicts, misbinds, or obscures a
  material temporal decision.
- **Invocation gap:** delivered inputs or external controls mismatch the
  semantic contract.
- **Execution gap:** design, inputs, prompt, and invocation are coherent, yet
  the generator fails a requested behavior or quality threshold.

State confidence and separate required fixes from optional refinements. Rewrite
one complete coherent prompt when the semantic contract changes (omit
conversational patches and appended prohibitions); when evidence points only to
model variance or capability limits, report that boundary and recommend an
execution response without inventing a textual defect.
