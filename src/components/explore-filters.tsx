import type { CatalogFilters } from "@/lib/catalog";

type ExploreOptions = {
  categories: { slug: string; name: string }[];
  sizes: string[];
  colors: string[];
  cities: string[];
  filters: CatalogFilters;
};

export function ExploreFilters({ categories, sizes, colors, cities, filters }: ExploreOptions) {
  return (
    <form action="/explore" className="explore-filters" method="get">
      <label className="filter-field filter-search">
        <span>Cari pakaian</span>
        <input defaultValue={filters.q} name="q" placeholder="Nama atau jenis pakaian" type="search" />
      </label>
      <label className="filter-field">
        <span>Kategori</span>
        <select defaultValue={filters.category} name="category">
          <option value="">Semua kategori</option>
          {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
        </select>
      </label>
      <label className="filter-field">
        <span>Ukuran</span>
        <select defaultValue={filters.size} name="size"><option value="">Semua ukuran</option>{sizes.map((size) => <option key={size}>{size}</option>)}</select>
      </label>
      <label className="filter-field">
        <span>Warna</span>
        <select defaultValue={filters.color} name="color"><option value="">Semua warna</option>{colors.map((color) => <option key={color}>{color}</option>)}</select>
      </label>
      <label className="filter-field">
        <span>Kota</span>
        <select defaultValue={filters.city} name="city"><option value="">Semua kota</option>{cities.map((city) => <option key={city}>{city}</option>)}</select>
      </label>
      <label className="filter-field">
        <span>Harga minimum / hari</span>
        <input defaultValue={filters.minPrice} min="0" name="minPrice" placeholder="Rp 0" type="number" />
      </label>
      <label className="filter-field">
        <span>Harga maksimum / hari</span>
        <input defaultValue={filters.maxPrice} min="0" name="maxPrice" placeholder="Tanpa batas" type="number" />
      </label>
      <label className="filter-field">
        <span>Tersedia mulai</span>
        <input defaultValue={filters.startDate} name="startDate" type="date" />
      </label>
      <label className="filter-field">
        <span>Sampai tanggal</span>
        <input defaultValue={filters.endDate} name="endDate" type="date" />
      </label>
      <label className="filter-field">
        <span>Urutkan</span>
        <select defaultValue={filters.sort} name="sort">
          <option value="newest">Pilihan terbaru</option>
          <option value="price-low">Harga terendah</option>
          <option value="price-high">Harga tertinggi</option>
        </select>
      </label>
      <button className="filter-submit" type="submit">Terapkan filter <span aria-hidden="true">↗</span></button>
    </form>
  );
}
