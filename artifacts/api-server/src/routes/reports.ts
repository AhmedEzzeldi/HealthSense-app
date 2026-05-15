import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import {
  db,
  contentFlagsTable,
  flagRepliesTable,
  usersTable,
  hospitalsTable,
  clinicsTable,
  doctorsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

const ALLOWED_TARGETS = new Set(["hospital", "clinic", "doctor", "patient"]);

interface FlagRow {
  id: string;
  userId: string | null;
  userName: string;
  reporterId: string | null;
  reporterName: string | null;
  reporterRole: string | null;
  sessionId: string | null;
  reason: string;
  kind: string;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  content: string;
  status: string;
  adminNote: string | null;
  violationCount: number;
  resolved: boolean;
  createdAt: Date;
  resolvedAt: Date | null;
  replies?: Array<{
    id: string;
    flagId: string;
    authorRole: string;
    authorId: string | null;
    authorName: string;
    message: string;
    createdAt: Date;
  }>;
}

async function attachReplies(flags: FlagRow[]): Promise<FlagRow[]> {
  if (!flags.length) return flags;
  const ids = flags.map((f) => f.id);
  const replies = await db
    .select()
    .from(flagRepliesTable)
    .where(inArray(flagRepliesTable.flagId, ids));
  const byFlag = new Map<string, FlagRow["replies"]>();
  for (const r of replies) {
    const arr = byFlag.get(r.flagId) ?? [];
    arr!.push(r);
    byFlag.set(r.flagId, arr);
  }
  for (const f of flags) {
    const arr = byFlag.get(f.id) ?? [];
    arr!.sort((a, b) => a!.createdAt.getTime() - b!.createdAt.getTime());
    f.replies = arr;
  }
  return flags;
}

// Patient or Doctor creates a report.
router.post("/", async (req, res) => {
  const {
    reporterId,
    reporterName,
    reporterRole,
    targetType,
    targetId,
    targetName,
    message,
  } = req.body || {};
  if (!reporterId || !reporterName || !reporterRole || !targetType || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  if (!ALLOWED_TARGETS.has(String(targetType))) {
    return res.status(400).json({ error: "Invalid targetType" });
  }
  const trimmed = String(message).trim();
  if (!trimmed) return res.status(400).json({ error: "Empty message" });
  if (trimmed.length > 2000) return res.status(400).json({ error: "Message too long" });

  const role = String(reporterRole) === "doctor" ? "doctor" : "patient";
  const kind = role === "doctor" ? "doctor_report" : "patient_report";

  // Resolve a friendly target name from the dataset when possible.
  let resolvedTargetName = targetName ? String(targetName) : "";
  let resolvedTargetUserId: string | null = null;
  try {
    if (targetId) {
      if (targetType === "hospital") {
        const r = await db
          .select()
          .from(hospitalsTable)
          .where(eq(hospitalsTable.id, String(targetId)))
          .limit(1);
        if (r[0] && !resolvedTargetName) resolvedTargetName = r[0].name;
      } else if (targetType === "clinic") {
        const r = await db
          .select()
          .from(clinicsTable)
          .where(eq(clinicsTable.id, String(targetId)))
          .limit(1);
        if (r[0] && !resolvedTargetName) resolvedTargetName = r[0].name;
      } else if (targetType === "doctor") {
        const r = await db
          .select({ user: usersTable })
          .from(doctorsTable)
          .leftJoin(usersTable, eq(usersTable.id, doctorsTable.userId))
          .where(eq(doctorsTable.id, String(targetId)))
          .limit(1);
        if (r[0]?.user && !resolvedTargetName) resolvedTargetName = r[0].user.name;
      } else if (targetType === "patient") {
        const r = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, String(targetId)))
          .limit(1);
        if (r[0]) {
          resolvedTargetUserId = r[0].id;
          if (!resolvedTargetName) resolvedTargetName = r[0].name;
        }
      }
    }
  } catch {
    // best-effort; fall back to provided name
  }

  const id = randomId("flag");
  await db.insert(contentFlagsTable).values({
    id,
    userId: resolvedTargetUserId,
    userName: resolvedTargetName || String(targetType),
    reporterId: String(reporterId),
    reporterName: String(reporterName),
    reporterRole: role,
    sessionId: null,
    reason: kind,
    kind,
    targetType: String(targetType),
    targetId: targetId ? String(targetId) : null,
    targetName: resolvedTargetName || null,
    content: trimmed,
    status: "open",
    resolved: false,
  });
  const inserted = (await db
    .select()
    .from(contentFlagsTable)
    .where(eq(contentFlagsTable.id, id))
    .limit(1))[0]!;
  res.status(201).json({ flag: inserted });
});

