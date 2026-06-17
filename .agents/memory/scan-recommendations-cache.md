---
name: Scan recommendations caching
description: Scan recommendation rows are cached per history record and must be refreshed when the diseases dataset changes.
---

# Scan recommendations are cached per history record

`scan_recommendations` stores one row per `history_record` (the computed
"Suggested scans & tests" items). The `GET /api/scans/by-record/:id` endpoint
returns a cached row if one exists.

**Rule:** when the underlying `diseases` dataset changes (e.g. reseeding tests),
cached scan recommendation rows will serve stale `items` unless refreshed. The
GET handler currently re-computes items on every read and updates the cached row
(write-on-read) so the card stays in sync.

**Why:** records created before the clinical dataset was seeded had only a
generic "General physical exam" item; without refresh they never picked up the
real disease-specific tests.

**How to apply:** if moving away from write-on-read for performance, add an
explicit refresh/invalidation path (write-time or background sync) so cached
recommendations don't drift from the diseases table.
