# Maintained document quality

## Scope

This document defines the durable quality model for maintained factual,
explanatory, and instructional documents whose value depends on reliable
information, understanding, retrieval, or correct action. It covers why a
document should exist, what it may authoritatively own, how its form should fit
its readers' use, and how to keep and validate it through its useful life. It
does not define the artistic or rhetorical quality of creative writing or pure
persuasion.

## When to update

Update this document when evidence changes the durable relationship among
reader needs, document purpose, authority and evidence, information
architecture, maintenance lifecycle, or reader validation within this scope.

## Justify the maintained document

A maintained document is justified by a recurring reader and use, information
the reader cannot recover reliably from existing sources, and a meaningful
mistake, misunderstanding, or blocked action the document can prevent. Define
the reader by their goal, prior knowledge, context, and constraints rather than
by a role label alone. State or make evident what the document covers and which
reader outcome it supports.

Prefer no new document when a current authoritative source already satisfies
the need. Otherwise choose the lightest maintained form that makes the needed
information reliable and usable. Every added section, paragraph, caveat, or
restatement inside an existing document carries the same ongoing cost—taxing
reader attention and creating another surface that must stay accurate as
reality evolves—so include material only when it earns that cost for a concrete
reader decision, not merely because it is available.

Document form follows purpose. A tutorial supports learning through a guided
experience, a how-to guide supports completion of a known goal, reference
supports authoritative lookup, and explanation supports understanding concepts
and relationships. These responsibilities may coexist in a larger publication,
but each section should retain a clear reader purpose rather than blending every
form into one undifferentiated account.

## Establish authority and evidence

Every material fact, rule, decision, or explanation needs an appropriate
authority: direct observation, a controlled source, primary evidence, an
applicable rule, or qualified subject judgment. Determine which source should
change when the information changes. Let the document state a claim only when
it owns that claim; otherwise link readers to the authoritative source.

A generated view can project facts from another source when generation is part
of the same update path. It remains evidence of that source at generation time,
not independent authority for missing or editorially unsuitable information. A
source index similarly owns question-to-source routing while the linked sources
own the answers.

Authoring evidence and reader-facing content have different responsibilities.
Research, source collection, review evidence, rejected alternatives, drafts,
one-time plans, rollout status, investigations, and task history may justify
what an author writes without belonging in the maintained document. Promote
only durable conclusions or constraints into reader-facing documentation unless
the intended reader needs specific provenance to find, understand, judge,
maintain, or act on the document's content. When traceability is itself part of
the document's responsibility, include only the provenance needed for that use
rather than reproducing the research process.

Distinguish established facts and requirements from interpretation, examples,
uncertainty, and preference. When readers must evaluate an analytical result,
expose the material evidence, assumptions, method, limitations, and uncertainty
needed to judge it. Scale subject-matter and evidence review to the information's
importance, volatility, and consequences.

## Design for reader use

Put the document's purpose or main message where readers can recognize it
early. Group related information, give headings and sections distinct jobs,
order prerequisites before dependent explanations or actions, and make needed
answers discoverable without requiring a complete linear read.

Build instructional guidance around the desired outcome, the direction that
achieves it, and criteria readers can apply to new cases. Use examples and
necessary boundaries to clarify that positive model; a list of prohibitions
or a closed menu of exemptions alone leaves readers without a general basis for
judgment.

Explain the main idea through concrete subjects, actions, and causal
relationships. State current facts, rules, and behaviors positively in the
present tense so a fresh reader without edit history can apply the document
directly. Reserve explicit contrast or prohibition for cases where a fresh
reader genuinely needs to know what does not apply: hard safety, correctness,
or irreversible-effect guardrails; widespread external misconceptions or
default assumptions; paired matching and non-matching examples that resolve a
real boundary ambiguity; or change-oriented document forms (changelogs, release
notes, migration guides, deprecation notices, and architectural decision
records) whose purpose is recording change or comparing alternatives over time.
Give readers the background and reasoning needed to connect a rule to its
conditions and consequences. Retain necessary technical meaning and
constraints, allowing more space when explanation improves understanding. Judge
length by the reader's need, while removing repetition and irrelevant detail.

Use familiar words and consistent terms. Explain a term the intended readers
may not know before relying on it, usually at its first use. When several core
terms recur or depend on one another, put their definitions in an early section
that readers can reach before the dependent explanation. Define them through
familiar concepts and concrete context; a chain of unexplained abstract nouns
leaves the original knowledge gap unresolved. Familiar technical terms need
explanation only when the intended readers or the document's usage require it.

Give business terms and other example-specific concepts enough context to
identify the objects and decisions involved. An example about subscription
software can explain "product eligibility" as "whether a customer whose
subscription has expired may download a report." Readers can then tell which
decision the rule concerns. Readers may already have context from an earlier
step or an entry document; provide the explanation their actual reading path
requires.

Use lists, tables, diagrams, and other structures when they make the information
easier to understand or apply; no format is a quality requirement by itself.

Use an example only when it resolves a real comprehension or application
problem. An abstract rule benefits from one when it permits several plausible
applications or when readers must distinguish a boundary that prose alone
leaves ambiguous. Do not add an example to a self-evident declaration, a simple
fact, or a rule with only one practical interpretation.

