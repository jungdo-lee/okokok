'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { ApiResponse } from '@/types/auth';
import { ContentLocale, FieldSchema, TranslationStatus } from '@/types/content';
import { TRANSLATION_STATUS_LABELS, TRANSLATION_STATUS_VARIANTS } from '@/constants';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Save, Trash2, Languages } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface ContentTranslationProps {
  contentId: string;
  fieldSchema: FieldSchema[];
  currentData: Record<string, unknown>;
}

const SUPPORTED_LOCALES = [
  { code: 'en', label: '영어 (English)' },
  { code: 'ja', label: '일본어 (日本語)' },
  { code: 'zh', label: '중국어 (中文)' },
  { code: 'es', label: '스페인어 (Español)' },
  { code: 'fr', label: '프랑스어 (Français)' },
];

export function ContentTranslation({ contentId, fieldSchema, currentData }: ContentTranslationProps) {
  const [locales, setLocales] = useState<ContentLocale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLocale, setSelectedLocale] = useState<string>('');
  const [translationData, setTranslationData] = useState<Record<string, unknown>>({});
  const [translationStatus, setTranslationStatus] = useState<TranslationStatus>('DRAFT');
  const [isSaving, setIsSaving] = useState(false);
  const [deleteLocale, setDeleteLocale] = useState<ContentLocale | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Get i18n-enabled fields
  const i18nFields = fieldSchema.filter(f => f.i18n);

  const fetchLocales = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/v1/contents/${contentId}/locales`);
      const data: ApiResponse<ContentLocale[]> = await res.json();
      if (data.success && data.data) {
        setLocales(data.data);
      }
    } catch {
      toast.error('번역을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLocales();
  }, [contentId]);

  const handleLocaleSelect = async (locale: string) => {
    setSelectedLocale(locale);
    const existing = locales.find(l => l.locale === locale);

    if (existing) {
      // Load existing translation
      setTranslationData(existing.data);
      setTranslationStatus(existing.translation_status);
    } else {
      // Initialize with original data for reference
      const initialData: Record<string, unknown> = {};
      i18nFields.forEach(field => {
        initialData[field.name] = currentData[field.name] || '';
      });
      setTranslationData(initialData);
      setTranslationStatus('DRAFT');
    }
  };

  const handleFieldChange = (fieldName: string, value: unknown) => {
    setTranslationData(prev => ({ ...prev, [fieldName]: value }));
  };

  const handleSave = async () => {
    if (!selectedLocale) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/contents/${contentId}/locales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale: selectedLocale,
          data: translationData,
          translation_status: translationStatus,
        }),
      });

      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('번역이 저장되었습니다.');
        fetchLocales();
      } else {
        toast.error(data.error || '저장에 실패했습니다.');
      }
    } catch {
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteLocale) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/contents/${contentId}/locales/${deleteLocale.locale}`, {
        method: 'DELETE',
      });

      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('번역이 삭제되었습니다.');
        setDeleteLocale(null);
        if (selectedLocale === deleteLocale.locale) {
          setSelectedLocale('');
          setTranslationData({});
        }
        fetchLocales();
      } else {
        toast.error(data.error || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (i18nFields.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <div className="text-center space-y-2">
          <Languages className="h-12 w-12 mx-auto opacity-50" />
          <p>번역 가능한 필드가 없습니다.</p>
          <p className="text-sm">컨텐츠 유형 설정에서 i18n 필드를 활성화하세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Locale List */}
      <div>
        <h3 className="text-sm font-medium mb-3">번역 현황</h3>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : (
          <Tabs value={selectedLocale} onValueChange={handleLocaleSelect} className="w-full">
            <TabsList className="grid w-full grid-cols-5 h-auto">
              {SUPPORTED_LOCALES.map(locale => {
                const existing = locales.find(l => l.locale === locale.code);
                return (
                  <TabsTrigger
                    key={locale.code}
                    value={locale.code}
                    className="flex flex-col items-start p-3 h-auto data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    <span className="text-xs font-medium">{locale.label}</span>
                    {existing ? (
                      <Badge
                        variant={TRANSLATION_STATUS_VARIANTS[existing.translation_status] || 'secondary'}
                        className="mt-1 text-[10px] px-1.5 py-0"
                      >
                        {TRANSLATION_STATUS_LABELS[existing.translation_status]}
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-muted-foreground mt-1">미번역</span>
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {SUPPORTED_LOCALES.map(locale => (
              <TabsContent key={locale.code} value={locale.code} className="mt-6 space-y-4">
                {/* Translation Info */}
                {locales.find(l => l.locale === locale.code) && (
                  <div className="rounded-lg border p-4 bg-muted/50 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">상태</span>
                      <Badge variant={TRANSLATION_STATUS_VARIANTS[translationStatus] || 'secondary'}>
                        {TRANSLATION_STATUS_LABELS[translationStatus]}
                      </Badge>
                    </div>
                    {(() => {
                      const existingLocale = locales.find(l => l.locale === locale.code);
                      if (existingLocale) {
                        return (
                          <>
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">번역자</span>
                              <span>{(existingLocale as unknown as { translator?: { name: string } }).translator?.name || '-'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">수정일</span>
                              <span>{format(new Date(existingLocale.updated_at), 'yyyy-MM-dd HH:mm')}</span>
                            </div>
                          </>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}

                {/* Translation Status Selector */}
                <div className="space-y-2">
                  <Label>번역 상태</Label>
                  <Select value={translationStatus} onValueChange={(v) => setTranslationStatus(v as TranslationStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DRAFT">초안</SelectItem>
                      <SelectItem value="COMPLETE">완료</SelectItem>
                      <SelectItem value="NEEDS_UPDATE">업데이트 필요</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Translation Fields */}
                <div className="space-y-4">
                  {i18nFields.map(field => (
                    <div key={field.name} className="space-y-2">
                      <Label>
                        {field.label}
                        {field.required && <span className="text-destructive ml-1">*</span>}
                      </Label>

                      {/* Original value for reference */}
                      <div className="rounded-md border border-muted bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                        <span className="text-xs font-medium">원본 (한국어):</span>
                        <div className="mt-1">
                          {currentData[field.name] ? String(currentData[field.name]) : '-'}
                        </div>
                      </div>

                      {/* Translation input */}
                      {field.type === 'textarea' || field.type === 'richtext' ? (
                        <Textarea
                          value={String(translationData[field.name] || '')}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleFieldChange(field.name, e.target.value)}
                          placeholder={field.placeholder}
                          rows={4}
                        />
                      ) : (
                        <Input
                          type={field.type === 'number' ? 'number' : 'text'}
                          value={String(translationData[field.name] || '')}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFieldChange(field.name, e.target.value)}
                          placeholder={field.placeholder}
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-4">
                  <div>
                    {locales.find(l => l.locale === locale.code) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteLocale(locales.find(l => l.locale === locale.code)!)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        삭제
                      </Button>
                    )}
                  </div>
                  <Button onClick={handleSave} disabled={isSaving}>
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? '저장 중...' : '저장'}
                  </Button>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteLocale}
        onOpenChange={(open) => !open && setDeleteLocale(null)}
        title="번역 삭제"
        description={`${deleteLocale?.locale} 번역을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`}
        confirmLabel="삭제"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
