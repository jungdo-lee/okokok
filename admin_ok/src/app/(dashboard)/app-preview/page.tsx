'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Download,
  Info,
} from 'lucide-react';

const EXPO_PREVIEW_URL =
  'https://expo.dev';

const QR_API_URL = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&format=svg&data=${encodeURIComponent(EXPO_PREVIEW_URL)}`;

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function AndroidIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 00-8.94 0L5.65 5.67c-.19-.29-.51-.38-.83-.22-.31.16-.43.54-.26.85L6.4 9.48A10.78 10.78 0 002 18h20a10.78 10.78 0 00-4.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
    </svg>
  );
}

const STEPS = [
  {
    num: 1,
    title: 'Expo Go 앱 설치',
    desc: 'App Store(iOS) 또는 Play Store(Android)에서 "Expo Go" 앱을 검색하여 설치합니다.',
    platform: 'iOS / Android',
  },
  {
    num: 2,
    title: 'QR 코드 스캔',
    desc: '카메라 앱 또는 Expo Go 앱에서 아래 QR 코드를 스캔합니다.',
    platform: '카메라 / Expo Go',
  },
  {
    num: 3,
    title: '앱 테스트',
    desc: '자동으로 App OK 미리보기가 로드됩니다. Public API 기반 기능을 테스트해 보세요.',
    platform: 'App OK',
  },
] as const;

export default function AppPreviewPage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EXPO_PREVIEW_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = EXPO_PREVIEW_URL;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Smartphone className="h-6 w-6" />
          App OK 테스트
        </h2>
        <p className="text-muted-foreground mt-1">
          Public API 기반 하이브리드 모바일 앱
        </p>
      </div>

      {/* Platform Install Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a
          href="https://apps.apple.com/app/expo-go/id982107779"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 p-4 rounded-xl border bg-white hover:shadow-md transition-all group"
        >
          <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
            <AppleIcon className="h-7 w-7 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">Download on the</p>
            <p className="font-semibold">App Store</p>
          </div>
          <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>

        <a
          href="https://play.google.com/store/apps/details?id=host.exp.exponent"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 p-4 rounded-xl border bg-white hover:shadow-md transition-all group"
        >
          <div className="w-12 h-12 bg-[#34A853] rounded-xl flex items-center justify-center">
            <AndroidIcon className="h-7 w-7 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">GET IT ON</p>
            <p className="font-semibold">Google Play</p>
          </div>
          <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>

        <a
          href={EXPO_PREVIEW_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 p-4 rounded-xl border bg-white hover:shadow-md transition-all group"
        >
          <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center">
            <QrCode className="h-7 w-7 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">Expo Preview</p>
            <p className="font-semibold">QR로 설치하기</p>
          </div>
          <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code Card */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <QrCode className="h-5 w-5" />
              QR로 설치하기
            </CardTitle>
            <CardDescription>
              모바일 기기로 아래 QR 코드를 스캔하세요
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6">
            {/* QR Code */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={QR_API_URL}
                alt="App OK Expo Preview QR Code"
                width={280}
                height={280}
                className="rounded-lg"
              />
            </div>

            {/* App Info */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="default">Expo Preview</Badge>
              <Badge variant="outline">v1.0.0</Badge>
              <Badge variant="secondary">
                <AppleIcon className="h-3 w-3 mr-1" />
                iOS
              </Badge>
              <Badge variant="secondary">
                <AndroidIcon className="h-3 w-3 mr-1" />
                Android
              </Badge>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 w-full">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-4 w-4 mr-2 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4 mr-2" />
                )}
                {copied ? '복사됨!' : '링크 복사'}
              </Button>
              <Button className="flex-1" asChild>
                <a
                  href={EXPO_PREVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  브라우저에서 열기
                </a>
              </Button>
            </div>

            {/* Link Preview */}
            <div className="w-full bg-gray-50 rounded-lg p-3 border">
              <p className="text-xs text-muted-foreground font-mono break-all leading-relaxed">
                {EXPO_PREVIEW_URL}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Instructions Card */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                설치 가이드
              </CardTitle>
              <CardDescription>
                아래 단계를 따라 앱을 테스트하세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {STEPS.map((step) => (
                  <div key={step.num} className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
                      {step.num}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">{step.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {step.desc}
                      </p>
                      <Badge variant="outline" className="mt-2 text-xs">
                        {step.platform}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Notice */}
          <Card className="border-blue-200 bg-blue-50/50">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">참고사항</p>
                  <ul className="space-y-1 text-blue-700">
                    <li>- Expo Go 앱이 설치되어 있어야 합니다.</li>
                    <li>- Wi-Fi 또는 모바일 데이터 연결이 필요합니다.</li>
                    <li>- 미리보기는 개발 빌드이므로 실제 배포 버전과 차이가 있을 수 있습니다.</li>
                    <li>- 이 앱은 Admin OK Public API를 기반으로 동작합니다.</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
