import Image from "next/image";
import Link from "next/link";
import type { CatalogItem } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

type ProductCardProps = {
  item: CatalogItem;
  index?: number;
};

export function ProductCard({ item, index }: ProductCardProps) {
  const front = item.images.find((image) => image.view === "FRONT") ?? item.images[0];
  const source = front?.url ?? item.category.image ?? "/placeholders/dress.svg";
  const isPlaceholder = item.placeholder || front?.placeholder;

  return (
    <article className="product-card">
      <Link className="product-card-link" href={`/item/${item.slug}`} aria-label={`Lihat ${item.title}`}>
        <div className="product-card-visual">
          {typeof index === "number" && <span className="product-index">{String(index + 1).padStart(2, "0")}</span>}
          <Image className="product-card-image" src={source} alt={`Ilustrasi placeholder ${item.category.name.toLowerCase()} — ${item.title}`} width={800} height={1000} sizes="(max-width: 640px) 80vw, (max-width: 1000px) 42vw, 24vw" />
          {isPlaceholder && <span className="placeholder-stamp">Foto contoh</span>}
          <span className="product-card-open" aria-hidden="true">↗</span>
        </div>
        <div className="product-card-copy">
          <div>
            <p className="product-kicker">{item.category.name} <span>·</span> {item.size}</p>
            <h3>{item.title}</h3>
            <p className="product-subline">{item.color} <span>·</span> {item.owner.city ?? "Indonesia"}</p>
          </div>
          <p className="product-price"><strong>{formatRupiah(item.pricePerDay)}</strong><span> / hari</span></p>
        </div>
      </Link>
    </article>
  );
}
