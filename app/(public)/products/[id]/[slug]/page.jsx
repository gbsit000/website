// app/(public)/products/[id]/[slug]/page.jsx
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import prisma from "@/lib/prisma";
import { slugify } from "@/lib/slugify";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://triplerichproduction.co.id";
const BRAND = "Triple Rich Production";

const getPublishedProduct = cache(async (id) => {
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) return null;

  return prisma.products.findFirst({
    where: { id: productId, published: true },
    include: {
      images: { select: { id: true, name: true } },
    },
  });
});

// Pastikan URL gambar absolut
const toAbsoluteUrl = (url) => {
  if (!url) return null;
  return url.startsWith("http")
    ? url
    : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

export async function generateMetadata({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const product = await getPublishedProduct(id);

  if (!product) {
    return {
      title: `Produk tidak ditemukan | ${BRAND}`,
      robots: { index: false, follow: false },
    };
  }

  const description = (product.metaDescription || product.description || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  const imageUrl = toAbsoluteUrl(product.images?.[0]?.name);
  const canonical = `${SITE_URL}/products/${product.id}/${slugify(product.name)}`;

  // URL yang memakai parameter (?page=, ?limit=, ?utm_..., dst.) tidak diindeks
  const hasParams = Object.keys(sp || {}).length > 0;

  return {
    title: `${product.name} | ${BRAND}`,
    description,
    keywords: product.metaKeywords || product.tag || product.name,
    // halaman bersih: canonical ke dirinya; berparameter: cukup noindex
    alternates: hasParams ? undefined : { canonical },
    robots: hasParams ? { index: false, follow: true } : undefined,
    openGraph: {
      title: product.name,
      description,
      url: canonical,
      siteName: BRAND,
      type: "website",
      images: imageUrl ? [{ url: imageUrl, alt: product.name }] : [],
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { id, slug } = await params;
  const product = await getPublishedProduct(id);

  // 404 sungguhan (bukan soft 404)
  if (!product) notFound();

  // Slug salah -> redirect 301 ke URL yang benar
  const correctSlug = slugify(product.name);
  if (slug !== correctSlug) {
    permanentRedirect(`/products/${product.id}/${correctSlug}`);
  }

  return (
    <main className="bg-white py-6">
      <ProductDetail product={product} />
    </main>
  );
}
