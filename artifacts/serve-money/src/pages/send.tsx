import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useInitiatePayment, getGetAccountSummaryQueryKey, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { ArrowRight, Phone } from "lucide-react";

const formSchema = z.object({
  recipientPhone: z.string()
    .min(9, "Le numéro doit contenir au moins 9 chiffres")
    .max(15, "Le numéro est trop long")
    .regex(/^(\+237)?6[0-9]{8}$/, "Format invalide. Utilisez 6XXXXXXXX ou +2376XXXXXXXX"),
  amount: z.coerce.number()
    .min(100, "Le montant minimum est 100 XAF")
    .max(500000, "Le montant maximum est 500 000 XAF"),
  description: z.string().max(100, "La description est trop longue").optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function SendMoney() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipientPhone: "",
      amount: 1000,
      description: "",
    },
  });

  const initiatePayment = useInitiatePayment({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Transfert initié",
          description: "Le paiement a été envoyé avec succès.",
        });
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
      }
    }
  });

  function onSubmit(values: FormValues) {
    // Format phone: if starts with 6, prepend 237. Remove +.
    let phone = values.recipientPhone.replace(/\D/g, '');
    if (phone.length === 9 && phone.startsWith('6')) {
      phone = '237' + phone;
    }

    initiatePayment.mutate({
      data: {
        recipientPhone: phone,
        amount: values.amount,
        currency: "XAF",
        description: values.description || "",
      }
    });
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Envoyer de l'argent</h1>
          <p className="text-muted-foreground mt-1">Transférez des fonds instantanément via Orange Money.</p>
        </div>

        <Card>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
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
                          <Input placeholder="6XX XXX XXX" className="pl-10 text-lg" data-testid="input-phone" {...field} />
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
                          <Input type="number" className="text-2xl font-bold pl-4 pr-16 h-14" data-testid="input-amount" {...field} />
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
                <Button type="submit" size="lg" className="w-full sm:w-auto font-medium gap-2" disabled={initiatePayment.isPending} data-testid="button-submit">
                  {initiatePayment.isPending ? "Traitement..." : "Confirmer l'envoi"}
                  {!initiatePayment.isPending && <ArrowRight className="h-4 w-4" />}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </div>
    </Layout>
  );
}
