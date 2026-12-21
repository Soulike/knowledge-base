# Wait for results

Enter only when the main workflow selects waiting for independently progressing
automation after complete observation and classification. Human-owned items
and mutation freezes remain noted without blocking waiting.

## Choose the interval and run one passive wait

- **Interval:** Use **5 minutes** for the first wait in the current execution
  and after any meaningful PR change (new commit, comment, review, check
  conclusion, or disposition change). When a completed round observes no
  meaningful change, step up to **10 minutes** (capped at 10 minutes).
- **Optional boundary update:** After a completed waiting round finishes its
  observation and classification and selects waiting again, you may send one
  brief user-facing status update noting that round's outcome and the next
  interval before starting the next wait. Never post a PR comment solely to
  announce waiting.
- **Event-first passive wait:** Prefer a non-polling event listener (such as
  `gh event listen` on `github.com` when available) raced against the selected
  deadline; otherwise perform **one** passive wait for the full remaining
  duration. Never split an interval into a short wake-and-check polling loop.
- **Stay in the round on non-PR returns:** A runtime yield, early tool return,
  or unrelated internal event—such as a speculative draft subagent finishing
  per [Speculate on a confirmed next subtask](speculate-next-task.md)—does not
  end the round or resume a stopped watch. Record any completed internal draft
  result and immediately resume waiting against the retained deadline without
  fetching PR state, reclassifying, resetting the interval, or sending a status
  update.
- **End of round:** When the deadline arrives or a relevant PR event fires,
  cancel any remaining wait and run a fresh complete observation (an event is
  only a wake-up signal; the newly captured snapshot is authoritative).

## Handle unavailable persistent waiting

If the runtime cannot preserve the waiting round across forced returns—or
execution stops before the deadline—hand off as an interrupted watch while
retaining the minimal resume baseline in
[Establish the watch contract](establish-watch-contract.md#preserve-and-resume-the-watch)
without claiming monitoring continues. On later resume, start immediately with
a complete observation and reset to a 5-minute interval if waiting is selected.
