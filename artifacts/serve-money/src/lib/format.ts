import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return "0 XAF";
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(amount) + ' XAF';
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('237') && cleaned.length === 12) {
    return `+237 ${cleaned.slice(3, 4)}${cleaned.slice(4, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9, 12)}`;
  }
  return phone;
}

export function formatDateRel(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: fr });
}

export function formatDateFull(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  return format(new Date(dateStr), 'dd MMMM yyyy, HH:mm', { locale: fr });
}
