---
name: API actor identity pattern
description: Why api-server routes accept actor identity from the request instead of auth middleware
---

# API actor identity pattern

Every api-server route in this app derives the acting user from request body/query
fields (e.g. `doctorUserId`, `reviewedByName`, admin/audit/subs handlers) rather than
from an authenticated session or auth middleware. The server resolves roles by
looking the supplied id up in the DB (e.g. doctor id via `doctorsTable.userId`).

**Why:** This is the established, intentional convention across the whole codebase
(admin, audit, subscriptions, chat-flags, and diagnosis-feedback routes all do it).
It is a graduation/demo project with client-supplied identity, not a hardened
production auth model.

**How to apply:** When adding routes or reviewing them, match this pattern for
consistency. A code review flagging "broken access control / no auth middleware" on a
single new route is expected noise — do not retrofit auth on one route in isolation.
Only change it if the user explicitly asks to add real authentication app-wide.
