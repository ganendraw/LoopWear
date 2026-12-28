import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return { rules: [{ userAgent: "*", allow: ["/", "/explore", "/item/", "/how-it-works", "/terms", "/privacy"], disallow: ["/admin", "/owner", "/orders", "/checkout", "/api", "/login", "/register", "/profile", "/wishlist"] }], sitemap: `${appUrl}/sitemap.xml` };
}
