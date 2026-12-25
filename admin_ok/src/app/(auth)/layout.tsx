const CONNECTED_SERVICES = [
  {
    name: 'Web OK',
    description: '공지사항, FAQ, 이벤트 등 컨텐츠 제공 웹 서비스',
    url: 'https://your-web-ok.example.com',
    platform: 'Web',
    active: true,
  },
  {
    name: 'App OK',
    description: 'Public API 기반 하이브리드 모바일 앱',
    url: null,
    installLinks: {
      android: 'https://expo.dev',
      ios: 'https://expo.dev',
    },
    platform: 'iOS · Android',
    active: true,
    isBeta: true,
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left: Branding & Features */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-white rounded-full translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="relative z-10 flex flex-col justify-between w-full p-12">
          {/* Top: Logo & Description */}
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Admin OK</h1>
            <p className="mt-3 text-lg text-gray-300 leading-relaxed max-w-md">
              유연하고 강력한 관리자 대시보드.<br />
              코드 변경 없이 메뉴와 컨텐츠를 자유롭게 구성하세요.
            </p>
          </div>

          {/* Middle: Features */}
          <div className="space-y-7">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">CMS & 미디어</h3>
                <p className="text-sm text-gray-400 mt-0.5">리치 텍스트 에디터, 미디어 라이브러리, 버전 관리, 예약 발행</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">대시보드 & 통계</h3>
                <p className="text-sm text-gray-400 mt-0.5">KPI 카드, 트렌드 차트, 활동 히트맵, 실시간 모니터링</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">워크플로우 & 자동화</h3>
                <p className="text-sm text-gray-400 mt-0.5">승인 프로세스, 크론 스케줄러, 자가 가입 신청</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">역할 기반 보안</h3>
                <p className="text-sm text-gray-400 mt-0.5">4단계 역할 체계, JWT 인증, 활동 로그, 감사 추적</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">알림 & 다국어</h3>
                <p className="text-sm text-gray-400 mt-0.5">인앱 알림, Slack 웹훅 연동, 다국어 번역 지원</p>
              </div>
            </div>
          </div>

          {/* Connected Services */}
          <div className="border-t border-white/10 pt-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">연결된 서비스</p>
            <div className="flex gap-3">
              {CONNECTED_SERVICES.map((svc) => (
                <div key={svc.name} className="flex-1">
                  <div className="h-full rounded-lg bg-white/5 border border-white/10 p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">{svc.name}</span>
                      {svc.isBeta ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 inline-block" />
                          테스트
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                          운영중
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">{svc.description}</p>
                    <div className="flex gap-2 mt-2">
                      {svc.url && (
                        <a
                          href={svc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-gray-200 transition-all"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                          바로가기
                        </a>
                      )}
                      {svc.installLinks && (
                        <>
                          <a
                            href={svc.installLinks.android}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-gray-200 transition-all"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.523 15.341a.96.96 0 0 0-.961.961.96.96 0 0 0 .961.961.96.96 0 0 0 .961-.961.96.96 0 0 0-.961-.961zm-11.046 0a.96.96 0 0 0-.961.961.96.96 0 0 0 .961.961.96.96 0 0 0 .961-.961.96.96 0 0 0-.961-.961zm11.405-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.567.152l-2.024 3.507A12.216 12.216 0 0 0 12 8.02c-1.862 0-3.627.384-5.136.933L4.84 5.446a.416.416 0 0 0-.567-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.258 0 17.83h24c-.344-3.572-2.688-6.644-6.118-8.51z"/></svg>
                            Android
                          </a>
                          <a
                            href={svc.installLinks.ios}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-gray-200 transition-all"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
                            iOS
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Contact */}
          <div className="border-t border-white/10 pt-4">
            <p className="text-xs text-gray-500">
              문의: <a href="mailto:contact@example.com" className="text-gray-400 hover:text-white transition-colors">contact@example.com</a>
            </p>
          </div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex w-full lg:w-1/2 items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md">
          {/* Mobile-only branding */}
          <div className="lg:hidden text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Admin OK</h1>
            <p className="text-sm text-gray-500 mt-1">유연하고 강력한 관리자 대시보드</p>
          </div>
          {children}
          {/* Mobile-only: Connected Services */}
          <div className="lg:hidden mt-8">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 text-center">연결된 서비스</p>
            <div className="flex gap-2">
              {CONNECTED_SERVICES.map((svc) => (
                <div key={svc.name} className="flex-1">
                  <div className="h-full rounded-lg border border-gray-200 bg-white p-3 text-center">
                    <div>
                      <span className="font-semibold text-sm text-gray-900">{svc.name}</span>
                      {svc.isBeta ? (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700">
                          테스트
                        </span>
                      ) : (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">
                          운영중
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 mt-2 justify-center">
                      {svc.url && (
                        <a
                          href={svc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all"
                        >
                          바로가기
                        </a>
                      )}
                      {svc.installLinks && (
                        <>
                          <a
                            href={svc.installLinks.android}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all"
                          >
                            Android
                          </a>
                          <a
                            href={svc.installLinks.ios}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all"
                          >
                            iOS
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Mobile-only footer */}
          <p className="lg:hidden text-center text-xs text-gray-400 mt-6">
            문의: <a href="mailto:contact@example.com" className="hover:text-gray-600 transition-colors">contact@example.com</a>
          </p>
        </div>
      </div>
    </div>
  );
}
