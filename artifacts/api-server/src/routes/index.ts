import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import historyRouter from "./history";
import adminRouter from "./admin";
import hospitalsRouter from "./hospitals";
import chatRouter from "./chat";
import preferencesRouter from "./preferences";
import clinicsRouter from "./clinics";
import appointmentsRouter from "./appointments";
import attachmentsRouter from "./attachments";
import filesAnalyzeRouter from "./files-analyze";
import scansRouter from "./scans";
import voiceTranscribeRouter from "./voice-transcribe";
import reportsRouter from "./reports";
import usersListRouter from "./users-list";
import subscriptionsRouter from "./subscriptions";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/history", historyRouter);
router.use("/admin", adminRouter);
router.use("/hospitals", hospitalsRouter);
router.use("/chat", chatRouter);
router.use("/preferences", preferencesRouter);
router.use("/clinics", clinicsRouter);
router.use("/appointments", appointmentsRouter);
router.use("/attachments", attachmentsRouter);
router.use("/files", filesAnalyzeRouter);
router.use("/scans", scansRouter);
router.use("/voice", voiceTranscribeRouter);
router.use("/reports", reportsRouter);
router.use("/users", usersListRouter);
router.use("/subscriptions", subscriptionsRouter);

export default router;
