import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useGetOrangeConfig, getGetOrangeConfigQueryKey } from "@workspace/api-client-react";
import { AlertCircle, CheckCircle2, KeyRound, ShieldAlert, Code2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

export default function Settings() {
  const { data: config, isLoading, isError } = useGetOrangeConfig({
    query: {
      queryKey: getGetOrangeConfigQueryKey()
    }
  });

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
          <p className="text-muted-foreground mt-1">Configuration de l'intégration Orange Money.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              API Orange Developer
            </CardTitle>
            <CardDescription>État de la connexion avec les services Orange.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-32 w-full rounded-lg" />
              </div>
            ) : isError || !config ? (
              <Alert variant="destructive">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Erreur de communication</AlertTitle>
                <AlertDescription>
                  Impossible de vérifier l'état de la configuration. Veuillez réessayer plus tard.
                </AlertDescription>
              </Alert>
            ) : !config.configured ? (
              <div className="space-y-6">
                <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  <AlertTitle className="text-base font-semibold">Aucune clé Orange Developer configurée</AlertTitle>
                  <AlertDescription className="mt-2 text-sm leading-relaxed">
                    L'application ne peut pas traiter de vrais paiements sans les identifiants d'API.
                  </AlertDescription>
                </Alert>

                <div className="bg-muted p-6 rounded-lg border space-y-4">
                  <h3 className="font-medium flex items-center gap-2">
                    <Code2 className="h-4 w-4" />
                    Comment configurer ?
                  </h3>
                  <div className="space-y-4 text-sm">
                    <p>Ajoutez les variables d'environnement suivantes dans votre configuration :</p>
                    <div className="bg-background rounded border p-4 space-y-3 font-mono text-xs">
                      <div>
                        <span className="text-muted-foreground"># Obligatoires pour l'authentification</span><br/>
                        <span className="text-primary font-semibold">ORANGE_CLIENT_ID</span>="votre_client_id"<br/>
                        <span className="text-primary font-semibold">ORANGE_CLIENT_SECRET</span>="votre_client_secret"
                      </div>
                      <div>
                        <span className="text-muted-foreground"># Optionnels</span><br/>
                        <span className="text-primary font-semibold">ORANGE_MERCHANT_KEY</span>="votre_merchant_key"<br/>
                        <span className="text-primary font-semibold">ORANGE_ENV</span>="sandbox" <span className="text-muted-foreground"># ou "prod"</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="p-6 rounded-xl border bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 flex items-start gap-4">
                  <div className="bg-emerald-100 dark:bg-emerald-900 p-2 rounded-full shrink-0">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-emerald-900 dark:text-emerald-300">API configurée avec succès</h3>
                    <p className="text-emerald-700 dark:text-emerald-400/80 text-sm mt-1">
                      ServeMoney est connecté à Orange Developer.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="p-4 rounded-lg border bg-card">
                    <div className="text-sm font-medium text-muted-foreground mb-1">Environnement</div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2.5 w-2.5 rounded-full ${config.sandboxMode ? 'bg-amber-500' : 'bg-primary'}`} />
                      <span className="font-semibold">
                        {config.sandboxMode ? 'Sandbox (Test)' : 'Production (Live)'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border bg-card">
                    <div className="text-sm font-medium text-muted-foreground mb-1">État du service</div>
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <span className="font-semibold">Opérationnel</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
