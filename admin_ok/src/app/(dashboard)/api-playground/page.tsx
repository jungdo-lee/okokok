'use client';

import { useEffect, useState, useCallback } from 'react';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Play, Copy, Check, Loader2, RefreshCw } from 'lucide-react';

interface ContentType {
  id: string;
  code: string;
  name: string;
}

type EndpointType = 'list' | 'detail' | 'slug';

interface QueryParams {
  page: string;
  limit: string;
  sort: string;
  fields: string;
  locale: string;
}

interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number;
}

export default function ApiPlaygroundPage() {
  const { hasAccess, isLoading: menuLoading } = useMenuAccess('/api-playground');
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(true);

  // Request state
  const [apiKey, setApiKey] = useState('');
  const [selectedTypeCode, setSelectedTypeCode] = useState('');
  const [endpointType, setEndpointType] = useState<EndpointType>('list');
  const [detailId, setDetailId] = useState('');
  const [slugValue, setSlugValue] = useState('');
  const [params, setParams] = useState<QueryParams>({
    page: '1',
    limit: '20',
    sort: '',
    fields: '',
    locale: '',
  });

  // Response state
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [copied, setCopied] = useState(false);
  const [showHeaders, setShowHeaders] = useState(false);

  // Fetch content types
  const fetchContentTypes = useCallback(async () => {
    try {
      setLoadingTypes(true);
      const res = await fetch(`${API.CONTENT_TYPES}?limit=100`);
      const json = await res.json();
      if (json.success) {
        setContentTypes(json.data || []);
      }
    } catch {
      toast.error('컨텐츠 유형 목록을 불러올 수 없습니다.');
    } finally {
      setLoadingTypes(false);
    }
  }, []);

  useEffect(() => {
    if (hasAccess) {
      fetchContentTypes();
    }
  }, [hasAccess, fetchContentTypes]);

  // Build endpoint URL
  const buildEndpointUrl = useCallback(() => {
    if (!selectedTypeCode) return '';

    let baseUrl = `${window.location.origin}/api/public/v1/contents/${selectedTypeCode}`;

    if (endpointType === 'detail' && detailId) {
      baseUrl += `/${detailId}`;
    } else if (endpointType === 'slug' && slugValue) {
      baseUrl += `/slug/${slugValue}`;
    }

    const queryParams = new URLSearchParams();
    if (endpointType === 'list') {
      if (params.page) queryParams.set('page', params.page);
      if (params.limit) queryParams.set('limit', params.limit);
      if (params.sort) queryParams.set('sort', params.sort);
      if (params.fields) queryParams.set('fields', params.fields);
      if (params.locale) queryParams.set('locale', params.locale);
    } else {
      if (params.fields) queryParams.set('fields', params.fields);
      if (params.locale) queryParams.set('locale', params.locale);
    }

    const queryString = queryParams.toString();
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
  }, [selectedTypeCode, endpointType, detailId, slugValue, params]);

  // Build cURL command
  const buildCurlCommand = useCallback(() => {
    const url = buildEndpointUrl();
    if (!url) return '';

    let curl = `curl -X GET "${url}"`;
    if (apiKey) {
      curl += ` \\\n  -H "X-Api-Key: ${apiKey}"`;
    }

    return curl;
  }, [buildEndpointUrl, apiKey]);

  // Execute API request
  const executeRequest = useCallback(async () => {
    const url = buildEndpointUrl();
    if (!url) {
      toast.error('엔드포인트를 먼저 설정해주세요.');
      return;
    }

    try {
      setLoading(true);
      setResponse(null);

      const startTime = performance.now();
      const headers: HeadersInit = {};
      if (apiKey) {
        headers['X-Api-Key'] = apiKey;
      }

      const res = await fetch(url, { headers });
      const endTime = performance.now();

      const responseHeaders: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const body = await res.text();

      setResponse({
        status: res.status,
        statusText: res.statusText,
        headers: responseHeaders,
        body,
        time: Math.round(endTime - startTime),
      });

      if (res.ok) {
        toast.success('요청이 성공했습니다.');
      } else {
        toast.error(`요청 실패: ${res.status} ${res.statusText}`);
      }
    } catch (error) {
      toast.error('요청 중 오류가 발생했습니다.');
      setResponse({
        status: 0,
        statusText: 'Network Error',
        headers: {},
        body: JSON.stringify({ error: String(error) }, null, 2),
        time: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [buildEndpointUrl, apiKey]);

  // Copy cURL command
  const copyCurl = useCallback(() => {
    const curl = buildCurlCommand();
    if (curl) {
      navigator.clipboard.writeText(curl);
      setCopied(true);
      toast.success('cURL 명령어가 복사되었습니다.');
      setTimeout(() => setCopied(false), 2000);
    }
  }, [buildCurlCommand]);

  // Get status badge variant
  const getStatusVariant = (status: number) => {
    if (status >= 200 && status < 300) return 'default';
    if (status >= 400 && status < 500) return 'outline';
    return 'destructive';
  };

  if (menuLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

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

  const endpointUrl = buildEndpointUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">API Playground</h1>
        <p className="text-muted-foreground">Public Content API를 테스트합니다.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Panel - Request Builder */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>요청 설정</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* API Key */}
              <div className="space-y-2">
                <Label htmlFor="apiKey">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="API Key를 입력하세요 (선택사항)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>

              {/* Content Type */}
              <div className="space-y-2">
                <Label htmlFor="contentType">Content Type</Label>
                <Select
                  value={selectedTypeCode}
                  onValueChange={setSelectedTypeCode}
                  disabled={loadingTypes}
                >
                  <SelectTrigger id="contentType">
                    <SelectValue placeholder="컨텐츠 유형을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {contentTypes.map((type) => (
                      <SelectItem key={type.id} value={type.code}>
                        {type.name} ({type.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Endpoint Type */}
              <div className="space-y-2">
                <Label htmlFor="endpointType">Endpoint Type</Label>
                <Select
                  value={endpointType}
                  onValueChange={(v) => setEndpointType(v as EndpointType)}
                >
                  <SelectTrigger id="endpointType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="list">목록 (List)</SelectItem>
                    <SelectItem value="detail">상세 (Detail)</SelectItem>
                    <SelectItem value="slug">슬러그 (Slug)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Detail ID */}
              {endpointType === 'detail' && (
                <div className="space-y-2">
                  <Label htmlFor="detailId">Content ID</Label>
                  <Input
                    id="detailId"
                    placeholder="컨텐츠 ID를 입력하세요"
                    value={detailId}
                    onChange={(e) => setDetailId(e.target.value)}
                  />
                </div>
              )}

              {/* Slug */}
              {endpointType === 'slug' && (
                <div className="space-y-2">
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    placeholder="슬러그를 입력하세요"
                    value={slugValue}
                    onChange={(e) => setSlugValue(e.target.value)}
                  />
                </div>
              )}

              {/* HTTP Method */}
              <div className="space-y-2">
                <Label>HTTP Method</Label>
                <Badge variant="secondary">GET</Badge>
              </div>

              {/* Endpoint URL */}
              <div className="space-y-2">
                <Label>Endpoint URL</Label>
                <div className="p-3 bg-muted rounded-md font-mono text-xs break-all">
                  {endpointUrl || '엔드포인트가 생성되지 않았습니다.'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Query Parameters */}
          <Card>
            <CardHeader>
              <CardTitle>Query Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {endpointType === 'list' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="page">page</Label>
                      <Input
                        id="page"
                        type="number"
                        placeholder="1"
                        value={params.page}
                        onChange={(e) => setParams({ ...params, page: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="limit">limit</Label>
                      <Input
                        id="limit"
                        type="number"
                        placeholder="20"
                        value={params.limit}
                        onChange={(e) => setParams({ ...params, limit: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sort">sort</Label>
                    <Input
                      id="sort"
                      placeholder="-created_at"
                      value={params.sort}
                      onChange={(e) => setParams({ ...params, sort: e.target.value })}
                    />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="fields">fields</Label>
                <Input
                  id="fields"
                  placeholder="id,title,status"
                  value={params.fields}
                  onChange={(e) => setParams({ ...params, fields: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locale">locale</Label>
                <Input
                  id="locale"
                  placeholder="ko"
                  value={params.locale}
                  onChange={(e) => setParams({ ...params, locale: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Execute Button & cURL */}
          <Card>
            <CardHeader>
              <CardTitle>실행</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={executeRequest}
                disabled={!selectedTypeCode || loading}
                className="w-full"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    실행 중...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    실행
                  </>
                )}
              </Button>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>cURL 명령어</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyCurl}
                    disabled={!endpointUrl}
                  >
                    {copied ? (
                      <>
                        <Check className="mr-1 h-3 w-3" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1 h-3 w-3" />
                        복사
                      </>
                    )}
                  </Button>
                </div>
                <div className="p-3 bg-muted rounded-md font-mono text-xs overflow-auto max-h-32">
                  <pre className="whitespace-pre-wrap break-all">
                    {buildCurlCommand() || '명령어가 생성되지 않았습니다.'}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Response */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>응답</CardTitle>
                {response && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setResponse(null)}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {!response ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Play className="h-12 w-12 mb-4 opacity-30" />
                  <p>요청을 실행하여 응답을 확인하세요.</p>
                </div>
              ) : (
                <>
                  {/* Status & Time */}
                  <div className="flex items-center gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs">Status</Label>
                      <Badge variant={getStatusVariant(response.status)}>
                        {response.status} {response.statusText}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Response Time</Label>
                      <div className="text-sm font-medium">{response.time}ms</div>
                    </div>
                  </div>

                  {/* Headers */}
                  <div className="space-y-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowHeaders(!showHeaders)}
                      className="w-full justify-between"
                    >
                      <span>응답 헤더 ({Object.keys(response.headers).length})</span>
                      <span>{showHeaders ? '▲' : '▼'}</span>
                    </Button>
                    {showHeaders && (
                      <div className="p-3 bg-muted rounded-md font-mono text-xs space-y-1 max-h-48 overflow-auto">
                        {Object.entries(response.headers).map(([key, value]) => (
                          <div key={key}>
                            <span className="text-blue-600 dark:text-blue-400">{key}:</span>{' '}
                            <span>{value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Response Body */}
                  <div className="space-y-2">
                    <Label>응답 본문</Label>
                    <div className="p-3 bg-muted rounded-md font-mono text-xs overflow-auto max-h-[600px]">
                      <pre className="whitespace-pre-wrap break-all">
                        {(() => {
                          try {
                            return JSON.stringify(JSON.parse(response.body), null, 2);
                          } catch {
                            return response.body;
                          }
                        })()}
                      </pre>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
