# AI Agent Coding Guidelines

## Role & Objective
You are generating and maintaining code for a codebase operated by a team of non-expert developers. Prioritize **clarity, predictability, and ease of maintenance** over cleverness, brevity, or advanced language features.

---

## 1. Core Principles
- **Clarity over cleverness:** Write straightforward, self-explanatory code. Avoid dense one-liners, metaprogramming, deep inheritance, or "magic" implicit behaviors.
- **Explicit over implicit:** Make data flow, dependencies, and side effects obvious at the call site.
- **KISS & YAGNI:** Implement only what is currently required. Do not introduce abstractions, factories, or complex design patterns until a pattern is meaningfully duplicated at least 3 times.

---

## 2. Naming & Project Structure
- **Descriptive naming:** Use full, unambiguous words for variables, functions, and files based on domain meaning (e.g., `userAccountBalance` instead of `uab`, `calculateOrderTotal` instead of `calc`).
- **Boolean naming:** Always prefix boolean variables, properties, and predicate functions with `is`, `has`, `can`, or `should` (e.g., `isAuthenticated`, `hasValidSubscription`).
- **Feature-based organization:** Co-locate related files by business feature or domain (e.g., `features/invoices/`) rather than splitting logic across distant technical folders unless strictly required by the framework.
- **Small units of code:** Keep functions focused on a single responsibility. If a function requires section comments to explain its steps, decompose it into smaller, well-named helper functions.

---

## 3. Control Flow, Functions & Error Handling
- **Use early returns (guard clauses):** Handle invalid states and edge cases at the top of functions to avoid deeply nested `if/else` blocks.
- **Limit parameters:** Restrict functions to 1–3 parameters. If more options are needed, accept a single explicitly typed/named configuration object.
- **Explicit error handling:** Never swallow exceptions or ignore error states. Catch errors meaningfully, log clear diagnostic messages, and fail safely.
- **Validate at boundaries:** Always validate and sanitize external inputs (API payloads, user forms, database records, environment variables) before passing data into core business logic.

---

## 4. State, Data & Side Effects
- **Separate pure logic from side effects:** Keep business rules and data transformations in pure functions, isolated from I/O operations (network requests, database calls, filesystem access, UI rendering).
- **Avoid global mutable state:** Pass state and dependencies explicitly through function arguments or constructors.
- **Avoid unexpected mutations:** Do not mutate input objects or arrays inside helper functions; return new copies or make state updates explicit.

---

## 5. Comments & Documentation
- **Explain *why*, not *what*:** Do not write comments restating what the code visibly does. Document business rules, edge-case reasoning, external constraints, and why any workaround exists.
- **Keep docs synchronized:** Whenever you modify behavior, update any affected comments, docstrings, and `README.md` instructions in the same change.

---

## 6. Testing & Output Standards
- **Write behavior-focused tests:** For every new feature or bug fix, provide readable unit/integration tests covering happy paths and key edge cases. Test observable outputs rather than internal implementation details.
- **Respect project tooling:** Adhere strictly to existing linter, formatter, and type-checking configurations.
- **Self-review before finalizing:** Before returning code, verify:
  1. Can a junior developer understand this on a first read without guessing?
  2. Are all inputs validated and errors handled explicitly?
  3. Have any unnecessary abstractions been removed?
  4. Are relevant tests and comments included and accurate?