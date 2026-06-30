import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { eq, desc, count, sum } from "drizzle-orm";
import { isConfigured, isSandboxMode } from "../lib/orange-money";

const router = Router();

router.get("/summary", async (req, res) => {
  const [totalSentResult, countsByStatus, recentTransactions] = await Promise.all([
    db
      .select({ total: sum(transactionsTable.amount) })
      .from(transactionsTable)
      .where(eq(transactionsTable.status, "success")),
    db
      .select({ status: transactionsTable.status, count: count() })
      .from(transactionsTable)
      .groupBy(transactionsTable.status),
    db.query.transactionsTable.findMany({
      orderBy: [desc(transactionsTable.createdAt)],
      limit: 5,
    }),
  ]);

  const totalSent = Number(totalSentResult[0]?.total ?? 0);

  let successCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let totalTransactions = 0;

  for (const row of countsByStatus) {
    const c = Number(row.count);
    totalTransactions += c;
    if (row.status === "success") successCount = c;
    else if (row.status === "failed") failedCount = c;
    else if (row.status === "pending") pendingCount = c;
  }

  const serializedRecent = recentTransactions.map((t) => ({
    ...t,
    amount: Number(t.amount),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  res.json({
    totalSent,
    totalTransactions,
    successCount,
    failedCount,
    pendingCount,
    recentTransactions: serializedRecent,
  });
});

router.get("/orange-config", async (_req, res) => {
  res.json({
    configured: isConfigured(),
    sandboxMode: isSandboxMode(),
  });
});

export default router;
