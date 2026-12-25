'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { API } from '@/constants';
import {
  FileText,
  Image,
  FileStack,
  UserX,
  GitBranch,
  Globe,
  Trash2,
  Bell,
  Key,
  FileBarChart,
} from 'lucide-react';
import type { JobTypeMetadata, SchedulerJobType } from '@/types/scheduler';

const ICON_MAP: Record<SchedulerJobType, React.ReactNode> = {
  CONTENT_PUBLISH: <FileText className="h-5 w-5" />,
  MEDIA_CLEANUP: <Image className="h-5 w-5" />,
  AUDIT_LOG_CLEANUP: <FileStack className="h-5 w-5" />,
  REGISTRATION_CLEANUP: <UserX className="h-5 w-5" />,
  VERSION_CLEANUP: <GitBranch className="h-5 w-5" />,
  HTTP_CALL: <Globe className="h-5 w-5" />,
  EXECUTION_CLEANUP: <Trash2 className="h-5 w-5" />,
  TRASH_CLEANUP: <Trash2 className="h-5 w-5" />,
  NOTIFICATION_CLEANUP: <Bell className="h-5 w-5" />,
  RATE_COUNTER_CLEANUP: <Key className="h-5 w-5" />,
  API_USAGE_LOG_CLEANUP: <FileBarChart className="h-5 w-5" />,
  NOTIFICATION_DISPATCH: <Bell className="h-5 w-5" />,
};

interface JobTypeSelectorProps {
  value: SchedulerJobType | '';
  onChange: (type: SchedulerJobType, metadata: JobTypeMetadata) => void;
}

export default function JobTypeSelector({ value, onChange }: JobTypeSelectorProps) {
  const [types, setTypes] = useState<JobTypeMetadata[]>([]);

  useEffect(() => {
    fetch(API.SCHEDULER.JOB_TYPES)
      .then(res => res.json())
      .then(json => {
        if (json.success) setTypes(json.data);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {types.map((t) => (
        <Card
          key={t.type}
          className={cn(
            'cursor-pointer transition-all hover:shadow-md',
            value === t.type && 'ring-2 ring-primary border-primary'
          )}
          onClick={() => onChange(t.type, t)}
        >
          <CardContent className="p-4 flex items-start gap-3">
            <div className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              value === t.type ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            )}>
              {ICON_MAP[t.type]}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-sm">{t.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
