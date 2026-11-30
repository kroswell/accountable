# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, any corrections the person made, and what the checks caught. Record each mistake once, with its source.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. A mistake seen once is reported to the person, not written into the harness. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date, including references to files that no longer hold the rule.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
5. Do not commit. Leave the commits to the person.
