# JavaScript date and time handling

## Scope

This document defines project-independent guidance for choosing JavaScript date and time representations, adopting `Temporal` where supported, containing legacy `Date` hazards at compatibility boundaries, and selecting behavioral tests for reachable date/time faults.

## When to update

Update this document when ECMAScript changes relevant `Date` or `Temporal` semantics, target runtimes materially change native `Temporal` availability, or recurring production defects expose a missing representation, boundary, arithmetic, serialization, or testing rule.

## Model the value before choosing an API

Establish the domain meaning before parsing, storing, comparing, or calculating ([TC39 Temporal docs](https://tc39.es/proposal-temporal/docs/)):

| Domain meaning                                                      | Prefer                   |
| ------------------------------------------------------------------- | ------------------------ |
| Exact instant (when an event occurred)                              | `Temporal.Instant`       |
| Calendar date without time or zone (birthday)                       | `Temporal.PlainDate`     |
| Wall-clock date/time with zone absent or supplied later             | `Temporal.PlainDateTime` |
| Exact time paired with a named time zone whose calendar rules apply | `Temporal.ZonedDateTime` |
| Length for date/time arithmetic                                     | `Temporal.Duration`      |

A numeric UTC offset records only one instant's offset and drops DST/historical zone rules. Retain a named IANA time zone whenever local calendar meaning, future scheduling, or zone-aware arithmetic must survive storage or transport.

## Prefer Temporal when the runtime supports it

Use `Temporal` when every target runtime implements the needed types and methods—verify runtime capability independently of TypeScript declarations or compilation. Where native support is absent, follow the project's compatibility policy behind a narrow boundary.

`Temporal` provides explicit types and immutability without removing policy choices: set `overflow: "reject"` when out-of-range fields must fail rather than constrain, and choose explicit `disambiguation` for DST repeated/skipped local times ([`ZonedDateTime`](https://tc39.es/proposal-temporal/docs/zoneddatetime.html)).

Confine legacy `Date` to integration boundaries. Guard `Date` → [`Temporal.Instant`](https://tc39.es/proposal-temporal/docs/instant.html) (`Temporal.Instant.fromEpochMilliseconds(date.getTime())`) with `Number.isFinite(date.getTime())` (throwing `RangeError` on `NaN`); finiteness proves only a representable instant, not valid original calendar input. Converting back (`new Date(instant.epochMilliseconds)`) drops sub-millisecond precision, named zone, calendar, and wall-clock meaning; supply an explicit time zone before deriving calendar fields from an instant.

## Contain legacy Date semantics

A valid `Date` stores only an epoch-millisecond instant, discarding zone, offset, string form, and date-only intent ([ECMAScript Date Time String Format](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date-time-string-format)):

- **`YYYY-MM-DD` strings** parse as **UTC midnight**: local getters west of UTC shift to the previous day. Keep date-only values as strings or `Temporal.PlainDate`.
- **Numeric constructors** use **host local time zone** and **zero-based months** (`new Date(2026, 7, 21)` is August).
- **Overflow normalization & lax parsing:** `Invalid Date` yields `NaN`, yet finite time does not prove valid input—component constructors/setters silently normalize overflowing fields and non-standard string parsing is implementation-dependent. Validate grammar and calendar fields upfront (or compare constructed fields against inputs in the same local/UTC basis), or parse with rejecting `Temporal`.
- **In-place mutation:** Setters mutate shared instances and normalize overflow (incrementing months can skip boundaries); clone before unavoidable mutation and revalidate.
- **Getter zone mismatch:** Never mix local and UTC getters within one calculation.
- **Elapsed vs calendar arithmetic:** Fixed millisecond offsets do not represent calendar operations (local days can be 23 or 25 hours; months vary).
- **Lossy serialization:** `toJSON()` and `toISOString()` emit a UTC instant without original offset, named zone, or wall-clock intent.

Parse only contract-owned formats, require explicit `Z` or numeric offset on instant strings, reject incomplete inputs, and avoid implementation-dependent strings. Distinguish date-only values, offset instants, local date-times, and zoned schedules in schemas rather than using one generic "date" field. Persist UTC instants for occurred events, local fields + named zone + DST policy for future/recurring local schedules, and derive display values at the viewer-zone boundary.

## Select targeted behavioral tests

Cover the fault dimensions reachable by the owning code:

- UTC plus at least one materially different time zone on the same date-only or instant input;
- DST gaps/overlaps in a named zone for local-time conversions or arithmetic;
- month-end, year-end, and leap-day boundaries for calendar units;
- invalid, impossible-but-normalized, missing-offset, and out-of-range parsing inputs;
- serialization round trips verifying instant, date-only, or named-zone fidelity;
- mutation/aliasing where legacy `Date` setters remain; and
- non-default `Temporal` overflow, offset-conflict, or disambiguation behavior where defaults would look plausible.

Control both time zone and clock through the test environment seam rather than relying on the host—a fake clock controls only the current instant, not time-zone rules or DST transitions. Pair explicit expected values with a positive control, favoring single representative boundary cases over broad matrices.
