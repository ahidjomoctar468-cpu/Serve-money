import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { InitiatePaymentBody, GetPaymentStatusParams } from "@workspace/api-zod";
import { isConfigured, isSandboxMode, initiateOrangePayment, checkOrangePaymentStatus } from "../lib/orange-money";
import { randomUUID } from "crypto";

const router = Router();

router.post("/initiate", async (req, res) => {
  const parseResult = InitiatePaymentBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Données invalides: " + parseResult.error.message });
    return;
  }

  const { recipientPhone, amount, currency, description } = parseResult.data;

  const [transaction] = await db
    .insert(transactionsTable)
    .values({
      recipientPhone,
      amount: String(amount),
      currency: currency ?? "XAF",
      description,
      status: "pending",
    })
    .returning();

  if (!isConfigured()) {
    await db
      .update(transactionsTable)
      .set({ status: "pending", orangePaymentId: `SANDBOX-${randomUUID()}`, updatedAt: new Date() })
      .where(eq(transactionsTable.id, transaction.id));

    res.json({
      paymentId: `SANDBOX-${transaction.id}`,
      status: "pending",
      message: "Mode sandbox: Orange credentials non configurés. La transaction a été enregistrée en simulation.",
      orangeOrderId: null,
      transactionId: transaction.id,
    });
    return;
  }

  try {
    const orderId = `SM-${transaction.id}-${Date.now()}`;
    const merchantKey = process.env["ORANGE_MERCHANT_KEY"] ?? "";
    const baseUrl = process.env["APP_BASE_URL"] ?? "https://localhost";

    const result = await initiateOrangePayment({
      recipientPhone,
      amount,
      currency: currency ?? "XAF",
      description: description ?? "",
      merchantKey,
      notifUrl: `${baseUrl}/api/payments/webhook`,
      returnUrl: `${baseUrl}/transactions/${transaction.id}`,
      cancelUrl: `${baseUrl}/send`,
      orderId,
    });

    const payToken = result.data?.payToken ?? `OM-${transaction.id}`;
    const txnid = result.data?.txnid ?? orderId;

    await db
      .update(transactionsTable)
      .set({ orangePaymentId: payToken, orangeOrderId: txnid, updatedAt: new Date() })
      .where(eq(transactionsTable.id, transaction.id));

    res.json({
      paymentId: payToken,
      status: "pending",
      message: result.message ?? "Paiement initié avec succès",
      orangeOrderId: txnid,
      transactionId: transaction.id,
    });
  } catch (err) {
    req.log.error({ err }, "Orange payment initiation failed");
    await db
      .update(transactionsTable)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(transactionsTable.id, transaction.id));

    res.status(503).json({ error: "Impossible de contacter les serveurs Orange Money. Réessayez plus tard." });
  }
});

router.get("/:paymentId/status", async (req, res) => {
  const parseResult = GetPaymentStatusParams.safeParse(req.params);
  if (!parseResult.success) {
    res.status(400).json({ error: "Paramètre invalide" });
    return;
  }

  const { paymentId } = parseResult.data;

  const transaction = await db.query.transactionsTable.findFirst({
    where: eq(transactionsTable.orangePaymentId, paymentId),
  });

  if (!transaction) {
    res.status(404).json({ error: "Paiement introuvable" });
    return;
  }

  if (!isConfigured() || paymentId.startsWith("SANDBOX-")) {
    res.json({
      paymentId,
      status: transaction.status,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      recipientPhone: transaction.recipientPhone,
      updatedAt: transaction.updatedAt.toISOString(),
    });
    return;
  }

  try {
    const statusResult = await checkOrangePaymentStatus(paymentId);
    const orangeStatus = statusResult.data?.txnstatus;

    let newStatus: "pending" | "success" | "failed" = transaction.status;
    if (orangeStatus === "SUCCESS") newStatus = "success";
    else if (orangeStatus === "FAILED" || orangeStatus === "EXPIRED") newStatus = "failed";

    if (newStatus !== transaction.status) {
      await db
        .update(transactionsTable)
        .set({ status: newStatus, updatedAt: new Date() })
        .where(eq(transactionsTable.id, transaction.id));
    }

    res.json({
      paymentId,
      status: newStatus,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      recipientPhone: transaction.recipientPhone,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Orange status check failed");
    res.json({
      paymentId,
      status: transaction.status,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      recipientPhone: transaction.recipientPhone,
      updatedAt: transaction.updatedAt.toISOString(),
    });
  }
});

router.post("/simulate-webhook", async (req, res) => {
  const { paymentId, outcome = "success" } = req.body as { paymentId?: string; outcome?: string };

  if (!paymentId) {
    res.status(400).json({ error: "paymentId est requis" });
    return;
  }

  if (!paymentId.startsWith("SANDBOX-")) {
    res.status(400).json({ error: "Simulation uniquement disponible pour les paiements SANDBOX (ID commençant par SANDBOX-)" });
    return;
  }

  const transaction = await db.query.transactionsTable.findFirst({
    where: eq(transactionsTable.orangePaymentId, paymentId),
  });

  if (!transaction) {
    res.status(404).json({ error: "Transaction introuvable pour cet ID de paiement" });
    return;
  }

  if (transaction.status !== "pending") {
    res.status(400).json({ error: `La transaction est déjà dans l'état: ${transaction.status}` });
    return;
  }

  const newStatus: "success" | "failed" = outcome === "failed" ? "failed" : "success";

  await db
    .update(transactionsTable)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(transactionsTable.id, transaction.id));

  req.log.info({ paymentId, newStatus, transactionId: transaction.id }, "Sandbox webhook simulated");

  res.json({
    message: `Transaction simulée avec succès: ${newStatus === "success" ? "Paiement confirmé" : "Paiement échoué"}`,
    transactionId: transaction.id,
    newStatus,
  });
});

router.post("/webhook", async (req, res) => {
  req.log.info({ body: req.body }, "Orange webhook received");
  const { pay_token, txnstatus } = req.body as { pay_token?: string; txnstatus?: string };

  if (pay_token && txnstatus) {
    let newStatus: "pending" | "success" | "failed" = "pending";
    if (txnstatus === "SUCCESS") newStatus = "success";
    else if (txnstatus === "FAILED" || txnstatus === "EXPIRED") newStatus = "failed";

    await db
      .update(transactionsTable)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(transactionsTable.orangePaymentId, pay_token));
  }

  res.json({ status: "ok" });
});

export default router;
