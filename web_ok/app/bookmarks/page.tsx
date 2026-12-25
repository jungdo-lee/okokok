import BookmarksClient from "./BookmarksClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "북마크" };

export default function BookmarksPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">북마크</h1>
      <BookmarksClient />
    </div>
  );
}
