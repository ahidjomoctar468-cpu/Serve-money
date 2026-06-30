import { Layout } from "@/components/layout";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  useGetTransaction,
  getGetTransactionQueryKey,
  getGetAccountSummaryQueryKey,
  getListTransactionsQueryKey,
  useGetPaymentStatus,
  useSimulateWebhook,
} from "@workspace/api-client-react";
import { formatCurrency, formatPhone, formatDateFull, formatDateRel } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useParams, Link } from "wouter";
import { ArrowLeft, Copy, CheckCircle2, Clock, XCircle, RefreshCw, Activity, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";

export default function TransactionDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tx, isLoading, refetch } = useGetTransaction(id, {
    query: {
      enabled: !!id,
      queryKey: getGetTransactionQueryKey(id),
    },
  });

  useGetPaymentStatus(tx?.orangePaymentId || "", {
    query: {
      enabled: !!tx?.orangePaymentId && tx?.status === "pending",
      refetchInterval: 5000,
      queryKey: [tx?.orangePaymentId ?? ""],
    },
  });

  const simulateWebhook = useSimulateWebhook({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: data.newStatus === "success" ? "Paiement confirmé" : "Paiement échoué",
          description: data.message,
        });
        queryClient.invalidateQueries({ queryKey: getGetTransactionQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetAccountSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
        refetch();
      },
      onError: (err: { response?: { data?: { error?: string } } }) => {
        toast({
          title: "Erreur de simulation",
          description: err?.response?.data?.error ?? "Impossible de simuler le webhook.",
          variant: "destructive",
        });
      },
    },
  });

  const isSandbox = !!tx?.orangePaymentId?.startsWith("SANDBOX-");

  const handleSimulate = (outcome: "success" | "failed") => {
    if (!tx?.orangePaymentId) return;
    simulateWebhook.mutate({ data: { paymentId: tx.orangePaymentId, outcome } });
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ description: `${label} copié.` });
  };

  if (isLoading || !tx) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto space-y-6">
          <Skeleton className="h-8 w-32" />
          <Card>
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-6 w-48" />
              <div className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/transactions"
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          data-testid="link-back"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour à l'historique
        </Link>

        {/* Sandbox simulation banner */}
        {isSandbox && tx.status === "pending" && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4" data-testid="sandbox-banner">
            <div className="flex items-center gap-2 flex-1">
              <FlaskConical className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-800">Mode sandbox actif</p>
                <p className="text-xs text-amber-700">
                  Simule la réception d'un webhook Orange Money pour faire évoluer cette transaction.
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                onClick={() => handleSimulate("success")}
                disabled={simulateWebhook.isPending}
                data-testid="button-simulate-success"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirmer paiement
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-rose-300 text-rose-700 hover:bg-rose-50 gap-1.5"
                onClick={() => handleSimulate("failed")}
                disabled={simulateWebhook.isPending}
                data-testid="button-simulate-failed"
              >
                <XCircle className="h-3.5 w-3.5" />
                Simuler échec
              </Button>
            </div>
          </div>
        )}

        <Card className="overflow-hidden border-2">
          <div className="bg-muted/50 px-6 py-8 flex flex-col items-center justify-center text-center border-b">
            <div className="bg-primary/10 p-4 rounded-full mb-4">
              {tx.status === "success" ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              ) : tx.status === "failed" ? (
                <XCircle className="h-10 w-10 text-rose-500" />
              ) : (
                <Clock className="h-10 w-10 text-amber-500 animate-pulse" />
              )}
            </div>
            <h2 className="text-4xl font-bold tracking-tight mb-2">{formatCurrency(tx.amount)}</h2>
            <StatusBadge status={tx.status} />
            {isSandbox && (
              <Badge variant="outline" className="mt-2 text-xs text-amber-700 border-amber-300 bg-amber-50">
                Sandbox
              </Badge>
            )}
            <p className="text-sm text-muted-foreground mt-3">
              {formatDateFull(tx.createdAt)} ({formatDateRel(tx.createdAt)})
            </p>
          </div>

          <CardContent className="p-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x border-b">
              <div className="p-6 space-y-1">
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Bénéficiaire</p>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-semibold">{formatPhone(tx.recipientPhone)}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    onClick={() => handleCopy(tx.recipientPhone, "Numéro")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="p-6 space-y-1">
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Montant envoyé</p>
                <p className="text-lg font-semibold">{formatCurrency(tx.amount)}</p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {tx.description && (
                <div>
                  <p className="text-sm text-muted-foreground font-medium mb-1">Motif</p>
                  <div className="bg-muted/50 p-3 rounded-md text-sm">{tx.description}</div>
                </div>
              )}

              <Separator />

              <div className="space-y-3 pt-2">
                <p className="text-sm font-semibold flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Détails techniques
                </p>

                <div className="grid gap-3 text-sm">
                  <div className="flex items-center justify-between bg-muted/30 p-2.5 rounded border border-border/50">
                    <span className="text-muted-foreground">ID ServeMoney</span>
                    <div className="flex items-center gap-2 font-mono">
                      <span>#{tx.id}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() => handleCopy(tx.id.toString(), "ID")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {tx.orangePaymentId && (
                    <div className="flex items-center justify-between bg-muted/30 p-2.5 rounded border border-border/50" data-testid="field-payment-id">
                      <span className="text-muted-foreground">ID Paiement Orange</span>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="truncate max-w-[150px]">{tx.orangePaymentId}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                          onClick={() => handleCopy(tx.orangePaymentId!, "ID Orange")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {tx.orangeOrderId && (
                    <div className="flex items-center justify-between bg-muted/30 p-2.5 rounded border border-border/50">
                      <span className="text-muted-foreground">ID Commande Orange</span>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="truncate max-w-[150px]">{tx.orangeOrderId}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                          onClick={() => handleCopy(tx.orangeOrderId!, "ID Commande")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="bg-muted/30 p-4 border-t flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="gap-2"
              data-testid="button-refresh"
            >
              <RefreshCw className={`h-4 w-4 ${tx.status === "pending" && !isSandbox ? "animate-spin" : ""}`} />
              Rafraîchir le statut
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}
