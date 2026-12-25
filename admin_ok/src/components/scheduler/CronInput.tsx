'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface CronInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

const PRESETS = [
  { label: '매시간', value: '0 * * * *' },
  { label: '매일 02:00', value: '0 2 * * *' },
  { label: '매주 월요일', value: '0 2 * * 1' },
  { label: '매월 1일', value: '0 2 1 * *' },
];

export default function CronInput({ value, onChange, error }: CronInputProps) {
  const [description, setDescription] = useState('');
  const [nextRuns, setNextRuns] = useState<string[]>([]);
  const [isValid, setIsValid] = useState(true);

  useEffect(() => {
    if (!value.trim()) {
      setDescription('');
      setNextRuns([]);
      setIsValid(true);
      return;
    }

    // Validate and get description via dynamic import to avoid SSR issues
    import('@/lib/scheduler/cron-utils').then(({ isValidCron, describeCron, getNextRuns }) => {
      const valid = isValidCron(value);
      setIsValid(valid);
      if (valid) {
        setDescription(describeCron(value));
        const runs = getNextRuns(value, 5);
        setNextRuns(runs.map(d => d.toLocaleString('ko-KR')));
      } else {
        setDescription('');
        setNextRuns([]);
      }
    });
  }, [value]);

  return (
    <div className="space-y-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0 2 * * * (분 시 일 월 요일)"
        className={cn(
          value && !isValid && 'border-red-500 focus-visible:ring-red-500',
          value && isValid && 'border-green-500 focus-visible:ring-green-500'
        )}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* Presets */}
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((preset) => (
          <Button
            key={preset.value}
            type="button"
            variant="outline"
            size="sm"
            className="text-xs h-7"
            onClick={() => onChange(preset.value)}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {/* Description */}
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}

      {/* Next runs */}
      {nextRuns.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground font-medium">다음 실행 예정:</p>
          <div className="flex flex-wrap gap-1">
            {nextRuns.map((run, i) => (
              <Badge key={i} variant="outline" className="text-xs font-normal">
                {run}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
