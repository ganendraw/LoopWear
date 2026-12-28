export const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return rupiah.format(amount);
}

export function formatDateJakarta(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(date);
}

export function formatDateTimeJakarta(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
}

export function formatCalendarDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Menunggu moderasi",
  PUBLISHED: "Tayang",
  REJECTED: "Perlu perbaikan",
  PAUSED: "Dijeda",
  REQUESTED: "Menunggu pemilik",
  APPROVED: "Menunggu pembayaran",
  PAID: "Sudah dibayar",
  HANDED_OVER: "Sedang disewa",
  RETURNED: "Menunggu pemeriksaan",
  COMPLETED: "Selesai",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  OVERDUE: "Terlambat",
  DISPUTED: "Dalam sengketa",
};

export function formatStatus(status: string): string {
  return statusLabels[status] ?? status.replaceAll("_", " ");
}
