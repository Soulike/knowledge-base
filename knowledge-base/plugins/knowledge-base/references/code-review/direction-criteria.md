# Direction and approach-viability criteria

## Scope

This reference owns pure, mode-neutral direction and approach-viability
criteria: the four direction checks, the concrete-evidence direction blocking
bar, direction-level framing, and the anti-gatekeeping guardrail. Read this
file **in isolation before loading structural design lenses or domain
checklists** so local mechanism details do not crowd out higher-order premise,
alignment, strategy, or lifecycle-ROI defects. Judge every maintained artifact
(code, tests, CI, docs, Agent Skills, config) strictly from observable
evidence—never by author—scaling inspection proportionately without bypassing
small scopes. Calling workflows own context reconciliation, trust-tier
separation, early-stop or deferral mechanics, and output formatting.

## When to update

Update this reference when real reviews expose a gap in necessity,
purpose–behavior alignment, strategy-level approach viability, lifecycle net
ROI, the direction blocking bar, or anti-gatekeeping calibration.

## Four direction checks

Evaluate whether the subject is justified and viable at the direction and
paradigm level. Route structural and component design (library or parser
selection, helper abstractions, module or file splitting, local control flow)
to structural design lenses, and route localized coding or edge-case bugs
inside a genuinely wired, aligned solution (boundary errors, off-by-one or
partial-input faults, incomplete case handling) to domain checklists rather
than direction checks. Linked canonical guidance below is an **on-demand
conditional read**: reuse loaded units and open an unread link only when its
subject or a candidate defect appears in scope.

1. **Necessity:** Test whether an authoritative requirement or a concrete
   observable problem, failure mode, or active consumer justifies introducing
   or retaining permanent code, tests, automation, configuration, or
   documentation, consulting
   [Establish necessity and choose the simplest sound design first](../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first)
   and (for docs)
   [Justify the maintained document](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document).
   Flag speculative permanent machinery, duplicate solutions to an
   already-satisfied need or contract, or ungrounded churn lacking a real
   problem in governing contracts or supplied requirements. When a real goal
   and viable approach remain sound, excess implementation, test, or harness
   choices belong to structural design; machinery alone does not establish
   missing necessity.
2. **Purpose–Behavior Alignment:** Whenever a subject targets an authoritative
   requirement, declared contract, or stated goal, verify at the direction and
   capability level that its independently observed behavior actually
   implements that goal. Flag phantom or unwired implementations (actual
   behavior leaves the targeted problem intact), omitted core capabilities
   required by the stated goal, material contradictions against stated
   invariants or contracts, and goal drift (altering unrelated behavior or
   solving a materially different problem than authorized or stated).
3. **Strategy-Level Approach Viability:** Test whether the chosen paradigm or
   high-level mechanism can fundamentally satisfy the goal's invariants
   independently of local library or tool choices:
   - **Soundness / false negatives:** Construct a realistic failure of the
     claimed goal in the failure domain the mechanism purports to guard (such
     as a runtime state divergence, dynamic path, boundary violation, or
     bypassable input) and test whether the mechanism still passes or misses
     it. A mechanism that cannot observe or enforce the failure class it claims
     to guard is structurally unsound.
   - **Structure-insensitivity / false positives:** Construct a routine,
     behavior-preserving internal change (such as renaming an internal symbol,
     extracting a helper, reordering independent steps, or using valid
     alternate syntax) and test whether it breaks the mechanism or forces
     lockstep edits across unrelated owners. High fragility under valid
     internal evolution signals a change-detector maintenance trap.
   - **Mechanism-upgrade invariance:** Whenever a weak local tool or
     implementation detail draws attention, ask whether replacing that local
     tool or library with the best established option available would still
     leave the fundamental soundness, coupling, or maintenance-ROI defect
     intact. When the defect survives the tool upgrade, diagnose and block the
     strategy here as a direction defect rather than treating it as a local
     design tool-choice suggestion.
4. **Lifecycle Net ROI:** Weigh the verified benefit of the subject against its
   ongoing carrying cost—maintenance churn, coupling across independently
   changing owners, false-positive or triage friction, operational complexity,
   and regression surface—testing whether a direct contract or runtime
   alternative, or omitting the mechanism altogether, delivers clearly superior
   net value.

## Direction blocking bar and anti-gatekeeping

Apply
[grounded symmetric verification](review-standards.md#grounded-symmetric-verification)
strictly from observable evidence, never speculation or style preference.
Direction rejections require concrete observable proof of unsoundness,
mismatch, missing necessity, or negative net carrying cost—not contract
equivalence to a broken premise or unsound paradigm.

- **Blocking (`Medium` default; `High` for severe, systemic, irreversible, or
  gate-breaking harm):**
  1. **Structurally unsound or brittle strategy:** Confirmed Soundness
     (false-negative) or Structure-Insensitivity (false-positive) failure
     backed by a concrete counterexample or breakage path.
  2. **Purpose–behavior mismatch:** Confirmed direction- or capability-level
     phantom or unwired implementation, omitted core capability, goal drift, or
     material contradiction between observed behavior and authoritative
     requirements or stated goals.
  3. **Negative or disproportionate lifecycle net ROI:** Observable ongoing
     carrying cost (maintenance churn, cross-owner coupling, false-positive
     burden, or operational risk) that clearly outweighs the verified benefit.
  4. **Unsubstantiated permanent machinery:** Permanent code, automation,
     configuration, or documentation adding material carrying cost whose
     necessity cannot be established from governing contracts, observable
     defects or consumers, or supplied requirements.
- **Direction-level finding framing:** Address foundational direction blockers
  neutrally to human decision-owners who may hold private roadmap or
  operational context:
  1. **Lead with the direction flaw, not a local repair:** State the rejected
     premise, missing justification, goal–behavior mismatch, unsound strategy,
     or negative ROI directly in the title and opening, backed by concrete
     code, contract, or counterexample evidence. Never phrase a strategy
     rejection as another variant of the rejected heuristic.
  2. **Pair strategy rejections with Mechanism-Upgrade Invariance:** Explain
     why the claimed benefit is unverified, contradicted, or outweighed—and for
     strategy rejections, why replacing the local parser, library, or heuristic
     within the same paradigm still leaves the structural flaw intact.
  3. **Offer direction-level paths forward:** Frame viable choices at the
     direction level—supplying authoritative context, switching to a
     fundamentally different viable mechanism, isolating a sound standalone
     subset, or dropping or retiring the mechanism while protecting live
     callers and compatibility obligations.
- **Anti-gatekeeping guardrail:** Never block a clearly sound, proportionate
  solution—such as an evident bug fix, contract correction, targeted test
  improvement, or straightforward cleanup whose necessity and value are clear
  from the artifacts and governing contracts—solely because it lacks an
  external issue link, ticket ID, or private roadmap citation. Keep
  non-contradictory framing polish at `Low`/`Nit` or omit it.
