import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { useListTransactions, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPhone, formatDateFull } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ArrowUpRight, Filter, Search } from "lucide-react";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function Transactions() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const { data, isLoading } = useListTransactions({
    limit: 50,
    offset: 0,
    status: statusFilter !== "all" ? (statusFilter as any) : undefined
  }, {
    query: {
      queryKey: getListTransactionsQueryKey({
        limit: 50,
        offset: 0,
        status: statusFilter !== "all" ? (statusFilter as any) : undefined
      })
    }
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Historique</h1>
            <p className="text-muted-foreground mt-1">Toutes vos transactions Orange Money.</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Filtrer par statut" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes</SelectItem>
                <SelectItem value="success">Réussies</SelectItem>
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="failed">Échouées</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card className="overflow-hidden">
          {isLoading || !data ? (
            <div className="p-6 space-y-6">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <Skeleton className="h-5 w-24 ml-auto" />
                    <Skeleton className="h-5 w-16 ml-auto" />
                  </div>
                </div>
              ))}
            </div>
          ) : data.transactions.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center">
              <div className="bg-muted h-16 w-16 rounded-full flex items-center justify-center mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium">Aucune transaction trouvée</h3>
              <p className="text-muted-foreground mt-1 mb-6">Modifiez vos filtres ou effectuez un nouvel envoi.</p>
              {statusFilter !== "all" && (
                <Button variant="outline" onClick={() => setStatusFilter("all")}>
                  Effacer les filtres
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {data.transactions.map((tx) => (
                <Link key={tx.id} href={`/transactions/${tx.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-muted/50 transition-colors gap-4" data-testid={`link-tx-${tx.id}`}>
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 h-10 w-10 rounded-full flex items-center justify-center shrink-0">
                      <ArrowUpRight className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-base">{formatPhone(tx.recipientPhone)}</p>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm text-muted-foreground mt-0.5">
                        <span>{formatDateFull(tx.createdAt)}</span>
                        {tx.description && (
                          <>
                            <span className="hidden sm:inline">•</span>
                            <span className="truncate max-w-[200px]">{tx.description}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center pl-14 sm:pl-0">
                    <p className="font-bold text-lg whitespace-nowrap">{formatCurrency(tx.amount)}</p>
                    <div className="mt-1">
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}