State the general rule before the example. Make the example accurate,
representative, small enough to understand, and explicit about the choice or
result it demonstrates; retain only the context needed to understand that
choice. When a boundary matters, place a matching example beside a non-matching
example when the contrast materially clarifies it. Keep every example
illustrative: it must not silently narrow the rule, impose a technology-specific
requirement, or turn one incident into universal guidance.

## Keep revisions coherent

Revise documentation by superseding obsolete prose in place so the document
reads as one coherent current account at both section and sentence level.
Rewrite affected statements directly into the current rule or behavior: tighten
or replace the existing passage when clarifying, updating, or simplifying
rather than appending parallel restatements, stacked qualifications, or recap
summaries alongside old prose, and omit revision notes, addenda, temporal
framing anchored to prior edits, contrastive negations of superseded wording,
and defensive disavowals or justifications carried over from conversation or
review threads. Keep only contrasts or prohibitions justified for a fresh reader without edit history per
[Design for reader use](#design-for-reader-use). Preserve an existing document
organization when it still serves the revised reader task; reshape the affected
documentation unit when that produces a clearer path for the reader, while
preserving unchanged meaning outside the accepted semantic change.

Document structure follows the relationships the reader needs to understand or
use. Explanations need concepts and prerequisites in a comprehensible order;
procedures need clear decision ownership, branch entry and return points, and
completion conditions; references need predictable lookup and unambiguous claim
ownership. Assess those relationships across the affected documentation and its
navigation routes, not just the heading hierarchy or the paragraph receiving
new text.

Restructure documentation when it concretely reduces reader comprehension,
lookup, or maintenance cost—even if the previous wording remained technically
accurate—such as when readers must assemble scattered conditions into one
decision, reconcile repeated prose rules, or backtrack past later
qualifications that overturn earlier instructions. Several changed files,
greater length, or a preference for a neater layout do not justify
restructuring; clear claim ownership with explicit links can keep multi-file
documentation coherent.

A substantive revision needs a brief, reviewable structural judgment when
proposing the revision, before selecting insertion points: the complete
intended content and reader use, whether the existing structure supports that
result, and the reason to retain or change it. A request to update existing
content identifies a responsibility to maintain; it does not establish that its
organization will still fit after the update. Keep this evidence in the
authoring work record, without requiring a separate maintained document,
diagram, or template. Reassess the cumulative revision when new requirements,
feedback, or the composed result invalidate the judgment. Purely mechanical
edits need only confirm that meaning and structure are unchanged.

Give maintained documentation an owner or update path, observable change
triggers, applicable versions or conditions, and a way to revise, consolidate,
redirect, archive, or retire it.

## Validate the result

Establish semantic correctness and suitability for reader use as distinct
conclusions. Correct individual edits and preservation of intended meaning do
not establish that the complete resulting content is appropriately organized.
Evaluate a proposal's intended result and a delivered revision's actual result;
the pre-edit structural judgment is a design hypothesis to check against the
composed content.

Start the suitability review from the reader's task and final content, including
the routes needed to use the affected responsibility. For explanations, follow
the concepts and prerequisites needed to understand the answer; for procedures,
trace applicable decisions, actions, and completion from realistic starting
states; for references, find the answer and its authority from the lookup need.
Identify concrete places where readers must assemble scattered conditions,
filter instructions for another path, parse revision-contrast residue or leaked
review context, or revise an earlier understanding to apply a later
qualification. Judge those costs against a clearer organization within the
authorized responsibility boundary. Retain a compact single file
when it serves the task, and consolidate fragmentation that adds lookup cost.
Record the task, relevant locations, and result of the review in the work record.
When reviewing a change, then compare the trusted pre-change content and
accepted requirements to establish semantic changes and attribute defects to
the revision. Resolve an unsuitable result and repeat the affected review
before claiming delivery complete.

Validate the quality claim with evidence capable of supporting it. Author and
peer review can find many low-risk defects, but they do not by themselves prove
that intended readers can find, understand, or use the information. Depending
on risk, useful evidence may include a fresh reader's paraphrase, a realistic
find-and-use task, execution of an example, or observation of task completion.
Use neutral tasks and avoid coaching the expected answer.

For Agent readers, a knowledgeable model can fill gaps that another model's
background knowledge or comprehension does not cover. Assess the context
available to the intended reader, including justified prerequisites. A reader's
restatement and application of a rule provide evidence beyond a claim that the
text is clear. Specific reports of confusion, ambiguity, or guessed meaning
help locate a problem; compare them with the content and task before deciding
whether the cause is missing explanation, misleading wording, or a reader
capability limit.

When a reader's difficulty exposes a document defect, put the necessary
explanation into the maintained content and validate the revised result.
An explanation given only in a review reply does not repair the document that
later readers receive. Use a fresh reading context to check the correction
without relying on coaching from the author.

Choose validation in proportion to the document's claims, frequency of use,
rate of change, and cost of misleading a reader. When the needed evidence is
unavailable, disclose the validation boundary instead of presenting author
confidence as demonstrated reader success.
