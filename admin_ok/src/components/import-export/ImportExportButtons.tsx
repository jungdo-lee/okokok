'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Download, Upload, FileDown, Loader2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';

interface ValidationDetail {
  row: number;
  field: string;
  level: string;
  message: string;
  value?: string | null;
}

interface ValidationResult {
  total_rows: number;
  valid: number;
  errors: number;
  warnings: number;
  details: ValidationDetail[];
  preview: Record<string, unknown>[];
  validation_token: string;
}

interface ImportResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: { row: number; reason: string }[];
  duration_ms: number;
}

interface ImportExportButtonsProps {
  typeCode: string;
  selectedIds?: string[];
  onImportComplete?: () => void;
}

export function ImportExportButtons({ typeCode, selectedIds = [], onImportComplete }: ImportExportButtonsProps) {
  const { canImportExport: canIE } = usePermission();
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importMode, setImportMode] = useState('insert');
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [exportScope, setExportScope] = useState('all');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!canIE) return null;

  const downloadTemplate = async () => {
    const res = await fetch(`/api/v1/import-export/${typeCode}/template`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${typeCode}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleValidate = async () => {
    if (!importFile) return;
    setImporting(true);
    setValidationResult(null);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      formData.append('mode', importMode);
      const res = await fetch(`/api/v1/import-export/${typeCode}/import/validate`, { method: 'POST', body: formData });
      const json = await res.json();
      if (json.success) setValidationResult(json.data);
      else alert(json.error);
    } catch {} finally { setImporting(false); }
  };

  const handleExecute = async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      formData.append('mode', importMode);
      formData.append('skip_errors', 'true');
      const res = await fetch(`/api/v1/import-export/${typeCode}/import/execute`, { method: 'POST', body: formData });
      const json = await res.json();
      if (json.success) {
        setImportResult(json.data);
        onImportComplete?.();
      } else alert(json.error);
    } catch {} finally { setImporting(false); }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch(`/api/v1/import-export/${typeCode}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: exportScope, selected_ids: selectedIds }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${typeCode}_export.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setShowExport(false);
    } catch {} finally { setExporting(false); }
  };

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={downloadTemplate}>
          <FileDown className="h-4 w-4 mr-1" />
          템플릿
        </Button>
        <Button variant="outline" size="sm" onClick={() => { setShowImport(true); setValidationResult(null); setImportResult(null); setImportFile(null); }}>
          <Upload className="h-4 w-4 mr-1" />
          가져오기
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowExport(true)}>
          <Download className="h-4 w-4 mr-1" />
          내보내기
        </Button>
      </div>

      {/* Import Dialog */}
      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>컨텐츠 가져오기</DialogTitle>
            <DialogDescription>CSV 파일을 업로드하여 컨텐츠를 일괄 등록합니다.</DialogDescription>
          </DialogHeader>

          {!importResult ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">파일 선택</label>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => { setImportFile(e.target.files?.[0] || null); setValidationResult(null); }}
                  className="mt-1 block w-full text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium">모드</label>
                <Select value={importMode} onValueChange={setImportMode}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="insert">새로 등록</SelectItem>
                    <SelectItem value="upsert">등록 + 업데이트 (_id 기준)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {validationResult && (
                <div className="rounded-lg border p-3 space-y-2 bg-gray-50">
                  <div className="flex gap-3 text-sm">
                    <span>총 {validationResult.total_rows}행</span>
                    <Badge variant="default"><CheckCircle className="h-3 w-3 mr-1" />성공 {validationResult.valid}</Badge>
                    {validationResult.errors > 0 && <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />오류 {validationResult.errors}</Badge>}
                    {validationResult.warnings > 0 && <Badge variant="secondary"><AlertTriangle className="h-3 w-3 mr-1" />경고 {validationResult.warnings}</Badge>}
                  </div>
                  {validationResult.details?.length > 0 && (
                    <div className="max-h-40 overflow-y-auto text-xs space-y-1">
                      {validationResult.details.map((d, i) => (
                        <div key={i} className={d.level === 'ERROR' ? 'text-destructive' : 'text-yellow-600'}>
                          행 {d.row}: [{d.field}] {d.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <DialogFooter>
                {!validationResult ? (
                  <Button onClick={handleValidate} disabled={!importFile || importing}>
                    {importing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                    검증하기
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => { setValidationResult(null); setImportFile(null); if (fileRef.current) fileRef.current.value = ''; }}>
                      다시 선택
                    </Button>
                    {validationResult.valid > 0 && (
                      <Button onClick={handleExecute} disabled={importing}>
                        {importing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                        {validationResult.valid}건 등록 진행
                      </Button>
                    )}
                  </div>
                )}
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center py-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <p className="font-medium">가져오기 완료</p>
              </div>
              <div className="flex justify-center gap-4 text-sm">
                {importResult.inserted > 0 && <Badge>신규 {importResult.inserted}건</Badge>}
                {importResult.updated > 0 && <Badge variant="secondary">수정 {importResult.updated}건</Badge>}
                {importResult.skipped > 0 && <Badge variant="destructive">건너뜀 {importResult.skipped}건</Badge>}
              </div>
              <p className="text-xs text-center text-muted-foreground">소요 시간: {(importResult.duration_ms / 1000).toFixed(1)}초</p>
              <DialogFooter>
                <Button onClick={() => setShowImport(false)}>닫기</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <Dialog open={showExport} onOpenChange={setShowExport}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>컨텐츠 내보내기</DialogTitle>
            <DialogDescription>CSV 파일로 다운로드합니다.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">범위</label>
              <Select value={exportScope} onValueChange={setExportScope}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {selectedIds.length > 0 && <SelectItem value="selected">선택한 항목 ({selectedIds.length}건)</SelectItem>}
                  <SelectItem value="all">전체</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExport(false)}>취소</Button>
            <Button onClick={handleExport} disabled={exporting}>
              {exporting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
              다운로드
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
