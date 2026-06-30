import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { eq, desc, count, sum, and, SQL } from "drizzle-orm";
import { ListTransactionsQueryParams, GetTransactionParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parseResult = ListTransactionsQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Paramètres invalides" });
    return;
  }

  const { limit = 20, offset = 0, status = "all" } = parseResult.data;

  const conditions: SQL[] = [];
  if (status && status !== "all") {
    conditions.push(eq(transactionsTable.status, status as "pending" | "success" | "failed"));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [transactions, totalResult] = await Promise.all([
    db.query.transactionsTable.findMany({
      where: whereClause,
      orderBy: [desc(transactionsTable.createdAt)],
      limit,
      offset,
    }),
    db.select({ count: count() }).from(transactionsTable).where(whereClause),
  ]);

  const serialized = transactions.map((t) => ({
    ...t,
    amount: Number(t.amount),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  res.json({ transactions: serialized, total: totalResult[0]?.count ?? 0 });
});

router.get("/:id", async (req, res) => {
  const parseResult = GetTransactionParams.safeParse(req.params);
  if (!parseResult.success) {
    res.status(400).json({ error: "ID invalide" });
    return;
  }

  const { id } = parseResult.data;
  const transaction = await db.query.transactionsTable.findFirst({
    where: eq(transactionsTable.id, id),
  });

  if (!transaction) {
    res.status(404).json({ error: "Transaction introuvable" });
    return;
  }

  res.json({
    ...transaction,
    amount: Number(transaction.amount),
    createdAt: transaction.createdAt.toISOString(),
    updatedAt: transaction.updatedAt.toISOString(),
  });
});

export default router;
