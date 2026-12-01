// app/sitemap.js
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";

// Jaring pengaman: sitemap dibuat ulang paling lama tiap 1 jam
export const revalidate = 3600;

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://triplerichproduction.co.id";

export default async function sitemap() {
  // Halaman statis (tanpa lastModified karena tanggalnya tidak akurat)
  const staticPages = [
    {
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Halaman dinamis dari database
  const products = await prisma.products.findMany({
    where: { published: true },
    select: { id: true, name: true, UpdatedAt: true },
  });

  const productPages = products.map((product) => ({
    url: `${BASE_URL}/products/${product.id}/${slugify(product.name)}`,
    lastModified: product.UpdatedAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticPages, ...productPages];
}
