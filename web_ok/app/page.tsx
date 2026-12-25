import Link from "next/link";
import { getBanners, getNotices, getEvents, getActivePopups } from "@/lib/api";
import { getEventStatus, getEventStatusLabel, formatDateShort } from "@/lib/utils";
import BannerSlider from "@/components/banner/BannerSlider";
import Badge from "@/components/ui/Badge";
import PopupManager from "@/components/popup/PopupManager";

export default async function HomePage() {
  const [bannerRes, noticeRes, eventRes, popupRes] = await Promise.all([
    getBanners("메인 상단"),
    getNotices(1, 5),
    getEvents(1, 3),
    getActivePopups(),
  ]);

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-8 space-y-12">
        {/* Hero Banner */}
        {bannerRes.data.length > 0 && (
          <section>
            <BannerSlider banners={bannerRes.data} />
          </section>
        )}

        {/* Latest Notices */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">공지사항</h2>
            <Link
              href="/notices"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              전체보기 &rarr;
            </Link>
          </div>
          <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
            {noticeRes.data.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/notices/${item.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {item.data.is_pinned && <Badge variant="pinned">고정</Badge>}
                    {item.data.category && (
                      <Badge>{item.data.category}</Badge>
                    )}
                    <span className="truncate font-medium text-sm">
                      {item.data.title}
                    </span>
                  </div>
                  <time className="text-xs text-muted-foreground shrink-0 ml-4">
                    {formatDateShort(item.created_at)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Events */}
        {eventRes.data.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">이벤트</h2>
              <Link
                href="/events"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                전체보기 &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {eventRes.data.map((item) => {
                const status = getEventStatus(item.data.start_date, item.data.end_date);
                return (
                  <Link
                    key={item.id}
                    href={item.data.target_url || "#"}
                    className="group block rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    {item.data.thumbnail && (
                      <div className="aspect-[16/9] overflow-hidden bg-muted">
                        <img
                          src={item.data.thumbnail}
                          alt={item.data.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={status}>
                          {getEventStatusLabel(status)}
                        </Badge>
                        {item.data.event_type && (
                          <Badge>{item.data.event_type}</Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm line-clamp-2">
                        {item.data.title}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <PopupManager popups={popupRes.data} />
    </>
  );
}
