'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import type { ActivityHeatmapData } from '@/types/dashboard';

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
const HOUR_LABELS = [0, 3, 6, 9, 12, 15, 18, 21];

const COLOR_LEVELS = [
  '#ebedf0', // zero
  '#9be9a8', // low
  '#40c463', // medium
  '#30a14e', // high
  '#216e39', // very high
];

const CELL_SIZE = 16;
const CELL_GAP = 2;

function getColor(count: number, maxCount: number): string {
  if (count === 0) return COLOR_LEVELS[0];
  if (maxCount === 0) return COLOR_LEVELS[0];
  const ratio = count / maxCount;
  if (ratio <= 0.25) return COLOR_LEVELS[1];
  if (ratio <= 0.5) return COLOR_LEVELS[2];
  if (ratio <= 0.75) return COLOR_LEVELS[3];
  return COLOR_LEVELS[4];
}

export default function ActivityHeatmap() {
  const [data, setData] = useState<ActivityHeatmapData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(API.DASHBOARD.ACTIVITY_HEATMAP);
        const json = await res.json();
        if (!cancelled) {
          if (json.success && json.data) {
            setData(json.data);
          } else {
            setError(json.error || '데이터를 불러올 수 없습니다.');
          }
        }
      } catch {
        if (!cancelled) {
          setError('네트워크 오류가 발생했습니다.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, []);

  // Build lookup map
  const countMap = new Map<string, number>();
  let maxCount = 0;
  data.forEach((item) => {
    countMap.set(`${item.day}-${item.hour}`, item.count);
    if (item.count > maxCount) maxCount = item.count;
  });

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<SVGRectElement>, day: number, hour: number) => {
      const count = countMap.get(`${day}-${hour}`) || 0;
      const rect = e.currentTarget.getBoundingClientRect();
      const parentRect = e.currentTarget.closest('svg')?.getBoundingClientRect();
      if (parentRect) {
        setTooltip({
          x: rect.left - parentRect.left + CELL_SIZE / 2,
          y: rect.top - parentRect.top - 8,
          text: `${DAY_LABELS[day]}요일 ${hour}시: ${count}건`,
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip(null);
  }, []);

  const labelWidth = 28;
  const headerHeight = 20;
  const gridWidth = 24 * (CELL_SIZE + CELL_GAP);
  const gridHeight = 7 * (CELL_SIZE + CELL_GAP);
  const svgWidth = labelWidth + gridWidth + 10;
  const svgHeight = headerHeight + gridHeight + 10;

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">활동 히트맵 (최근 4주)</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : error ? (
          <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
            {error}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="relative inline-block">
              <svg
                width={svgWidth}
                height={svgHeight}
                className="select-none"
              >
                {/* Hour labels at top */}
                {HOUR_LABELS.map((hour) => (
                  <text
                    key={`h-${hour}`}
                    x={labelWidth + hour * (CELL_SIZE + CELL_GAP) + CELL_SIZE / 2}
                    y={14}
                    textAnchor="middle"
                    className="fill-muted-foreground"
                    fontSize={10}
                  >
                    {hour}
                  </text>
                ))}

                {/* Day labels on left + cells */}
                {DAY_LABELS.map((dayLabel, dayIndex) => (
                  <g key={`day-${dayIndex}`}>
                    <text
                      x={0}
                      y={headerHeight + dayIndex * (CELL_SIZE + CELL_GAP) + CELL_SIZE / 2 + 4}
                      className="fill-muted-foreground"
                      fontSize={11}
                    >
                      {dayLabel}
                    </text>
                    {Array.from({ length: 24 }).map((_, hourIndex) => {
                      const count = countMap.get(`${dayIndex}-${hourIndex}`) || 0;
                      return (
                        <rect
                          key={`cell-${dayIndex}-${hourIndex}`}
                          x={labelWidth + hourIndex * (CELL_SIZE + CELL_GAP)}
                          y={headerHeight + dayIndex * (CELL_SIZE + CELL_GAP)}
                          width={CELL_SIZE}
                          height={CELL_SIZE}
                          rx={3}
                          fill={getColor(count, maxCount)}
                          className="cursor-pointer transition-opacity hover:opacity-80"
                          onMouseEnter={(e) => handleMouseEnter(e, dayIndex, hourIndex)}
                          onMouseLeave={handleMouseLeave}
                        />
                      );
                    })}
                  </g>
                ))}
              </svg>

              {/* Tooltip */}
              {tooltip && (
                <div
                  className="absolute pointer-events-none z-10 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md whitespace-nowrap"
                  style={{
                    left: tooltip.x,
                    top: tooltip.y,
                    transform: 'translate(-50%, -100%)',
                  }}
                >
                  {tooltip.text}
                </div>
              )}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground">
              <span>적음</span>
              {COLOR_LEVELS.map((color, i) => (
                <div
                  key={i}
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: color }}
                />
              ))}
              <span>많음</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
