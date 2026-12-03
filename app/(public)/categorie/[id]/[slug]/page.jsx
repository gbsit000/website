// app/(public)/categorie/[id]/[slug]/page.jsx
import { notFound } from "next/navigation";
import Link from "next/link";
import ProductPagination from "@/components/ProductPagination";
import ProductCard from "@/components/ProductCard";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify"; // pakai slugify bersama, sama dengan halaman produk

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://triplerichproduction.co.id";
const BRAND = "Triple Rich Production";

export async function generateMetadata({ params, searchParams }) {
  const { id, slug } = await params;
  const sp = await searchParams;

  const base = `${SITE_URL}/categorie/${id}/${slug}`;
  const title = slug.replace(/-/g, " ");

  // URL dengan parameter apa pun (?page=, ?limit=, ?q=, dst.) tidak diindeks
  const hasParams = Object.keys(sp || {}).length > 0;

  return {
    title: `Katalog ${title} | ${BRAND}`,
    description: `Daftar produk ${title} dari ${BRAND}.`,
    // halaman bersih: canonical ke dirinya; berparameter: cukup noindex
    alternates: hasParams ? undefined : { canonical: base },
    robots: hasParams ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const { id, slug } = await params;
  const sParam = await searchParams;

  const categorieId = parseInt(id, 10);
  if (!Number.isInteger(categorieId) || categorieId <= 0) notFound();

  // Validasi dan batasi nilai dari URL
  const page = Math.max(parseInt(sParam?.page || "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(sParam?.limit || "20", 10) || 20, 1),
    100,
  );
  const query = sParam?.q || "";

  const skip = (page - 1) * limit;

  const whereCondition = {
    name: { contains: query },
    categorieId,
    published: true,
  };

  const [products, totalProduct] = await prisma.$transaction([
    prisma.products.findMany({
      where: whereCondition,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        images: { select: { id: true, name: true } },
      },
    }),
    prisma.products.count({ where: whereCondition }),
  ]);

  return (
    <div style={{ padding: "24px" }} className="bg-gray-50">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-bold capitalize tracking-tight text-gray-900">
          Katalog Produk {slug.replace(/-/g, " ")}
        </h2>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((item) => (
            <Link
              key={item.id}
              href={`/products/${item.id}/${slugify(item.name)}`}
              className="w-full block text-center text-xs font-medium text-white transition-colors"
            >
              <ProductCard product={item} />
            </Link>
          ))}
        </div>
      </section>

      <ProductPagination total={totalProduct} page={page} limit={limit} />
    </div>
  );
}
