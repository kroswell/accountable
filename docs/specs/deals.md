# Deals

Deal fields are:

- Name: required
- Organization: required
- Main contact: optional
- Stage: required
- Value: required, in US dollars
- Probability: optional, from 0 to 100 percent
- Expected close date: optional
- Actual close date: optional

The fixed stages are New, Qualified, Proposal, Negotiation, Won, and Lost.

The usual probability for each stage is:

| Stage       | Default probability |
| ----------- | ------------------: |
| New         |                 10% |
| Qualified   |                 25% |
| Proposal    |                 50% |
| Negotiation |                 75% |
| Won         |                100% |
| Lost        |                  0% |

If a probability is omitted when creating a deal, the stage default is used. A supplied probability is manual and remains unchanged until a stage change. A stage change replaces a stage-derived probability with the target stage default and preserves a manual probability. Ordinary deal edits do not change probability source or value.

The deal table includes name, organization, main contact, stage, value, probability, close date, added by, and actions. Open deals with an expected close date before today are visually marked late.

A deal detail page shows deal fields, who added it, who last changed it, organization, main contact, and a newest-first timeline containing activities and stage-change entries. Deleting a deal deletes the deal and all activities linked only or both to that deal. The confirmation states the number of activities that will be deleted.