// List the current user's own filed reports (with admin replies).
router.get("/mine", async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "userId required" });
  const rows = await db
    .select()
    .from(contentFlagsTable)
    .where(
      and(
        eq(contentFlagsTable.reporterId, String(userId)),
        or(
          eq(contentFlagsTable.kind, "patient_report"),
          eq(contentFlagsTable.kind, "doctor_report"),
        ),
      ),
    )
    .orderBy(desc(contentFlagsTable.createdAt));
  const enriched = await attachReplies(rows as FlagRow[]);
  res.json({ reports: enriched });
});

// Notifications addressed TO the user from admins: warnings, bans, NSFW
// threshold actions, safety flags. Gives the patient/doctor visibility into
// their own moderation status and any admin replies they received.
router.get("/notifications", async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "userId required" });
  const rows = await db
    .select()
    .from(contentFlagsTable)
    .where(
      and(
        eq(contentFlagsTable.userId, String(userId)),
        or(
          eq(contentFlagsTable.kind, "safety"),
          eq(contentFlagsTable.kind, "nsfw_threshold"),
          eq(contentFlagsTable.kind, "patient_report"),
          eq(contentFlagsTable.kind, "doctor_report"),
          // Direct admin actions originated from the Users tab — they
          // need to surface in the user's notifications too.
          eq(contentFlagsTable.kind, "admin_action"),
        ),
      ),
    )
    .orderBy(desc(contentFlagsTable.createdAt));
  // Only surface flags that an admin has actually acted upon (warned/banned/
  // resolved/dismissed/replied) so the user isn't shown bare "open" flags
  // they haven't been notified about.
  const filtered = (rows as FlagRow[]).filter(
    (r) =>
      r.status === "warned" ||
      r.status === "banned" ||
      r.status === "resolved" ||
      r.status === "dismissed",
  );
  const enriched = await attachReplies(filtered);
  // Also include any open flag that has an admin reply, so users see direct
  // admin messages even before status changes.
  const openWithReplies = await attachReplies(
    (rows as FlagRow[]).filter((r) => r.status === "open"),
  );
  const openWithAdminReply = openWithReplies.filter((r) =>
    (r.replies ?? []).some((rep) => rep!.authorRole === "admin"),
  );
  const merged = [...enriched, ...openWithAdminReply].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
  res.json({ notifications: merged });
});

// Patient or doctor adds a follow-up reply on their own report.
router.post("/:id/reply", async (req, res) => {
  const { id } = req.params;
  const { authorId, authorName, message } = req.body || {};
  if (!authorId || !message) {
    return res.status(400).json({ error: "Missing fields" });
  }
  const trimmed = String(message).trim();
  if (!trimmed) return res.status(400).json({ error: "Empty message" });
  const flag = (await db
    .select()
    .from(contentFlagsTable)
    .where(eq(contentFlagsTable.id, id))
    .limit(1))[0];
  if (!flag) return res.status(404).json({ error: "Not found" });
  if (flag.reporterId !== String(authorId)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const replyId = randomId("rep");
  await db.insert(flagRepliesTable).values({
    id: replyId,
    flagId: id,
    authorRole: "user",
    authorId: String(authorId),
    authorName: String(authorName || flag.reporterName || "User"),
    message: trimmed,
  });
  const inserted = (await db
    .select()
    .from(flagRepliesTable)
    .where(eq(flagRepliesTable.id, replyId))
    .limit(1))[0]!;
  res.status(201).json({ reply: inserted });
});

export default router;
export { attachReplies };
export type { FlagRow };
