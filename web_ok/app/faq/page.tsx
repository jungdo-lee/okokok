import { getFAQs } from "@/lib/api";
import SafeHTML from "@/components/ui/SafeHTML";
import FAQClient from "./FAQClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "자주 묻는 질문",
};

export default async function FAQPage() {
  const { data: faqs } = await getFAQs();

  // Group by category
  const categories = Array.from(new Set(faqs.map((f) => f.data.category || "기타")));
  const grouped = categories.map((cat) => ({
    category: cat,
    items: faqs.filter((f) => (f.data.category || "기타") === cat),
  }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">자주 묻는 질문</h1>
      <FAQClient grouped={grouped} categories={categories} />
    </div>
  );
}
