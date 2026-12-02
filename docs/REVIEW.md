# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec and plan.md:** the change does what `docs/spec.md`, the relevant area files in `docs/specs/`, and `plan.md` say, with nothing missing and nothing extra. Report every deviation from `plan.md`, including files outside its list, rather than accepting it silently. Check any number or threshold a spec states (such as a contrast ratio) against the code.
- **Spec coverage:** flag code that is not described by `docs/spec.md` or `docs/specs/`, and do not treat undocumented behavior as intentional product behavior.
- **Standards:** check the change against `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in docs/STANDARDS.md or AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
