import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import historyRouter from "./history";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/history", historyRouter);
router.use("/admin", adminRouter);

export default router;
