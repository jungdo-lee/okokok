'use client';

import { useEffect, useState } from 'react';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { SystemConfig, ConfigCategory } from '@/types/settings';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';

const CATEGORY_LABELS: Record<ConfigCategory, string> = {
  auth: '인증',
  security: '보안',
  media: '미디어',
  api: 'API',
  content: '컨텐츠',
  i18n: '다국어',
  scheduler: '스케줄러',
  notification: '알림',
  trash: '휴지통',
  import: '가져오기',
  export: '내보내기',
};

export default function SettingsPage() {
  const { hasAccess } = useMenuAccess('/settings');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allConfigs, setAllConfigs] = useState<Record<string, SystemConfig[]>>({});
  const [selectedCategory, setSelectedCategory] = useState<ConfigCategory>('auth');
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [visibleSensitive, setVisibleSensitive] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch(API.SETTINGS);
      const data = await res.json();
      if (data.success) {
        setAllConfigs(data.data);
        // Initialize form data with current values
        const initial: Record<string, unknown> = {};
        Object.values(data.data as Record<string, SystemConfig[]>)
          .flat()
          .forEach((config) => {
            initial[config.config_key] = config.config_value;
          });
        setFormData(initial);
      } else {
        toast.error(data.error || '설정 조회에 실패했습니다.');
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.error('설정 조회에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const categoryConfigs = allConfigs[selectedCategory] || [];
      const configs = categoryConfigs.map((config) => ({
        config_key: config.config_key,
        config_value: formData[config.config_key],
      }));

      const res = await fetch(`${API.SETTINGS}/${selectedCategory}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success('설정이 저장되었습니다.');
        // Update the allConfigs with new data
        setAllConfigs((prev) => ({
          ...prev,
          [selectedCategory]: data.data,
        }));
        // Update form data
        data.data.forEach((config: SystemConfig) => {
          setFormData((prev) => ({
            ...prev,
            [config.config_key]: config.config_value,
          }));
        });
      } else {
        toast.error(data.error || '설정 저장에 실패했습니다.');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('설정 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (configKey: string, category: ConfigCategory) => {
    try {
      const res = await fetch(`${API.SETTINGS}/${category}/${configKey}/reset`, {
        method: 'POST',
      });

      const data = await res.json();
      if (data.success) {
        toast.success('기본값으로 초기화되었습니다.');
        const updatedConfig = data.data as SystemConfig;
        // Update form data
        setFormData((prev) => ({
          ...prev,
          [updatedConfig.config_key]: updatedConfig.config_value,
        }));
        // Update allConfigs
        setAllConfigs((prev) => ({
          ...prev,
          [category]: prev[category].map((c) =>
            c.config_key === configKey ? updatedConfig : c
          ),
        }));
      } else {
        toast.error(data.error || '초기화에 실패했습니다.');
      }
    } catch (error) {
      console.error('Failed to reset setting:', error);
      toast.error('초기화에 실패했습니다.');
    }
  };

  const toggleSensitiveVisibility = (configKey: string) => {
    setVisibleSensitive((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(configKey)) {
        newSet.delete(configKey);
      } else {
        newSet.add(configKey);
      }
      return newSet;
    });
  };

  const renderInput = (config: SystemConfig) => {
    const value = formData[config.config_key];
    const isSensitiveVisible = visibleSensitive.has(config.config_key);

    switch (config.value_type) {
      case 'STRING':
        return (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                type={config.is_sensitive && !isSensitiveVisible ? 'password' : 'text'}
                value={(value as string) || ''}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, [config.config_key]: e.target.value }))
                }
                className="flex-1"
              />
              {config.is_sensitive && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => toggleSensitiveVisibility(config.config_key)}
                >
                  {isSensitiveVisible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              )}
            </div>
          </div>
        );

      case 'NUMBER':
        return (
          <Input
            type="number"
            value={(value as number) || 0}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                [config.config_key]: Number(e.target.value),
              }))
            }
            min={config.validation?.min as number | undefined}
            max={config.validation?.max as number | undefined}
          />
        );

      case 'BOOLEAN':
        return (
          <Switch
            checked={(value as boolean) || false}
            onCheckedChange={(checked) =>
              setFormData((prev) => ({ ...prev, [config.config_key]: checked }))
            }
          />
        );

      case 'ARRAY':
      case 'JSON':
        return (
          <textarea
            className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            value={JSON.stringify(value, null, 2)}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value);
                setFormData((prev) => ({ ...prev, [config.config_key]: parsed }));
              } catch {
                // Invalid JSON, keep typing
                setFormData((prev) => ({ ...prev, [config.config_key]: e.target.value }));
              }
            }}
          />
        );

      default:
        return (
          <Input
            value={String(value || '')}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, [config.config_key]: e.target.value }))
            }
          />
        );
    }
  };

  if (!hasAccess) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">접근 권한이 없습니다.</h2>
          <p className="mt-2 text-muted-foreground">
            이 메뉴에 대한 접근 권한이 부여되지 않았습니다. 권한 관리에서 설정해주세요.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">시스템 설정</h1>
          <p className="text-muted-foreground">시스템 전반의 설정을 관리합니다.</p>
        </div>
        <div className="grid grid-cols-4 gap-6">
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="col-span-3">
            <Skeleton className="h-96 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const categories = Object.keys(allConfigs) as ConfigCategory[];
  const currentConfigs = allConfigs[selectedCategory] || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">시스템 설정</h1>
        <p className="text-muted-foreground">시스템 전반의 설정을 관리합니다.</p>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {/* Category Navigation */}
        <div className="space-y-2">
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              className="w-full justify-start"
              onClick={() => setSelectedCategory(category)}
            >
              {CATEGORY_LABELS[category]}
            </Button>
          ))}
        </div>

        {/* Settings Form */}
        <div className="col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>{CATEGORY_LABELS[selectedCategory]} 설정</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {currentConfigs.map((config) => (
                <div key={config.config_key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">{config.label}</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReset(config.config_key, config.category)}
                    >
                      <RotateCcw className="mr-1 h-3 w-3" />
                      초기화
                    </Button>
                  </div>
                  {config.description && (
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                  )}
                  {renderInput(config)}
                </div>
              ))}

              <div className="flex justify-end pt-4">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? '저장 중...' : '저장'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
