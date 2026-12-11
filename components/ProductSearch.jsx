// components/ProductSearch.jsx
"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "antd";

export default function ProductSearch({
  className = "max-w-4xl",
  placeholder = "Cari produk...",
  size = "large", // "small" | "middle" | "large"
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") || "";
  const onProductsPage = pathname === "/products";

  const [value, setValue] = useState(urlQ);
  const [isPending, startTransition] = useTransition();

  // sinkronkan input kalau URL berubah dari luar (klik logo / tombol Back)
  useEffect(() => {
    setValue(urlQ);
  }, [urlQ]);

  const handleSearch = (text) => {
    const q = (text || "").trim();
    const href = q ? `/products?q=${encodeURIComponent(q)}` : "/products";

    startTransition(() => {
      if (onProductsPage) {
        router.replace(href, { scroll: false });
      } else {
        router.push(href);
      }
    });
  };

  return (
    <Input.Search
      className={className}
      size={size}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onSearch={handleSearch}
      placeholder={placeholder}
      aria-label="Cari produk"
      maxLength={100}
      allowClear
      enterButton="Cari"
      loading={isPending}
    />
  );
}
