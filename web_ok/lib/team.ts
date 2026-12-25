/* ── Team Types ── */

export type Severity = "high" | "medium" | "low";
export type IssueStatus = "todo" | "in_progress" | "done";
export type IssueCategory =
  | "security"
  | "a11y"
  | "performance"
  | "quality"
  | "architecture";

export interface TeamMember {
  name: string;
  nameEn: string;
  emoji: string;
  role: string;
  position: string;
  model: string;
  description: string;
  color: string;
  tools: string[];
}

export interface AnalysisIssue {
  id: string;
  title: string;
  category: IssueCategory;
  severity: Severity;
  status: IssueStatus;
  assignee: string;
  file?: string;
}

/* ── Team Members ── */

export const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "수진",
    nameEn: "sujin",
    emoji: "👑",
    role: "PM / 리더",
    position: "메인보컬 / 리더",
    model: "claude-opus-4-6",
    description: "팀의 리더이자 총괄 PM. 차분하지만 카리스마 있는 리더십으로 팀을 이끈다.",
    color: "#8B5CF6",
    tools: ["TeamCreate", "TaskCreate", "SendMessage"],
  },
  {
    name: "하윤",
    nameEn: "hayoon",
    emoji: "🖤",
    role: "Backend",
    position: "메인댄서",
    model: "claude-sonnet-4-6",
    description: "묵직하고 안정적인 백엔드 개발자. API 설계, DB 최적화의 달인.",
    color: "#1E293B",
    tools: ["Read", "Write", "Edit", "Bash", "Grep", "Glob"],
  },
  {
    name: "예린",
    nameEn: "yerin",
    emoji: "🩷",
    role: "Frontend",
    position: "리드보컬",
    model: "claude-sonnet-4-6",
    description: "비주얼과 실력을 겸비한 프론트엔드 개발자. 아름다운 UI의 창조자.",
    color: "#EC4899",
    tools: ["Read", "Write", "Edit", "Bash", "Grep", "Glob"],
  },
  {
    name: "지안",
    nameEn: "jian",
    emoji: "⚡",
    role: "DevOps",
    position: "메인래퍼",
    model: "gemini-2.5-flash",
    description: "빠르고 정확한 DevOps 엔지니어. CI/CD와 인프라를 번개처럼 세팅한다.",
    color: "#F59E0B",
    tools: ["Read", "Write", "Edit", "Bash", "Grep", "Glob"],
  },
  {
    name: "소율",
    nameEn: "soyul",
    emoji: "🔍",
    role: "QA",
    position: "서브보컬",
    model: "gemini-2.5-flash",
    description: "디테일의 여왕. 아무리 작은 버그도 놓치지 않는 예리한 눈.",
    color: "#10B981",
    tools: ["Read", "Write", "Edit", "Bash", "Grep", "Glob"],
  },
  {
    name: "다인",
    nameEn: "dain",
    emoji: "💜",
    role: "Code Reviewer",
    position: "막내 / 올라운더",
    model: "claude-opus-4-6",
    description: "막내지만 코드 리뷰는 누구보다 날카로운 올라운더.",
    color: "#7C3AED",
    tools: ["Read", "Grep", "Glob", "Bash"],
  },
];

/* ── Analysis Issues ── */

