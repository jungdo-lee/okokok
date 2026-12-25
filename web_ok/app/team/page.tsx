import type { Metadata } from "next";
import { TEAM_MEMBERS, ISSUES } from "@/lib/team";
import TeamDashboard from "./TeamDashboard";

export const metadata: Metadata = {
  title: "팀 워크스페이스",
  description: "CODE BLOOM 팀 현황 및 이슈 트래커",
};

export default function TeamPage() {
  const high = ISSUES.filter((i) => i.severity === "high").length;
  const done = ISSUES.filter((i) => i.status === "done").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            CODE BLOOM 🌸
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            &quot;우리가 코딩하면, 코드가 피어나요&quot; &mdash; 6인조 에이전트 개발팀 워크스페이스
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-red-700 font-medium dark:bg-red-900/30 dark:text-red-400">
            🔴 {high} Critical
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-muted-foreground font-medium">
            {done}/{ISSUES.length} 완료
          </span>
        </div>
      </div>

      {/* 워크플로우 */}
      <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">작업 흐름:</span>{" "}
          👑 수진(분석/배분) → 🖤 하윤 + 🩷 예린(동시 개발) → ⚡ 지안(인프라) → 🔍 소율(테스트) → 💜 다인(리뷰) → 👑 수진(통합)
        </p>
      </div>

      {/* 대시보드 */}
      <TeamDashboard members={TEAM_MEMBERS} issues={ISSUES} />
    </div>
  );
}
