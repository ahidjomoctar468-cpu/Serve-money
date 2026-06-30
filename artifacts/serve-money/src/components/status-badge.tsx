import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: "pending" | "success" | "failed" | string }) {
  switch (status) {
    case "success":
      return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-none" data-testid={`status-${status}`}>Succès</Badge>;
    case "failed":
      return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-none" data-testid={`status-${status}`}>Échoué</Badge>;
    case "pending":
      return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-none" data-testid={`status-${status}`}>En attente</Badge>;
    default:
      return <Badge variant="outline" data-testid={`status-${status}`}>{status}</Badge>;
  }
}
