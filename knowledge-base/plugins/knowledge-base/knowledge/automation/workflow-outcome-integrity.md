# Outcome integrity in automated workflows

## Scope

This document defines how automated workflows preserve required-check meaning
through applicability decisions, dependency scheduling, protected effects, and
external consumer acceptance across workflow engines and pipelines.

## When to update

Update when a workflow defect or stronger evidence changes how applicability,
dependency propagation, conditional execution, error tolerance, final gates, or
consumer acceptance can conceal or preserve required-check outcomes.

## Define what completion must prove

Completion is an evidence contract defined by the exact outcome the external
consumer (release gate, scheduler, downstream service, or status reader)
accepts, never by an internal command exit or halted step alone. Follow each
required check's evidence from producer through the effective execution graph
to the final authorization boundary; absence of findings, effects, or check
results never proves completion.

Distinguish valid contract-permitted outcomes—such as reporting no change
needed or inconclusive evidence after completed analysis—from inability to
perform mandatory work. Execution failure supplies neither; the final gate must
verify positive completion under the declared contract.

## Establish applicability before selecting work

Separate deciding whether a check applies from executing it. Skip a check as
non-applicable only after a reliable applicability decision succeeds and
selects that declared path; the final gate requires evidence of that decision,
not an absent check result. Detection errors, timeouts, malformed results, and
missing evidence must fail the responsible step explicitly—never map them to an
empty selection, unsupported environment, or successful skip.

Declare optional degraded paths explicitly and keep their results
distinguishable from mandatory validation; error tolerance for optional work
must not weaken a required prerequisite. For test workflows, a passing
orchestration status alone does not prove intended validation ran;
[trustworthy test execution](../software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest)
owns honest discovery, execution, selector, and skip rules.

## Inspect the effective execution graph

Audit the effective execution graph—including compiled or generated
configuration and reusable wrappers—at three outcome-loss seams: prerequisite
propagation (failed, cancelled, or skipped dependencies), error-tolerance or
result mappings that turn failure into success, and mismatches between
individual producers and the aggregate check the consumer requires. An authored
"always run" condition never guarantees reporter execution: enclosing
conditions, dependency rules, wrappers, and invocation filters still govern
reachability.

Skipping a step, a job, and a whole workflow can report different statuses and
trigger different acceptance rules. For example, GitHub Actions documentation
consulted on 31 October 2026 stated that a conditionally skipped job reported
success even as a required check
([job conditions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions)),
and failed or skipped prerequisites skipped dependent jobs unless conditions
permitted execution
([job dependencies](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds))—allowing
a skipped downstream status job to satisfy the gate without validation. By
contrast, skipping an entire workflow via path, branch, or commit-message
filters left required checks pending
([required-check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)).
Verify current engine and consumer contracts directly; other platforms need not
accept skipped work.

## Separate protected work from status reporting

Block protected dependent effects whenever required prerequisites are
unsatisfied, while scheduling the final status gate to observe unsuccessful
prerequisites without admitting protected work. Cleanup and diagnostics may
run, but their success or failure must never overwrite the primary failure.

The final gate must account for every applicable required check and accept only
positive contract-compliant completion: failure, cancellation, timeout,
unexpected skip, and missing results all fail the gate. Grant a separate status
reporter only trusted status inputs and reporting permissions—reporting a
failed prerequisite must never run protected processing, trust its arbitrary
artifacts, or hold effect-producing credentials. If the reporter fails to run
or emits no result, the consumer's acceptance rule must still deny
authorization.

Retries or recovery reach completion only through successful work, never by
relabeling or discarding a failed attempt. When earlier work may have left
partial or uncertain effects, establish those effects and verify that retry,
reconciliation, or repair is safe before treating recovery as completion.

## Verify the producer and the consumed result

Verify both what required checks report and what the external consumer actually
accepts across reachable non-passing states (failure, cancellation, timeout,
unexpected skip, missing result) plus declared non-applicable, optional
degraded, and recovered paths, confirming blocked dependent effects and
failure-preserving cleanup or diagnostics.

Apply
[test coverage obligations](../software-testing/test-coverage-obligations.md#establish-the-owned-behavior)
to test detailed gate logic at its owning seam and add a representative
composed check where scheduling or status mapping can drop meaning. Running a
status command locally tests its decision logic on supplied outcomes, not
whether a hosted scheduler invokes it or a live ruleset requires the intended
check; validate effective configuration with platform checks, observe live
integration when proportionate, and state any unobserved scheduler or consumer
boundary explicitly.
