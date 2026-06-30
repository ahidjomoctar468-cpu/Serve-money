import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, XCircle, Wallet, Activity } from "lucide-react";
import { useGetAccountSummary, getGetAccountSummaryQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPhone, formatDateRel } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetAccountSummary({
    query: {
      queryKey: getGetAccountSummaryQueryKey(),
    }
  });

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Vue d'ensemble</h1>
            <p className="text-muted-foreground mt-1">Gérez vos transactions Orange Money avec facilité.</p>
          </div>
          <Link href="/send" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 shrink-0 gap-2" data-testid="link-quick-send">
            <ArrowRight className="h-4 w-4" />
            Envoyer de l'argent
          </Link>
        </div>

        {isLoading || !summary ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(i => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-4 rounded-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-primary">Total Envoyé</CardTitle>
                <Wallet className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground" data-testid="text-total-sent">{formatCurrency(summary.totalSent)}</div>
                <p className="text-xs text-muted-foreground mt-1">Sur {summary.totalTransactions} transactions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Réussies</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-success-count">{summary.successCount}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">En attente</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-pending-count">{summary.pendingCount}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Échouées</CardTitle>
                <XCircle className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-failed-count">{summary.failedCount}</div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Transactions récentes</h2>
            <Link href="/transactions" className="text-sm text-primary font-medium hover:underline flex items-center gap-1" data-testid="link-view-all">
              Voir tout <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <Card>
            {isLoading || !summary ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))}
              </div>
            ) : summary.recentTransactions.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center">
                <div className="bg-muted h-16 w-16 rounded-full flex items-center justify-center mb-4">
                  <Activity className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium">Aucune transaction</h3>
                <p className="text-muted-foreground mt-1 mb-6 max-w-md mx-auto">Vous n'avez pas encore effectué de transaction. Commencez par envoyer de l'argent.</p>
                <Link href="/send" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                  Envoyer de l'argent
                </Link>
              </div>
            ) : (
              <div className="divide-y">
                {summary.recentTransactions.map((tx) => (
                  <Link key={tx.id} href={`/transactions/${tx.id}`} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors" data-testid={`link-tx-${tx.id}`}>
                    <div className="flex items-center gap-4">
                      <div className="bg-primary/10 h-10 w-10 rounded-full flex items-center justify-center shrink-0">
                        <ArrowUpRight className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{formatPhone(tx.recipientPhone)}</p>
                        <p className="text-sm text-muted-foreground">{formatDateRel(tx.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="font-bold">{formatCurrency(tx.amount)}</p>
                        <div className="mt-1 flex justify-end">
                          <StatusBadge status={tx.status} />
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