export const ISSUES: AnalysisIssue[] = [
  { id: "SEC-001", title: "API 키 클라이언트 번들 노출", category: "security", severity: "high", status: "todo", assignee: "하윤", file: ".env.local" },
  { id: "SEC-002", title: "SearchResults XSS 취약점", category: "security", severity: "high", status: "todo", assignee: "예린", file: "components/search/SearchResults.tsx" },
  { id: "SEC-003", title: "SafeHTML iframe 도메인 제한 필요", category: "security", severity: "high", status: "todo", assignee: "다인", file: "components/ui/SafeHTML.tsx" },
  { id: "QUA-001", title: "에러 무시 catch 블록 4곳", category: "quality", severity: "high", status: "todo", assignee: "하윤", file: "다수" },
  { id: "QUA-002", title: "API 상수 4곳 중복 정의", category: "quality", severity: "high", status: "todo", assignee: "하윤", file: "lib/api.ts 외 3곳" },
  { id: "A11-001", title: "MobileNav 포커스 트랩 부재", category: "a11y", severity: "high", status: "todo", assignee: "예린", file: "components/layout/MobileNav.tsx" },
  { id: "A11-002", title: "PopupManager 모달 접근성 미비", category: "a11y", severity: "high", status: "todo", assignee: "예린", file: "components/popup/PopupManager.tsx" },
  { id: "PER-001", title: "Next.js Image 미사용 (6곳)", category: "performance", severity: "high", status: "todo", assignee: "예린", file: "다수" },
  { id: "ARC-001", title: "next.config.ts 보안 헤더 미설정", category: "architecture", severity: "medium", status: "todo", assignee: "지안", file: "next.config.ts" },
  { id: "QUA-003", title: "Promise.all → Promise.allSettled", category: "quality", severity: "medium", status: "todo", assignee: "하윤", file: "app/page.tsx" },
  { id: "QUA-004", title: "fetch 타임아웃 설정 없음", category: "quality", severity: "medium", status: "todo", assignee: "하윤", file: "lib/api.ts" },
  { id: "QUA-005", title: "BookmarksClient/RecentsClient 95% 코드 중복", category: "quality", severity: "medium", status: "todo", assignee: "소율" },
  { id: "QUA-006", title: "getContentUrl 로직 3곳 중복", category: "quality", severity: "medium", status: "todo", assignee: "소율" },
  { id: "A11-003", title: "SearchBar autocomplete ARIA 없음", category: "a11y", severity: "medium", status: "todo", assignee: "예린", file: "components/search/SearchBar.tsx" },
  { id: "A11-004", title: "ThemeToggle 드롭다운 ARIA 불완전", category: "a11y", severity: "medium", status: "todo", assignee: "예린", file: "components/ui/ThemeToggle.tsx" },
  { id: "QUA-007", title: "테스트 프레임워크 도입 (현재 0건)", category: "quality", severity: "medium", status: "todo", assignee: "소율" },
  { id: "PER-002", title: "React 19 useOptimistic 미활용", category: "performance", severity: "low", status: "todo", assignee: "예린", file: "components/content/BookmarkButton.tsx" },
  { id: "QUA-008", title: "SVG 아이콘 인라인 중복", category: "quality", severity: "low", status: "todo", assignee: "예린" },
  { id: "A11-005", title: "prefers-reduced-motion 미대응", category: "a11y", severity: "low", status: "todo", assignee: "예린", file: "components/banner/BannerSlider.tsx" },
  { id: "ARC-002", title: "에러 추적 서비스(Sentry) 연동", category: "architecture", severity: "low", status: "todo", assignee: "지안" },
];

/* ── Helper Functions ── */

export function getIssuesByAssignee(name: string): AnalysisIssue[] {
  return ISSUES.filter((i) => i.assignee === name);
}

export function getIssuesByCategory(category: IssueCategory): AnalysisIssue[] {
  return ISSUES.filter((i) => i.category === category);
}

export function getIssueCounts(): { high: number; medium: number; low: number } {
  return {
    high: ISSUES.filter((i) => i.severity === "high").length,
    medium: ISSUES.filter((i) => i.severity === "medium").length,
    low: ISSUES.filter((i) => i.severity === "low").length,
  };
}

export function getStatusCounts(): { todo: number; in_progress: number; done: number } {
  return {
    todo: ISSUES.filter((i) => i.status === "todo").length,
    in_progress: ISSUES.filter((i) => i.status === "in_progress").length,
    done: ISSUES.filter((i) => i.status === "done").length,
  };
}
