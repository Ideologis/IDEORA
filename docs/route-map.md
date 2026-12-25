# MVP route map and screen inventory

Task: FE-D1-02
Status: **Screens approved (as reported by Sammy, 25 Dec 2026). Revised canvas and route map still need written designer approval.**

Sources: Student Gifting 7-Day Sprint and Launch Plan (MVP scope D1-02; frontend tasks FE-D2 to FE-D7) and the revised "Student Gifting: Landing and Essential Pages" PDF (20 pages). D1-02 is still marked "Not started" in the plan, so scope sign-off needs confirming.

## Screens

| #   | Screen                           | Design (PDF page, layout)    | Route                                 | Access                    | Loading                                | Empty                                               | Error                                                           |
| --- | -------------------------------- | ---------------------------- | ------------------------------------- | ------------------------- | -------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| 1   | Landing                          | 1-2 desktop, 19 phone        | `/`                                   | Public                    | Page skeleton                          | Static content with "Create your tree" CTA          | Error page with retry                                           |
| 2   | Public tree and gift count       | 6 phone                      | `/t/[slug]`                           | Public                    | Tree skeleton                          | Count shows zero, gift form ready                   | Unknown slug: not found. Load failure: retry                    |
| 3   | Gift form (on public tree)       | 6 phone                      | `/t/[slug]`                           | Public                    | Catalogue skeleton; submit spinner     | Blank form; "No gifts available" if catalogue empty | Inline errors; rate limit or send failure keeps input           |
| 4   | Sign-up                          | 8 desktop                    | `/sign-up`                            | Public                    | Submit spinner                         | Blank form                                          | Inline errors; send failure with retry                          |
| 5   | Sign-in                          | 3 desktop                    | `/sign-in`                            | Public                    | Submit spinner                         | Blank form                                          | Same generic text for unknown email and wrong password          |
| 6   | Recover password (form and sent) | 9 desktop                    | `/recover`                            | Public                    | Submit spinner                         | Blank form                                          | Send failure with retry; same message for every address         |
| 7   | Set new password                 | 10 desktop                   | `/reset-password`                     | Public (valid reset link) | Checking link; submit spinner          | Blank form                                          | "Link expired" with "Request a new link"                        |
| 8   | Create tree (3 steps)            | 4, 14, 15 desktop            | `/create`                             | Owner-only                | Form skeleton; submit spinner          | Blank step 1 with placeholder preview               | Inline errors per step; save failure keeps input                |
| 9   | Your trees                       | 5 desktop, 20 phone          | `/dashboard`                          | Owner-only                | List skeleton                          | "No trees yet" with "Create a tree" CTA             | Load failure: retry                                             |
| 10  | Tree detail                      | 12 desktop                   | `/dashboard/[treeId]`                 | Owner-only                | Card skeleton                          | Zero gifts, with share link                         | Load failure: retry. Not your tree: not found                   |
| 11  | Reveal settings                  | 16 desktop                   | `/dashboard/[treeId]/reveal-settings` | Owner-only                | Form skeleton; save spinner            | No date chosen yet                                  | Invalid or past date inline; save failure keeps input           |
| 12  | Payment states                   | 13 desktop                   | `/dashboard/[treeId]/payment`         | Owner-only                | "Verifying your payment" while polling | No payment reference: link back to tree             | Could not confirm: "Try again" or "Contact support"             |
| 13  | Reveal                           | 7 phone                      | `/dashboard/[treeId]/reveal`          | Owner-only                | Reveal placeholder                     | "No gifts to reveal" with share link                | Load failure: retry. Not eligible: show locked state, no content |
| 14  | Payment receipt                  | 17 desktop                   | `/dashboard/[treeId]/receipt`         | Owner-only                | Receipt skeleton                       | "No payment yet" with link to tree                  | Load failure: retry. Not your tree: not found                   |
| 15  | Terms, privacy and rules         | 11 desktop                   | `/legal`                              | Public                    | Page skeleton                          | "Full text pending" (must not ship to launch)       | Error page with retry                                           |
| 16  | Support                          | 18 desktop                   | `/support`                            | Public                    | Send spinner                           | Blank form                                          | Inline errors; send failure shows the support email             |

## Behaviour

- Owner-only routes: signed-out visitors go to `/sign-in` with a return URL. Ownership is checked on the server. Another owner's tree returns not found.
- Legal sections are anchors: `/legal#terms`, `/legal#privacy`, `/legal#community-rules`.
- Reveal states (rows 10 and 13): locked and unpaid, paid and awaiting schedule, ready to unlock, revealable, revealed.
- Gift messages and sender details are never sent to the browser before reveal.

## Not screens

- `/auth/confirm`: handler for email verification and password reset links.
- `not-found.tsx` and `error.tsx`: shared system states.
- The internal components page (FE-D1-03) is excluded from production.

## Open with designer

1. Gift preview and confirmation after sending (FE-D4-02).
2. Report form behind the "Report" link on the public tree (FE-D6-02).
3. "Check your email" screen after sign-up (FE-D3-02).
4. Desktop layout for the public tree and reveal. Phone layouts for create, tree detail and payment.
5. Links between screens are still placeholders.

## Open with PM and backend

1. The Support form is not in the D1-02 scope and needs a send endpoint.
2. Can the reveal time change after the first gift? (placeholder on PDF page 16)
3. Wording for the unconfirmed payment message.
4. Support email address and reply time.

## Approval

- Designer:
- Date:
- Comment or message link:
