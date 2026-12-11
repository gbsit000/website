// app/(public)/products/page.jsx
import ProductPagination from "@/components/ProductPagination";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify"; // slugify bersama, sama dengan sitemap & halaman produk

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://triplerichproduction.co.id";
const BRAND = "Triple Rich Production";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;

  // URL dengan parameter apa pun (?page=, ?limit=, ?q=, dst.) tidak diindeks
  const hasParams = Object.keys(sp || {}).length > 0;

  return {
    title: `Katalog Produk | ${BRAND}`,
    description: `Daftar produk lengkap dari ${BRAND}.`,
    // halaman bersih: canonical ke dirinya; berparameter: cukup noindex
    alternates: hasParams ? undefined : { canonical: `${SITE_URL}/products` },
    robots: hasParams ? { index: false, follow: true } : undefined,
  };
}

export default async function Page({ searchParams }) {
  const params = await searchParams;

  // Validasi dan batasi nilai dari URL
  const page = Math.max(parseInt(params?.page || "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(params?.limit || "20", 10) || 20, 1),
    100,
  );

  // q bisa berupa array kalau URL-nya ?q=a&q=b, jadi ambil yang pertama
  const rawQ = Array.isArray(params?.q) ? params.q[0] : params?.q;
  const query = (rawQ || "").trim().slice(0, 100);

  // pecah jadi kata-kata (maks. 5); semua kata harus cocok (AND)
  const terms = query.split(/\s+/).filter(Boolean).slice(0, 5);

  const skip = (page - 1) * limit;

  const whereCondition = {
    published: true,
    // filter pencarian hanya dipasang kalau ada kata kunci (hindari LIKE '%%')
    ...(terms.length > 0 && {
      AND: terms.map((term) => ({
        OR: [{ name: { contains: term } }, { tag: { contains: term } }],
      })),
    }),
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
        <h2 className="mb-6 text-2xl font-bold tracking-tight text-gray-900">
          Katalog Produk
        </h2>

        {query && (
          <p className="mb-4 text-sm text-gray-600">
            {totalProduct} hasil untuk &quot;{query}&quot;
          </p>
        )}

        {products.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
            {query
              ? "Produk tidak ditemukan. Coba kata kunci lain."
              : "Belum ada produk."}
          </p>
        ) : (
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
        )}
      </section>

      <ProductPagination
        total={totalProduct}
        page={page}
        limit={limit}
        q={query}
      />
    </div>
  );
}
