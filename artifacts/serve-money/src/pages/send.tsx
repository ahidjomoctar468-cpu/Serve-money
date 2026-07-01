import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useInitiatePayment, getGetAccountSummaryQueryKey, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { ArrowRight, ArrowLeft, Phone, User, Banknote, FileText, ShieldCheck, AlertTriangle } from "lucide-react";
import { formatCurrency, formatPhone } from "@/lib/format";

const formSchema = z.object({
  recipientPhone: z
    .string()
    .min(9, "Le numéro doit contenir au moins 9 chiffres")
    .max(15, "Le numéro est trop long")
    .regex(/^(\+237)?6[0-9]{8}$/, "Format invalide. Utilisez 6XXXXXXXX ou +2376XXXXXXXX"),
  amount: z.coerce
    .number()
    .min(100, "Le montant minimum est 100 XAF")
    .max(500000, "Le montant maximum est 500 000 XAF"),
  description: z.string().max(100, "La description est trop longue").optional(),
});

type FormValues = z.infer<typeof formSchema>;

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9 && digits.startsWith("6")) return "237" + digits;
  return digits;
}

type Step = "form" | "confirm";

export default function SendMoney() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("form");
  const [confirmed, setConfirmed] = useState<FormValues | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { recipientPhone: "", amount: 1000, description: "" },
  });

  const initiatePayment = useInitiatePayment({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Transfert initié", description: "Le paiement a été envoyé avec succès." });
        queryClient.invalidateQueries({ queryKey: getGetAccountSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
        setLocation(`/transactions/${data.transactionId}`);
      },
      onError: (err: { response?: { data?: { error?: string } } }) => {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: err?.response?.data?.error ?? "Une erreur s'est produite lors de l'envoi.",
        });
        setStep("form");
      },
    },
  });

  function onReview(values: FormValues) {
    setConfirmed(values);
    setStep("confirm");
  }

  function onConfirmSend() {
    if (!confirmed) return;
    initiatePayment.mutate({
      data: {
        recipientPhone: normalizePhone(confirmed.recipientPhone),
        amount: confirmed.amount,
        currency: "XAF",
        description: confirmed.description ?? "",
      },
    });
  }

  const displayPhone = confirmed ? formatPhone(normalizePhone(confirmed.recipientPhone)) : "";

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Envoyer de l'argent</h1>
          <p className="text-muted-foreground mt-1">Transférez des fonds instantanément via Orange Money.</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-3" data-testid="step-indicator">
          <div className={`flex items-center gap-2 text-sm font-medium ${step === "form" ? "text-primary" : "text-muted-foreground"}`}>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${step === "form" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              1
            </span>
            Saisie
          </div>
          <div className="flex-1 h-px bg-border" />
          <div className={`flex items-center gap-2 text-sm font-medium ${step === "confirm" ? "text-primary" : "text-muted-foreground"}`}>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${step === "confirm" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              2
            </span>
            Confirmation
          </div>
        </div>

        {/* STEP 1 — Form */}
        {step === "form" && (
          <Card>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onReview)}>
                <CardHeader>
                  <CardTitle>Nouveau transfert</CardTitle>
                  <CardDescription>Remplissez les informations du bénéficiaire.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="recipientPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Numéro de téléphone</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <Input
                              placeholder="6XX XXX XXX"
                              className="pl-10 text-lg"
                              data-testid="input-phone"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>Numéro Orange Cameroun du bénéficiaire.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Montant (XAF)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              className="text-2xl font-bold pl-4 pr-16 h-14"
                              data-testid="input-amount"
                              {...field}
                            />
                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                              <span className="font-medium text-muted-foreground">XAF</span>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Motif (Optionnel)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Ex: Remboursement dîner..."
                            className="resize-none"
                            data-testid="input-description"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>

                <CardFooter className="bg-muted/50 flex justify-end py-4 rounded-b-xl border-t">
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto font-medium gap-2"
                    data-testid="button-review"
                  >
                    Vérifier le transfert
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        )}

        {/* STEP 2 — Confirmation */}
        {step === "confirm" && confirmed && (
          <div className="space-y-4">
            {/* Warning banner */}
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4" data-testid="confirm-warning">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                <span className="font-semibold">Vérifiez bien les informations ci-dessous.</span> Une fois confirmé, le transfert Orange Money sera lancé et ne pourra pas être annulé.
              </p>
            </div>

            {/* Summary card */}
            <Card className="border-2" data-testid="confirm-summary">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Récapitulatif du transfert
                </CardTitle>
              </CardHeader>

              <CardContent className="p-0">
                {/* Amount — hero */}
                <div className="bg-primary/5 border-y px-6 py-6 text-center">
                  <p className="text-sm text-muted-foreground uppercase tracking-wider font-medium mb-1">Montant à envoyer</p>
                  <p className="text-5xl font-bold tracking-tight text-primary" data-testid="confirm-amount">
                    {formatCurrency(confirmed.amount)}
                  </p>
                </div>

                {/* Details */}
                <div className="divide-y">
                  <div className="flex items-center gap-4 px-6 py-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted shrink-0">
                      <User className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Bénéficiaire</p>
                      <p className="text-lg font-semibold mt-0.5" data-testid="confirm-phone">{displayPhone}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 px-6 py-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted shrink-0">
                      <Banknote className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Réseau</p>
                      <p className="text-base font-semibold mt-0.5">Orange Money Cameroun (XAF)</p>
                    </div>
                  </div>

                  {confirmed.description && (
                    <div className="flex items-center gap-4 px-6 py-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted shrink-0">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Motif</p>
                        <p className="text-base font-semibold mt-0.5" data-testid="confirm-description">{confirmed.description}</p>
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Total line */}
                <div className="px-6 py-4 flex items-center justify-between bg-muted/30">
                  <p className="text-sm text-muted-foreground">Total débité de votre compte</p>
                  <p className="text-xl font-bold">{formatCurrency(confirmed.amount)}</p>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto gap-2"
                  onClick={() => setStep("form")}
                  disabled={initiatePayment.isPending}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Modifier
                </Button>
                <Button
                  size="lg"
                  className="w-full sm:flex-1 font-semibold gap-2"
                  onClick={onConfirmSend}
                  disabled={initiatePayment.isPending}
                  data-testid="button-confirm-send"
                >
                  {initiatePayment.isPending ? (
                    "Envoi en cours..."
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Confirmer et envoyer
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
