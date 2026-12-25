'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ScheduleItem {
  id: string;
  content_id: string;
  schedule_type: 'PUBLISH' | 'UNPUBLISH' | 'BOTH';
  scheduled_at: string;
  status: string;
  content?: {
    id: string;
    data: Record<string, unknown>;
  };
}

interface ScheduleCalendarProps {
  month: string; // Format: '2026-02'
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function ScheduleCalendar({ month: initialMonth }: ScheduleCalendarProps) {
  const [month, setMonth] = useState(initialMonth);
  const [calendar, setCalendar] = useState<Record<string, ScheduleItem[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalendar();
  }, [month]);

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API.SCHEDULE_CALENDAR}?month=${month}`);
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setCalendar(result.data || {});
        }
      }
    } catch (err) {
      console.error('Failed to load calendar:', err);
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (delta: number) => {
    const [year, monthNum] = month.split('-').map(Number);
    const date = new Date(year, monthNum - 1 + delta, 1);
    const newMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setMonth(newMonth);
  };

  const getDaysInMonth = () => {
    const [year, monthNum] = month.split('-').map(Number);
    const firstDay = new Date(year, monthNum - 1, 1);
    const lastDay = new Date(year, monthNum, 0);
    const daysInMonth = lastDay.getDate();
    const firstDayOfWeek = firstDay.getDay();

    const days: (number | null)[] = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  };

  const getSchedulesForDay = (day: number): ScheduleItem[] => {
    const [year, monthNum] = month.split('-');
    const dateKey = `${year}-${monthNum}-${String(day).padStart(2, '0')}`;
    return calendar[dateKey] || [];
  };

  const getScheduleColor = (scheduleType: string) => {
    if (scheduleType === 'PUBLISH') return 'bg-blue-500';
    if (scheduleType === 'UNPUBLISH') return 'bg-red-500';
    return 'bg-purple-500';
  };

  const getContentTitle = (schedule: ScheduleItem): string => {
    if (!schedule.content?.data) return 'Untitled';
    const data = schedule.content.data;
    return (data.title as string) || (data.name as string) || 'Untitled';
  };

  const days = getDaysInMonth();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8" />
            <Skeleton className="h-8 w-8" />
          </div>
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{month}</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => navigateMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigateMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="border rounded-lg overflow-hidden">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 bg-muted">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="p-2 text-center text-sm font-medium border-r last:border-r-0"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7">
          {days.map((day, index) => {
            const schedules = day ? getSchedulesForDay(day) : [];

            return (
              <div
                key={index}
                className={`min-h-24 p-2 border-r border-b last:border-r-0 ${
                  day ? 'bg-white' : 'bg-muted/30'
                }`}
              >
                {day && (
                  <>
                    <div className="text-sm font-medium mb-1">{day}</div>
                    <div className="space-y-1">
                      {schedules.map((schedule) => (
                        <div
                          key={schedule.id}
                          className="text-xs p-1 rounded cursor-pointer hover:opacity-80"
                          onClick={() => {
                            window.location.href = `/contents/${schedule.content_id}`;
                          }}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <div
                              className={`w-2 h-2 rounded-full ${getScheduleColor(
                                schedule.schedule_type
                              )}`}
                            />
                            <span className="text-xs font-medium">
                              {schedule.schedule_type === 'PUBLISH' ? '발행' : '보관'}
                            </span>
                          </div>
                          <div className="text-xs truncate text-muted-foreground">
                            {getContentTitle(schedule)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(schedule.scheduled_at).toLocaleTimeString('ko-KR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span>발행</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span>보관</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-purple-500" />
          <span>양방향</span>
        </div>
      </div>
    </div>
  );
}
