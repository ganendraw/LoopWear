import Link from "next/link";
import { createOwnerItemAction } from "@/app/actions/items";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function NewOwnerItemPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireRole("OWNER");
  const [categories, colors, sizes, params] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.masterOption.findMany({ where: { active: true, group: { in: ["size", "color"] } }, orderBy: { order: "asc" } }),
    prisma.item.findMany({ where: { status: "PUBLISHED" }, distinct: ["size"], select: { size: true }, orderBy: { size: "asc" } }),
    searchParams,
  ]);
  const sizeValues = colors.filter((option) => option.group === "size").map((option) => option.value);
  const colorValues = colors.filter((option) => option.group === "color").map((option) => option.value);
  return (
    <main className="page-shell owner-dashboard">
      <SiteHeader />
      <section className="owner-page-heading"><div><span className="eyebrow">Langkah 01 · Informasi</span><h1>Daftarkan pakaian<span>.</span></h1><p>Mulai dari detail yang membantu penyewa tahu pakaian ini cocok untuk mereka.</p></div><Link className="text-link" href="/owner">Kembali ke dashboard</Link></section>
      <form action={createOwnerItemAction} className="owner-form">
        <span className="eyebrow">Informasi pakaian</span>
        <label>Nama pakaian<input maxLength={120} minLength={3} name="title" placeholder="Contoh: Dress satin untuk malam acara" required /></label>
        <label>Deskripsi<textarea maxLength={3000} minLength={20} name="description" placeholder="Ceritakan bahan, potongan, dan momen yang cocok." required rows={5} /></label>
        <div className="owner-form-grid">
          <label>Kategori<select defaultValue="" name="categoryId" required><option disabled value="">Pilih kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label>Ukuran<input list="existing-sizes" maxLength={24} name="size" placeholder="Pilih atau ketik ukuran" required /><datalist id="existing-sizes">{(sizeValues.length ? sizeValues : sizes.map(({ size }) => size)).map((size) => <option key={size} value={size} />)}</datalist></label>
          <label>Warna<input list="existing-colors" maxLength={40} name="color" placeholder="Contoh: Navy" required /><datalist id="existing-colors">{colorValues.map((color) => <option key={color} value={color} />)}</datalist></label>
          <label>Kondisi<input maxLength={80} name="condition" placeholder="Contoh: Sangat baik" required /></label>
          <label>Harga sewa / hari (Rp)<input min="1000" name="pricePerDay" required step="1000" type="number" /></label>
          <label>Deposit (Rp)<input min="0" name="deposit" required step="1000" type="number" /></label>
        </div>
        <span className="eyebrow owner-measurement-heading">Ukuran pakaian · cm (opsional)</span>
        <div className="owner-form-grid owner-form-grid-four">
          <label>Lingkar dada<input max="300" min="1" name="chest" step="0.5" type="number" /></label>
          <label>Pinggang<input max="300" min="1" name="waist" step="0.5" type="number" /></label>
          <label>Pinggul<input max="300" min="1" name="hips" step="0.5" type="number" /></label>
          <label>Panjang<input max="300" min="1" name="length" step="0.5" type="number" /></label>
        </div>
        {params.error && <p aria-live="polite" className="owner-error">{params.error}</p>}
        <Button className="owner-form-submit" size="lg" type="submit">Simpan draft dan lanjutkan <span aria-hidden="true">↗</span></Button>
      </form>
    </main>
  );
}
