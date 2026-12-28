import { saveBusinessSettingsAction } from "@/app/actions/cms";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { defaultBusinessSettings, getBusinessSettings } from "@/lib/business-settings";

export const dynamic = "force-dynamic";
export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  await requireRole("ADMIN");
  const [settings, query] = await Promise.all([getBusinessSettings(), searchParams]);
  const values = settings ?? defaultBusinessSettings;
  return <main className="page-shell owner-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Admin · Pengaturan</span><h1>Aturan bisnis<span>.</span></h1><p>Perubahan memengaruhi booking baru dan persetujuan berikutnya. Semua nilai uang dalam Rupiah.</p></div></section>{query.error && <p className="owner-error">{query.error}</p>}{query.notice && <p className="owner-success">{query.notice}</p>}<form action={saveBusinessSettingsAction} className="theme-editor">{([["commissionRate", "Komisi (%)", 0, 100], ["minimumRentalDays", "Minimum hari sewa", 1, 90], ["lateFeeMultiplier", "Pengali denda telat per hari", 0, 10], ["cleaningGapDays", "Jeda cuci (hari)", 0, 30], ["ownerDecisionHours", "Batas keputusan pemilik (jam)", 1, 168], ["paymentWindowMinutes", "Batas pembayaran (menit)", 5, 1440]] as const).map(([name, label, min, max]) => <label key={name}>{label}<input defaultValue={values[name]} max={max} min={min} name={name} required type="number" /></label>)}<Button size="lg" type="submit">Simpan aturan bisnis</Button></form></main>;
}
