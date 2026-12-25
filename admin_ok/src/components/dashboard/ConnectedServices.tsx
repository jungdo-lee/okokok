'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Globe,
  Smartphone,
  ExternalLink,
  Circle,
  Link2,
} from 'lucide-react';

interface ServiceInfo {
  name: string;
  description: string;
  url: string | null;
  installLinks?: { android: string; ios: string };
  icon: React.ReactNode;
  iconBg: string;
  platform: string;
  status: 'online' | 'offline' | 'coming_soon' | 'beta';
}

const SERVICES: ServiceInfo[] = [
  {
    name: 'Web OK',
    description: 'Admin OK Public API 기반 웹 서비스',
    url: 'https://your-web-ok.example.com',
    icon: <Globe className="h-6 w-6 text-blue-600" />,
    iconBg: 'bg-blue-50 border border-blue-200',
    platform: 'Web',
    status: 'online',
  },
  {
    name: 'App OK',
    description: 'Admin OK Public API 기반 하이브리드 앱',
    url: null,
    installLinks: {
      android: 'https://expo.dev',
      ios: 'https://expo.dev',
    },
    icon: <Smartphone className="h-6 w-6 text-emerald-600" />,
    iconBg: 'bg-emerald-50 border border-emerald-200',
    platform: 'iOS · Android',
    status: 'beta',
  },
];

const STATUS_CONFIG = {
  online: { label: '운영중', dotColor: 'text-green-500', badge: 'bg-green-50 text-green-700 border-green-200' },
  offline: { label: '오프라인', dotColor: 'text-red-500', badge: 'bg-red-50 text-red-700 border-red-200' },
  coming_soon: { label: '준비중', dotColor: 'text-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  beta: { label: '테스트', dotColor: 'text-violet-500', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
};

function ServiceCard({ service }: { service: ServiceInfo & { checked?: boolean } }) {
  const statusCfg = STATUS_CONFIG[service.status];

  return (
    <Card className="group relative overflow-hidden transition-all hover:shadow-lg hover:border-primary/20">
      <CardContent className="p-5">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${service.iconBg}`}>
            {service.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <h4 className="font-semibold text-base">{service.name}</h4>
              <Badge className={`text-xs px-2 py-0.5 ${statusCfg.badge}`}>
                <Circle className={`h-2 w-2 mr-1 fill-current ${statusCfg.dotColor}`} />
                {statusCfg.label}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{service.description}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-xs text-muted-foreground/70">{service.platform}</span>
            </div>
          </div>
          {service.url ? (
            <a href={service.url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="gap-1.5 shrink-0">
                <ExternalLink className="h-3.5 w-3.5" />
                바로가기
              </Button>
            </a>
          ) : service.installLinks ? (
            <div className="flex gap-2 shrink-0">
              <a href={service.installLinks.android} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.523 15.341a.96.96 0 0 0-.961.961.96.96 0 0 0 .961.961.96.96 0 0 0 .961-.961.96.96 0 0 0-.961-.961zm-11.046 0a.96.96 0 0 0-.961.961.96.96 0 0 0 .961.961.96.96 0 0 0 .961-.961.96.96 0 0 0-.961-.961zm11.405-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.567.152l-2.024 3.507A12.216 12.216 0 0 0 12 8.02c-1.862 0-3.627.384-5.136.933L4.84 5.446a.416.416 0 0 0-.567-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.258 0 17.83h24c-.344-3.572-2.688-6.644-6.118-8.51z"/></svg>
                  Android
                </Button>
              </a>
              <a href={service.installLinks.ios} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
                  iOS
                </Button>
              </a>
            </div>
          ) : (
            <Button variant="outline" size="sm" className="gap-1.5 shrink-0 opacity-50" disabled>
              준비중
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ConnectedServices() {
  const [services, setServices] = useState(SERVICES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function checkServices() {
      const updated = await Promise.all(
        SERVICES.map(async (svc) => {
          if (!svc.url) return { ...svc, checked: true };
          try {
            await fetch(svc.url, { method: 'HEAD', mode: 'no-cors' });
            if (!cancelled) return { ...svc, status: 'online' as const, checked: true };
          } catch {
            if (!cancelled) return { ...svc, status: 'offline' as const, checked: true };
          }
          return { ...svc, checked: true };
        })
      );
      if (!cancelled) {
        setServices(updated);
        setLoading(false);
      }
    }

    checkServices();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground">연결된 서비스</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-8 w-20 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Link2 className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-muted-foreground">연결된 서비스</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {services.map((svc) => (
          <ServiceCard key={svc.name} service={svc} />
        ))}
      </div>
    </div>
  );
}
