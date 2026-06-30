import { logger } from "./logger";

const ORANGE_API_BASE = "https://api.orange.com";
const ORANGE_TOKEN_URL = `${ORANGE_API_BASE}/oauth/v3/token`;
const ORANGE_PAYMENT_URL = `${ORANGE_API_BASE}/orange-money-webpay/cm/v1`;

export interface OrangeTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface OrangePaymentInitResponse {
  status: string;
  message: string;
  data?: {
    payToken: string;
    txnid: string;
    txnstatus: string;
  };
}

export interface OrangePaymentStatusResponse {
  status: string;
  data?: {
    txnstatus: string;
    txnid: string;
    amount: string;
    subscriberMsisdn: string;
  };
}

function getCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env["ORANGE_CLIENT_ID"];
  const clientSecret = process.env["ORANGE_CLIENT_SECRET"];
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isConfigured(): boolean {
  return getCredentials() !== null;
}

export function isSandboxMode(): boolean {
  return process.env["ORANGE_SANDBOX"] === "true" || !isConfigured();
}

async function getAccessToken(): Promise<string> {
  const creds = getCredentials();
  if (!creds) throw new Error("Orange credentials not configured");

  const auth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");

  const response = await fetch(ORANGE_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error({ status: response.status, body: text }, "Orange token request failed");
    throw new Error(`Orange token error: ${response.status}`);
  }

  const data = (await response.json()) as OrangeTokenResponse;
  return data.access_token;
}

export async function initiateOrangePayment(params: {
  recipientPhone: string;
  amount: number;
  currency: string;
  description: string;
  merchantKey: string;
  notifUrl: string;
  returnUrl: string;
  cancelUrl: string;
  orderId: string;
}): Promise<OrangePaymentInitResponse> {
  const token = await getAccessToken();

  const response = await fetch(`${ORANGE_PAYMENT_URL}/webpayment`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      merchant_key: params.merchantKey,
      currency: params.currency,
      order_id: params.orderId,
      amount: params.amount,
      return_url: params.returnUrl,
      cancel_url: params.cancelUrl,
      notif_url: params.notifUrl,
      lang: "fr",
      reference: params.description,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error({ status: response.status, body: text }, "Orange payment init failed");
    throw new Error(`Orange payment error: ${response.status}`);
  }

  return (await response.json()) as OrangePaymentInitResponse;
}

export async function checkOrangePaymentStatus(payToken: string): Promise<OrangePaymentStatusResponse> {
  const token = await getAccessToken();

  const response = await fetch(`${ORANGE_PAYMENT_URL}/paymentstatus`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ pay_token: payToken }),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error({ status: response.status, body: text }, "Orange status check failed");
    throw new Error(`Orange status error: ${response.status}`);
  }

  return (await response.json()) as OrangePaymentStatusResponse;
}
