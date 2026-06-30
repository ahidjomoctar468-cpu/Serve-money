import { Router, type IRouter } from "express";
import healthRouter from "./health";
import paymentsRouter from "./payments";
import transactionsRouter from "./transactions";
import accountRouter from "./account";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/payments", paymentsRouter);
router.use("/transactions", transactionsRouter);
router.use("/account", accountRouter);

export default router;
