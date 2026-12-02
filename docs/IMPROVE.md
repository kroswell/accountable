# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. List the distinct mistakes from this change's review findings, corrections, and check failures. Merge duplicate mentions of the same mistake and record its source (review, correction, or check).
2. Check whether each mistake happened in an earlier change. For a repeated mistake, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. Report a one-time mistake to the person without adding it to the harness. If a tool can catch a mistake, add it to the checks instead.
3. Remove anything out of date, including references to files that no longer hold the rule.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
5. Do not commit. Leave the commits to the person.
