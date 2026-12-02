# Pipeline

The Pipeline is a six-column board in fixed stage order: New, Qualified, Proposal, Negotiation, Won, and Lost.

- The board is horizontally scrollable below 1024 px or whenever it exceeds the viewport.
- Each column shows the deal count, total value, and expected revenue.
- The board header shows open-deal value and open expected revenue.
- Won and Lost cards remain in their columns and contribute to column totals but not open-board totals.
- Cards show deal name, organization, value, probability, and late state.
- Dragging a card between stages changes the stage and applies or preserves probability according to the deal rules.
- Dragging within a column persists the exact dropped position.
- Each column has an Add deal action that opens the form with that stage preselected.
- A keyboard or menu-based move/reorder control provides the same stage and position operations as pointer dragging.

Card moves and reorders persist immediately. The UI applies the verified server state and rolls back or refetches after a failed move.
