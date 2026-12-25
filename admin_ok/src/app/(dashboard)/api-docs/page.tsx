'use client';

import { useEffect, useState, useCallback } from 'react';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { BookOpen, Copy, Check } from 'lucide-react';

interface ContentType {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

interface Endpoint {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  params?: Array<{
    name: string;
    type: string;
    required: boolean;
    description: string;
  }>;
  queryParams?: Array<{
    name: string;
    type: string;
    required: boolean;
    description: string;
    default?: string;
  }>;
  exampleResponse?: string;
}

export default function ApiDocsPage() {
  const { hasAccess } = useMenuAccess('/api-docs');
  const [loading, setLoading] = useState(true);
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [apiKey, setApiKey] = useState('YOUR_API_KEY');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const fetchContentTypes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(API.CONTENT_TYPES);
      const json = await res.json();
      if (json.success) {
        setContentTypes(json.data);
      }
    } catch {
      toast.error('컨텐츠 타입 목록을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasAccess) fetchContentTypes();
  }, [hasAccess, fetchContentTypes]);

  const handleCopy = async (text: string, index: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error('복사에 실패했습니다.');
    }
  };

  if (!hasAccess) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">접근 권한이 없습니다.</h2>
          <p className="mt-2 text-muted-foreground">이 메뉴에 대한 접근 권한이 부여되지 않았습니다. 권한 관리에서 설정해주세요.</p>
        </div>
      </div>
    );
  }

  // Generate endpoints
  const authEndpoints: Endpoint[] = [
    {
      method: 'GET',
      path: '/api/public/v1/*',
      description: 'API Key를 헤더에 포함하여 요청합니다.',
      exampleResponse: JSON.stringify({
        success: true,
        data: '...',
      }, null, 2),
    },
  ];

  const listEndpoints: Endpoint[] = [
    {
      method: 'GET',
      path: '/api/public/v1/content-types',
      description: '사용 가능한 모든 컨텐츠 타입 목록을 조회합니다.',
      queryParams: [],
      exampleResponse: JSON.stringify({
        success: true,
        data: contentTypes.slice(0, 2).map(ct => ({
          id: ct.id,
          code: ct.code,
          name: ct.name,
          description: ct.description,
        })),
      }, null, 2),
    },
  ];

  const contentEndpoints: Endpoint[] = [];
  contentTypes.forEach(ct => {
    contentEndpoints.push(
      {
        method: 'GET',
        path: `/api/public/v1/contents/${ct.code}`,
        description: `${ct.name} 컨텐츠 목록을 조회합니다.`,
        queryParams: [
          { name: 'page', type: 'number', required: false, description: '페이지 번호', default: '1' },
          { name: 'limit', type: 'number', required: false, description: '페이지당 항목 수', default: '20' },
          { name: 'sort', type: 'string', required: false, description: '정렬 필드 (예: -created_at)', default: '-created_at' },
          { name: 'fields', type: 'string', required: false, description: '반환할 필드 (쉼표로 구분)', default: 'all' },
          { name: 'filter', type: 'string', required: false, description: '필터 조건 (예: status:published)', default: 'status:published' },
          { name: 'locale', type: 'string', required: false, description: '언어 코드 (예: ko, en)', default: 'ko' },
        ],
        exampleResponse: JSON.stringify({
          success: true,
          data: {
            data: [
              {
                id: 'example-id',
                title: '예시 컨텐츠',
                slug: 'example-content',
                status: 'published',
                published_at: '2026-02-12T00:00:00.000Z',
                created_at: '2026-02-12T00:00:00.000Z',
              },
            ],
            total: 1,
            page: 1,
            limit: 20,
          },
        }, null, 2),
      },
      {
        method: 'GET',
        path: `/api/public/v1/contents/${ct.code}/{id}`,
        description: `${ct.name} 컨텐츠 상세 정보를 조회합니다.`,
        params: [
          { name: 'id', type: 'string', required: true, description: '컨텐츠 ID' },
        ],
        queryParams: [
          { name: 'locale', type: 'string', required: false, description: '언어 코드 (예: ko, en)', default: 'ko' },
        ],
        exampleResponse: JSON.stringify({
          success: true,
          data: {
            id: 'example-id',
            title: '예시 컨텐츠',
            slug: 'example-content',
            status: 'published',
            published_at: '2026-02-12T00:00:00.000Z',
            data: {},
            created_at: '2026-02-12T00:00:00.000Z',
          },
        }, null, 2),
      },
      {
        method: 'GET',
        path: `/api/public/v1/contents/${ct.code}/slug/{slug}`,
        description: `${ct.name} 컨텐츠를 슬러그로 조회합니다.`,
        params: [
          { name: 'slug', type: 'string', required: true, description: '컨텐츠 슬러그' },
        ],
        queryParams: [
          { name: 'locale', type: 'string', required: false, description: '언어 코드 (예: ko, en)', default: 'ko' },
        ],
        exampleResponse: JSON.stringify({
          success: true,
          data: {
            id: 'example-id',
            title: '예시 컨텐츠',
            slug: 'example-content',
            status: 'published',
            published_at: '2026-02-12T00:00:00.000Z',
            data: {},
            created_at: '2026-02-12T00:00:00.000Z',
          },
        }, null, 2),
      },
    );
  });

  const mediaEndpoints: Endpoint[] = [
    {
      method: 'GET',
      path: '/api/public/v1/media/{id}',
      description: '미디어 파일의 메타데이터를 조회합니다.',
      params: [
        { name: 'id', type: 'string', required: true, description: '미디어 ID' },
      ],
      exampleResponse: JSON.stringify({
        success: true,
        data: {
          id: 'example-media-id',
          filename: 'example.jpg',
          url: '/uploads/example.jpg',
          mime_type: 'image/jpeg',
          size: 102400,
          width: 1920,
          height: 1080,
          created_at: '2026-02-12T00:00:00.000Z',
        },
      }, null, 2),
    },
  ];

  const renderEndpoint = (endpoint: Endpoint, index: number) => {
    const curlExample = `curl -X ${endpoint.method} \\
  '${typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'}${endpoint.path}${endpoint.queryParams && endpoint.queryParams.length > 0 ? '?' + endpoint.queryParams[0].name + '=' + (endpoint.queryParams[0].default || 'value') : ''}' \\
  -H 'X-Api-Key: ${apiKey}'`;

    const jsExample = `fetch('${typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'}${endpoint.path}${endpoint.queryParams && endpoint.queryParams.length > 0 ? '?' + endpoint.queryParams[0].name + '=' + (endpoint.queryParams[0].default || 'value') : ''}', {
  method: '${endpoint.method}',
  headers: {
    'X-Api-Key': '${apiKey}'
  }
})
  .then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.error(err));`;

    return (
      <Card key={index} className="mb-4">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Badge variant={endpoint.method === 'GET' ? 'default' : 'secondary'}>
                {endpoint.method}
              </Badge>
              <code className="text-sm font-mono">{endpoint.path}</code>
            </div>
          </div>
          <CardDescription className="mt-2">{endpoint.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {endpoint.params && endpoint.params.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">경로 파라미터</h4>
              <div className="space-y-2">
                {endpoint.params.map((param, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">
                      {param.name}
                    </code>
                    <Badge variant="outline" className="text-xs">
                      {param.type}
                    </Badge>
                    {param.required && (
                      <Badge variant="destructive" className="text-xs">
                        필수
                      </Badge>
                    )}
                    <span className="text-muted-foreground">{param.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {endpoint.queryParams && endpoint.queryParams.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">쿼리 파라미터</h4>
              <div className="space-y-2">
                {endpoint.queryParams.map((param, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">
                      {param.name}
                    </code>
                    <Badge variant="outline" className="text-xs">
                      {param.type}
                    </Badge>
                    {param.required && (
                      <Badge variant="destructive" className="text-xs">
                        필수
                      </Badge>
                    )}
                    <span className="text-muted-foreground flex-1">
                      {param.description}
                      {param.default && (
                        <span className="ml-2 text-xs">(기본값: {param.default})</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-sm font-semibold mb-2">예제 코드</h4>
            <Tabs defaultValue="curl" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="curl">cURL</TabsTrigger>
                <TabsTrigger value="javascript">JavaScript</TabsTrigger>
              </TabsList>
              <TabsContent value="curl" className="relative">
                <pre className="bg-muted p-4 rounded-md overflow-x-auto text-xs">
                  <code>{curlExample}</code>
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute top-2 right-2"
                  onClick={() => handleCopy(curlExample, `${index}-curl`)}
                >
                  {copiedIndex === `${index}-curl` ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </TabsContent>
              <TabsContent value="javascript" className="relative">
                <pre className="bg-muted p-4 rounded-md overflow-x-auto text-xs">
                  <code>{jsExample}</code>
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute top-2 right-2"
                  onClick={() => handleCopy(jsExample, `${index}-js`)}
                >
                  {copiedIndex === `${index}-js` ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </TabsContent>
            </Tabs>
          </div>

          {endpoint.exampleResponse && (
            <div>
              <h4 className="text-sm font-semibold mb-2">응답 예시</h4>
              <div className="relative">
                <pre className="bg-muted p-4 rounded-md overflow-x-auto text-xs">
                  <code>{endpoint.exampleResponse}</code>
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute top-2 right-2"
                  onClick={() => handleCopy(endpoint.exampleResponse!, `${index}-response`)}
                >
                  {copiedIndex === `${index}-response` ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">API 문서</h1>
        <p className="text-muted-foreground">Public Content API 엔드포인트 문서</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">API Key 설정</CardTitle>
          <CardDescription>
            아래에 API Key를 입력하면 예제 코드에 자동으로 적용됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            type="password"
            placeholder="API Key를 입력하세요"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="font-mono"
          />
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-2/3" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* Authentication */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <BookOpen className="h-6 w-6" />
              인증
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              모든 API 요청에는 <code className="bg-muted px-1.5 py-0.5 rounded">X-Api-Key</code> 헤더가 필요합니다.
            </p>
            {authEndpoints.map((endpoint, i) => renderEndpoint(endpoint, i))}
          </div>

          {/* Content Types */}
          <div>
            <h2 className="text-2xl font-bold mb-4">컨텐츠 타입 목록</h2>
            {listEndpoints.map((endpoint, i) => renderEndpoint(endpoint, 100 + i))}
          </div>

          {/* Content Endpoints */}
          <div>
            <h2 className="text-2xl font-bold mb-4">컨텐츠 조회</h2>
            <p className="text-sm text-muted-foreground mb-4">
              각 컨텐츠 타입별로 목록 조회, 상세 조회, 슬러그 조회 엔드포인트를 제공합니다.
            </p>
            {contentEndpoints.map((endpoint, i) => renderEndpoint(endpoint, 200 + i))}
          </div>

          {/* Media */}
          <div>
            <h2 className="text-2xl font-bold mb-4">미디어</h2>
            {mediaEndpoints.map((endpoint, i) => renderEndpoint(endpoint, 1000 + i))}
          </div>
        </>
      )}
    </div>
  );
}
