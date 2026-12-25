import { getTermsList } from "@/lib/api";
import TermsClient from "./TermsClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "약관 및 정책",
};

export default async function TermsPage() {
  const { data: termsList } = await getTermsList();

  // Group by terms_type, keep only latest version per type
  const typeMap = new Map<string, (typeof termsList)[number]>();
  for (const item of termsList) {
    const type = item.data.terms_type;
    if (!typeMap.has(type)) {
      typeMap.set(type, item);
    }
  }
  const types = Array.from(typeMap.entries()).map(([type, item]) => ({
    type,
    item,
  }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">약관 및 정책</h1>
      <TermsClient types={types} />
    </div>
  );
}
