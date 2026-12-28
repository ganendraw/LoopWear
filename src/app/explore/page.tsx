import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ExploreFilters } from "@/components/explore-filters";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { getCatalogPage, type CatalogFilters } from "@/lib/catalog";

type SearchParams = Record<string, string | string[] | undefined>;

function pageHref(filters: CatalogFilters, page: number): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "" && key !== "page") query.set(key, String(value));
  }
  query.set("page", String(page));
  return `/explore?${query.toString()}`;
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const data = await getCatalogPage(await searchParams);
  const start = data.total === 0 ? 0 : (data.filters.page - 1) * 12 + 1;
  const end = Math.min(data.filters.page * 12, data.total);

  return (
    <main className="page-shell explore-page">
      <SiteHeader />
      <section className="explore-heading">
        <div>
          <span className="eyebrow">Koleksi Loopwear · {data.total} pakaian</span>
          <h1>Temukan look<br />berikutnya<span>.</span></h1>
        </div>
        <p>Jelajahi pakaian komunitas untuk acara, akhir pekan, atau hari yang terasa spesial.</p>
      </section>

      <ExploreFilters categories={data.categories} sizes={data.sizes} colors={data.colors} cities={data.cities} filters={data.filters} />

      <section aria-labelledby="results-title" className="explore-results">
        <div className="results-heading">
          <h2 id="results-title">Pakaian pilihan</h2>
          <p>{start}–{end} dari {data.total} hasil</p>
        </div>
        {data.items.length > 0 ? (
          <div className="product-grid">
            {data.items.map((item, index) => <ProductCard index={(data.filters.page - 1) * 12 + index} item={item} key={item.id} />)}
          </div>
        ) : (
          <div className="empty-results">
            <span className="eyebrow">Belum ada pakaian yang cocok</span>
            <h2>Coba longgarkan filter pencarian.</h2>
            <p>Koleksi baru akan tampil di sini setelah pemilik mendaftarkan pakaian.</p>
            <Link className="text-link" href="/explore">Hapus semua filter</Link>
          </div>
        )}
        {data.pages > 1 && (
          <nav aria-label="Halaman koleksi" className="pagination">
            {data.filters.page > 1 && <Link href={pageHref(data.filters, data.filters.page - 1)}><Button variant="outline">← Sebelumnya</Button></Link>}
            <span>Halaman {data.filters.page} / {data.pages}</span>
            {data.filters.page < data.pages && <Link href={pageHref(data.filters, data.filters.page + 1)}><Button variant="outline">Selanjutnya →</Button></Link>}
          </nav>
        )}
      </section>
    </main>
  );
}
