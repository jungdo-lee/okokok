"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import type {
  TeamMember,
  AnalysisIssue,
  Severity,
  IssueStatus,
  IssueCategory,
} from "@/lib/team";

/* ── 라벨 맵 ── */

const CATEGORY_LABELS: Record<IssueCategory, string> = {
  security: "보안",
  a11y: "접근성",
  performance: "성능",
  quality: "코드 품질",
  architecture: "아키텍처",
};

const STATUS_LABELS: Record<IssueStatus, string> = {
  todo: "할 일",
  in_progress: "진행 중",
  done: "완료",
};

const SEVERITY_LABELS: Record<Severity, string> = {
  high: "높음",
  medium: "중간",
  low: "낮음",
};

const SEVERITY_ICON: Record<Severity, string> = {
  high: "🔴",
  medium: "🟡",
  low: "🟢",
};

/* ── 클래스 헬퍼 ── */

function severityClass(severity: Severity): string {
  return cn(
    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
    {
      high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
      medium:
        "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
      low: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    }[severity]
  );
}

function statusClass(status: IssueStatus): string {
  return cn(
    "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
    {
      todo: "bg-muted text-muted-foreground",
      in_progress:
        "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      done: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    }[status]
  );
}

/* ── Props ── */

interface TeamDashboardProps {
  members: TeamMember[];
  issues: AnalysisIssue[];
}

/* ── 컴포넌트 ── */

export default function TeamDashboard({ members, issues }: TeamDashboardProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<IssueCategory | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  /* 멤버별 이슈 수 */
  const issueCountByMember = useMemo(
    () =>
      members.reduce<Record<string, number>>((acc, m) => {
        acc[m.name] = issues.filter((i) => i.assignee === m.name).length;
        return acc;
      }, {}),
    [members, issues]
  );

  /* 필터링된 이슈 목록 */
  const filteredIssues = useMemo(
    () =>
      issues.filter((issue) => {
        const categoryMatch =
          selectedCategory === null || issue.category === selectedCategory;
        const memberMatch =
          selectedMember === null || issue.assignee === selectedMember;
        return categoryMatch && memberMatch;
      }),
    [issues, selectedCategory, selectedMember]
  );

  /* 통계 */
  const stats = useMemo(() => {
    const total = issues.length;
    const high = issues.filter((i) => i.severity === "high").length;
    const medium = issues.filter((i) => i.severity === "medium").length;
    const low = issues.filter((i) => i.severity === "low").length;
    const todo = issues.filter((i) => i.status === "todo").length;
    const inProgress = issues.filter((i) => i.status === "in_progress").length;
    const done = issues.filter((i) => i.status === "done").length;
    return { total, high, medium, low, todo, inProgress, done };
  }, [issues]);

  /* 담당 멤버 찾기 */
  const findMember = (name: string) =>
    members.find((m) => m.name === name);

  const handleMemberClick = (name: string) => {
    setSelectedMember((prev) => (prev === name ? null : name));
  };

  const handleCategoryClick = (cat: IssueCategory | null) => {
    setSelectedCategory((prev) => (prev === cat ? null : cat));
  };

  const ALL_CATEGORIES: Array<{ key: IssueCategory | null; label: string }> = [
    { key: null, label: "전체" },
    ...Object.entries(CATEGORY_LABELS).map(([k, v]) => ({
      key: k as IssueCategory,
      label: v,
    })),
  ];

  return (
    <div className="space-y-8">
      {/* ── 1. 멤버 카드 그리드 ── */}
      <section aria-label="팀 멤버">
        <h2 className="text-lg font-semibold mb-4 text-foreground">
          팀 멤버
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.map((member) => {
            const isSelected = selectedMember === member.name;
            return (
              <button
                key={member.name}
                type="button"
                onClick={() => handleMemberClick(member.name)}
                aria-label={`${member.name} 필터 ${isSelected ? "해제" : "적용"}`}
                aria-pressed={isSelected}
                className={cn(
                  "relative flex items-start gap-4 rounded-xl border border-border bg-background p-4 text-left transition-colors",
                  "hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected && "ring-2 ring-primary"
                )}
              >
                {/* 좌측 컬러 보더 */}
                <span
                  className="absolute left-0 top-3 bottom-3 w-1 rounded-full"
                  style={{ backgroundColor: member.color }}
                  aria-hidden="true"
                />

                <span className="text-3xl leading-none mt-0.5 select-none">
                  {member.emoji}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground truncate">
                      {member.name}
                    </span>
                    {/* 담당 이슈 수 뱃지 */}
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                        issueCountByMember[member.name] > 0
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {issueCountByMember[member.name] ?? 0}건
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {member.role}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {member.position} · {member.model}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        {selectedMember && (
          <p className="mt-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              className="underline hover:text-foreground transition-colors"
            >
              전체 보기
            </button>
            로 돌아가기
          </p>
        )}
      </section>

      {/* ── 2. 이슈 요약 통계 바 ── */}
      <section aria-label="이슈 통계">
        <h2 className="text-lg font-semibold mb-4 text-foreground">
          이슈 요약
        </h2>

        {/* 심각도별 수치 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {[
            { label: "전체", value: stats.total, color: "text-foreground" },
            { label: "🔴 높음", value: stats.high, color: "text-red-600 dark:text-red-400" },
            { label: "🟡 중간", value: stats.medium, color: "text-amber-600 dark:text-amber-400" },
            { label: "🟢 낮음", value: stats.low, color: "text-emerald-600 dark:text-emerald-400" },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-xl border border-border bg-background p-4 text-center"
            >
              <p className={cn("text-2xl font-bold", color)}>{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* 상태별 프로그레스 바 */}
        <div className="rounded-xl border border-border bg-background p-4 space-y-3">
          {(
            [
              {
                key: "todo" as IssueStatus,
                label: "할 일",
                value: stats.todo,
                barClass: "bg-muted-foreground/40",
              },
              {
                key: "in_progress" as IssueStatus,
                label: "진행 중",
                value: stats.inProgress,
                barClass: "bg-blue-500",
              },
              {
                key: "done" as IssueStatus,
                label: "완료",
                value: stats.done,
                barClass: "bg-emerald-500",
              },
            ] as const
          ).map(({ key, label, value, barClass }) => {
            const pct =
              stats.total > 0
                ? Math.round((value / stats.total) * 100)
                : 0;
            return (
              <div key={key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">
                    {value}건 ({pct}%)
                  </span>
                </div>
                <div
                  className="h-2 rounded-full bg-muted overflow-hidden"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${label} ${pct}%`}
                >
                  <div
                    className={cn("h-full rounded-full transition-all", barClass)}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 3. 이슈 목록/보드 ── */}
      <section aria-label="이슈 목록">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">이슈 목록</h2>
          <span className="text-sm text-muted-foreground">
            {filteredIssues.length}건
          </span>
        </div>

        {/* 카테고리 탭 */}
        <div
          className="flex flex-wrap gap-2 mb-4"
          role="tablist"
          aria-label="카테고리 필터"
        >
          {ALL_CATEGORIES.map(({ key, label }) => {
            const isActive = selectedCategory === key;
            return (
              <button
                key={key ?? "all"}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleCategoryClick(key)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* 이슈 테이블 */}
        {filteredIssues.length === 0 ? (
          <div className="rounded-xl border border-border bg-background py-16 text-center text-muted-foreground">
            해당하는 이슈가 없습니다.
          </div>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                      심각도
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                      ID
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      제목
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                      담당자
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                      상태
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                      파일
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-background">
                  {filteredIssues.map((issue) => {
                    const assigneeMember = findMember(issue.assignee);
                    return (
                      <tr
                        key={issue.id}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        {/* 심각도 */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={severityClass(issue.severity)}>
                            {SEVERITY_ICON[issue.severity]}{" "}
                            {SEVERITY_LABELS[issue.severity]}
                          </span>
                        </td>

                        {/* ID */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono text-xs text-muted-foreground">
                            {issue.id}
                          </span>
                        </td>

                        {/* 제목 */}
                        <td className="px-4 py-3">
                          <span className="font-medium text-foreground">
                            {issue.title}
                          </span>
                        </td>

                        {/* 담당자 */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          {assigneeMember ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span aria-hidden="true">
                                {assigneeMember.emoji}
                              </span>
                              <span className="text-foreground">
                                {assigneeMember.name}
                              </span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              {issue.assignee}
                            </span>
                          )}
                        </td>

                        {/* 상태 */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={statusClass(issue.status)}>
                            {STATUS_LABELS[issue.status]}
                          </span>
                        </td>

                        {/* 파일 */}
                        <td className="px-4 py-3">
                          {issue.file ? (
                            <span className="text-xs text-muted-foreground font-mono break-all">
                              {issue.file}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
