import RecentsClient from "./RecentsClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "최근 본 글" };

export default function RecentsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">최근 본 글</h1>
      <RecentsClient />
    </div>
  );
}
