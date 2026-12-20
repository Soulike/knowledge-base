# Write or update from a known need or change

Use this procedure when selected by
[Select the maintenance path](../SKILL.md#select-the-maintenance-path) for a
known documentation need or for change impact.

## Account for documentation impact

1. For a change-driven task, inventory every changed file or changed
   requirement. Identify the meaning changed by each item, or record that it
   has no documentation impact.
2. For every changed meaning or identified information need:
   - record the current meaning and the recurring tasks that depend on it;
   - locate the source that defines or enforces it;
   - trace it into every affected document, example, index, prompt, Agent
     instruction, Skill, item of evidence, and—when software or code is in
     scope—source commentary or enforcement mechanism; and
   - record the required update or a concrete no-impact conclusion.
3. Maintain the complete set of affected artifacts. Whenever the set expands,
   load the active project's matching instructions and standards for each new
   artifact, then repeat the impact trace from that artifact's perspective.
4. Finish the impact account only when every changed file, changed meaning, and
   identified information need has a disposition. The absence of a
   documentation diff is not a disposition.

## Decide the response and structure

1. Apply the loaded documentation guidance to choose one response for each
   information need: make no documentation change, update an existing document,
   create the lightest fitting form, or report a required project decision that
   remains unresolved. Determine whether reader confusion needs information or
   exposes a design problem; report design findings within the authorized scope
   while retaining explanations of necessary complexity.
2. Establish the basis and scope of reader obligations, recommendations, and
   example-specific choices. Identify the project decisions required by the
   chosen response, including any promise to keep artifacts synchronized.
   Record unresolved decisions for an assessment; resolve those required by an
   authorized delivery before drafting.
3. Assess the complete proposed result for the selected responses, including
   its reader tasks and routes. State the structural judgment in a work update
   using
   [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
   for the complete affected content. Resolve whether to retain or reshape its
   organization before selecting insertion points. For purely mechanical edits,
   confirm that meaning and structure are unchanged without a full structural
   assessment.
4. Branch by task authority:
   - For an assessment-only request, report each impact disposition and
     selected response with its supporting evidence, proposed action, fitting
     form and destination when applicable, and unresolved decisions, plus the
     structural judgment and investigation/validation limits, then stop at
     [Report and complete](../SKILL.md#report-and-complete) without editing or
     claiming remediation.
   - When delivery is authorized and its required project decisions are
     resolved, proceed to **Write and reconcile** and **Verify the result**
     below.

## Write and reconcile

1. Apply the selected structure and matching project standards to write each
   resolved target as one clear current account. Complete the necessary rewrite
   within the authorized responsibility boundary regardless of diff size, while
   preserving meaning outside the accepted semantic change.
2. Apply the loaded documentation guidance's boundary between authoring
   evidence and reader-facing content. Treat research, source collection,
   review evidence, rejected alternatives, drafts, and task history as working
   inputs; carry them into a maintained target only when they serve its
   reader-facing responsibility.
3. Reconcile every affected document, example, index, prompt, Agent
   instruction, Skill, link, and navigation entry (and associated source
   commentary, enforcement, and publication synchronization when software is in
   scope).
4. When the composed result, new requirements, or feedback invalidate the
   structural judgment under the loaded documentation guidance's criteria,
   return to [Decide the response and structure](#decide-the-response-and-structure)
   and assess the cumulative revision before further editing.

## Verify the result

1. Account for every changed file, changed meaning, information need, impact
   finding, and affected artifact. Confirm that each has the recorded
   disposition.
2. For every new or changed claim, record the assertion, its owning source and
   location, and the meaning and scope that source establishes in the work
   record. Distinguish explicit commitments or rules from observed current
   practice and inference; for an inference, identify the evidence and reasoning
   that support its substance. Compare the final wording, including what it
   teaches a reader to do or expect, with that source-based account. Retain a
   claim only when evidence supports its substance and scope; qualifiers may
   express supported uncertainty but cannot supply missing evidence or turn an
   unsupported assertion into a valid interpretation. Omit unsupported factual
   or instructional claims and report the evidence gap, validation limit, or
   required project decision. Do not invent meaning to make the document appear
   complete. Leave delivery incomplete when the remaining gap prevents the
   promised reader result. Confirm that every described claim agrees with its
   authority in meaning and scope, every mandatory requirement has a basis
   beyond its desired outcome, and examples preserve choices the underlying
   authority permits.

   When documenting executable, versioned, or operated software or source
   commentary, also apply
   [Assign authority by claim facet](../../../knowledge/documentation/software-development-documentation.md#assign-authority-by-claim-facet):
   distinguish caller-visible contracts from observed single-version runtime
   behavior, do not infer undeclared intent from names or observed value
   propagation alone, treat declarations and passing examples as establishing
   only the facets they actually define or exercise, and verify that
   specifications, READMEs, and architectural explanations point to
   authoritative sources, discovery mechanisms, and contract invariants instead
   of hand-copying unchecked volatile paths, directory trees, or step
   inventories that drift or induce hardcoded implementations.

3. Perform a thorough self-check of the final content and required routes
   against
   [Maintained document quality](../../../knowledge/documentation/maintained-document-quality.md#validate-the-result)
   and, when covering software behavior, interfaces, operations, decisions, or
   source commentary,
   [Software-development documentation](../../../knowledge/documentation/software-development-documentation.md).
   When a change meets the high-risk criteria in
   [Verify reader understanding](../../../references/agents/reader-understanding.md#assess-probe-risk),
   run a lightweight probe to uncover hidden prerequisites or trigger
   ambiguities and repair confirmed gaps in the text. Return an unsuitable
   result to
   [Decide the response and structure](#decide-the-response-and-structure)
   before finishing. Confirm that no unexplained competing copy or
   authoring-only material remains.
4. Check every changed route from the reader's starting point. Confirm its label
   or condition lets the reader choose the destination before opening it.
   Search for stale terminology, paths, headings, examples, prompts, superseded
   prose, and revision-contrast residue or leaked conversation and review
   context per
   [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
   and
   [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use).
5. Run the project's applicable deterministic checks (such as formatter, link
   or anchor checks, and documentation validation). Treat a failed or
   unavailable required check as an incomplete result.

Return the final impact and affected-artifact account, self-check summary, any
probe findings and repairs, reconciled routes, and check results to
[Report and complete](../SKILL.md#report-and-complete), leaving any downstream
review to the active environment's workflow.
