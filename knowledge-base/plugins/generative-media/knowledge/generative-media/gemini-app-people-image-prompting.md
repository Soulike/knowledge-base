# Gemini App people-image prompting

## Scope

This document defines time-sensitive prompt adaptation and diagnosis guidance
for people-focused still images generated through the Gemini App. It owns
product-surface-specific mitigations expressed in portable natural language,
currently covering recurring fingernail and toenail omission when visible hands
or feet should display them.

## When to update

Update this document when Google changes image generation in the Gemini App, its
available image modes or models, or its prompt-following behavior, or when
repeated representative generations establish, invalidate, or alter an
App-specific prompting risk or mitigation for people-focused images.

## Treat the Gemini App as the execution target

Google's
[Gemini Apps image-generation guidance](https://support.google.com/gemini/answer/14286560)
covers generating and editing images in the App with
[Nano Banana](https://blog.google/products-and-platforms/products/gemini/updated-image-editing-model/)
models. Targeting the Gemini App surface is sufficient to apply this guidance
even when the exact underlying model is unexposed; record an App-visible mode or
model name when shown, without requiring or inferring an unexposed API model ID.
**Surface boundary:** apply strictly to the Gemini App—direct Gemini API or
other developer-surface calls expose distinct model identities, controls, and
execution evidence and fall outside this trigger.

## Evaluate the fingernail and toenail risk conditionally

Treat nail omission as an operational Gemini App heuristic, not a claim that
every model or sample omits nails. Apply the mitigation only when all three hold:

- generation targets the Gemini App;
- one or more hands or feet are framed large enough for individual digits to
  resolve; and
- anatomy, grooming, character design, or styling makes fingernails or toenails
  visibly relevant.

Skip nail wording for nails hidden by gloves or closed footwear, fully occluded
digits, or figures too small for nails to resolve. Respect camera angle: require
anatomically present nails where the angle reveals them, without forcing every
nail toward the camera or forcing bare feet solely to expose toenails.

## Add one positive, locally bound visual requirement

Bind the anatomy clause positively to the named person and exposed hands or feet
adjacent to their pose or appearance so it cannot drift to another figure. Add
manicure, polish, length, color, or stylization only when the design needs them.

Adaptable wording:

> Her exposed hands have anatomically complete fingers with naturally formed
> fingernails rendered where the viewing angle reveals them; her bare feet have
> anatomically complete toes with naturally formed toenails visible where the
> pose and angle permit.

Adapt to actual subject, visibility, medium, and grooming; omit generic defect
lists ("no missing nails") and vague slogans ("perfect hands and feet"). Use
[still-image prompting](still-image-prompting.md#write-a-visible-contract) for
the visible prompt contract, keeping Gemini, Nano Banana, product controls, and
unexposed model details out of the copyable prompt so it stays portable.

## Diagnose the next result from the evidence

Use [still-image diagnosis](still-image-prompting.md#diagnose-before-rewriting)
to separate specification gaps from execution failures. An anatomically accurate
photographic hand or authoritative character-design reference can already imply
visible nails, so an absent nail sentence alone never proves a specification
gap.

- **Unspecified or ambiguous contract:** add the positive local requirement
  above.
- **Already specified, yet omitted:** report a rendering failure without blaming
  prior wording or inflating the clause.
- **Recurring execution failure:** keep the coherent prompt and compare another
  run on the same Gemini App surface and App-visible mode; if the detail remains
  critical and still fails, increase visual opportunity via larger
  figure/extremity scale, less competing detail, a clearer pose, or the App's
  supported image-editing flow. Text alone cannot force a low-resolution or
  occluded detail.
