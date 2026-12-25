'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface UsageData {
  date: string;
  count: number;
  errors?: number;
}

interface UsageChartProps {
  data: UsageData[];
}

export default function UsageChart({ data }: UsageChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center border rounded-lg bg-muted/20">
        <p className="text-sm text-muted-foreground">표시할 데이터가 없습니다</p>
      </div>
    );
  }

  // Format date to MM/DD
  const formattedData = data.map((item) => ({
    ...item,
    displayDate: formatDate(item.date),
  }));

  const hasErrors = data.some((item) => item.errors && item.errors > 0);

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={formattedData}
          margin={{
            top: 5,
            right: 10,
            left: 0,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="displayDate"
            tick={{ fontSize: 12 }}
            className="text-muted-foreground"
          />
          <YAxis
            tick={{ fontSize: 12 }}
            className="text-muted-foreground"
            tickFormatter={formatNumber}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--background))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '6px',
            }}
            labelStyle={{
              color: 'hsl(var(--foreground))',
              fontWeight: 500,
            }}
            /* eslint-disable @typescript-eslint/no-explicit-any */
            formatter={((value: any, name: any) => [
              formatNumber(value ?? 0),
              name === 'count' ? '요청' : '오류',
            ]) as any}
            /* eslint-enable @typescript-eslint/no-explicit-any */
          />
          {hasErrors && <Legend wrapperStyle={{ fontSize: '12px' }} />}
          <Line
            type="monotone"
            dataKey="count"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
            name="요청"
          />
          {hasErrors && (
            <Line
              type="monotone"
              dataKey="errors"
              stroke="hsl(var(--destructive))"
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              name="오류"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}/${day}`;
  } catch {
    return dateString;
  }
}

function formatNumber(value: number): string {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return value.toString();
}
