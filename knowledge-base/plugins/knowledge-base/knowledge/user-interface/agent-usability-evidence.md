# Evidence from Agent usability risk probes

## Scope

This document explains what AI Agents attempting interface tasks can reveal about usability risk and where their evidence stops. It covers task validity, model and browser observation channels, result verification, and the interpretation of Agent behavior when planning or assessing a web interface.

## When to update

Update when evidence about Agent-to-human behavioral correspondence, available model or browser capabilities, or methods for validating Agent task observations changes the conclusions that a probe can support.

## Treat an Agent run as a probe

An Agent's action trace shows whether a specific model, task context, and
observation channel found a plausible route, an ambiguous choice, or a barrier,
nominating design risks for investigation. Agent completion does not establish
human discoverability, and Agent failure does not prove humans will fail:
[UXAgent](https://arxiv.org/abs/2504.09407) frames simulated runs as preparation
for human research, and an
[empirical shopping-session comparison](https://aclanthology.org/2026.acl-long.2034/)
found substantial gaps in step-by-step human-action imitation (measuring
imitation in one domain rather than usability-defect sensitivity).

Ground tasks in user goals, requirements, or use evidence, flagging ungrounded
Agent-proposed tasks as hypotheses. Supply only the goal and minimum relevant
background (domain familiarity, device, prerequisites, test credentials);
withhold design rationale, source code, and prescribed click paths so the run
probes interface discovery rather than instruction-following.

## Separate observation channels and model effects

Visual runs act from rendered screens; semantic runs act from accessible names
and roles (such as [Playwright ARIA snapshots](https://playwright.dev/docs/aria-snapshots)).
Finding a control semantically does not prove visual noticeability, and clicking
an accessible node does not prove keyboard operability. Report the exact screen,
semantic, and keyboard operations exercised. Semantic or keyboard runs can flag
accessibility risks without replacing evaluation with disabled people using
their own assistive technologies ([W3C guidance on involving users](https://www.w3.org/WAI/test-evaluate/involving-users/)).

Pair a reliable browser-capable baseline model with a less capable stress model
that still has the required tools and modalities on equivalent tasks and
starting states. Treat failures isolated to the weaker model as model or tool
leads until corroborated by a visible or semantic interface condition. Never
equate the weaker model to an ordinary user or infer a human problem rate from
Agent failure counts.

## Check the result independently

Declare observable completion evidence before the run, and verify the resulting
page or system state and action trace independently rather than accepting the
tester's self-reported success—a displayed confirmation message does not prove a
persisted booking, sent message, or saved record. Keep brief pre-action
predictions distinct from actions and observed responses; generated explanations
are not direct evidence of human thought.

Attribute suspected problems only as far as the record supports, preserving tool
errors, missing permissions, model misunderstandings, and unsupported
observation channels as separate limitations. Rank credible risks by task
impact, error consequence, recovery cost, and evidence quality, seeking
real-user evidence when consequences or uncertainty warrant it; Agent probes do
not set a universal release threshold.
