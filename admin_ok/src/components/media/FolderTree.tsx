'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { API } from '@/constants';
import { MediaFolder } from '@/types/media';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  FolderRoot,
} from 'lucide-react';
import { toast } from 'sonner';

interface FolderTreeProps {
  folders: MediaFolder[];
  selectedFolderId: string | null;
  onSelectFolder: (id: string | null) => void;
  onRefresh: () => void;
}

interface TreeNode extends MediaFolder {
  children: TreeNode[];
}

function buildTree(folders: MediaFolder[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  for (const f of folders) {
    map.set(f.id, { ...f, children: [] });
  }

  for (const f of folders) {
    const node = map.get(f.id)!;
    if (f.parent_id && map.has(f.parent_id)) {
      map.get(f.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.sort_order - b.sort_order);
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);

  return roots;
}

function FolderNode({
  node,
  level,
  selectedFolderId,
  onSelectFolder,
  onRefresh,
  expandedIds,
  toggleExpand,
}: {
  node: TreeNode;
  level: number;
  selectedFolderId: string | null;
  onSelectFolder: (id: string | null) => void;
  onRefresh: () => void;
  expandedIds: Set<string>;
  toggleExpand: (id: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);
  const [isDeleting, setIsDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedFolderId === node.id;
  const hasChildren = node.children.length > 0;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleRename = async () => {
    const trimmed = editName.trim();
    if (!trimmed || trimmed === node.name) {
      setIsEditing(false);
      setEditName(node.name);
      return;
    }

    try {
      const res = await fetch(`${API.MEDIA.FOLDERS}/${node.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('폴더 이름이 변경되었습니다.');
        onRefresh();
      } else {
        toast.error(data.error || '폴더 이름 변경에 실패했습니다.');
      }
    } catch {
      toast.error('폴더 이름 변경 중 오류가 발생했습니다.');
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!confirm(`"${node.name}" 폴더를 삭제하시겠습니까? 하위 폴더도 함께 삭제됩니다.`)) {
      setIsDeleting(false);
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`${API.MEDIA.FOLDERS}/${node.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast.success('폴더가 삭제되었습니다.');
        if (selectedFolderId === node.id) {
          onSelectFolder(null);
        }
        onRefresh();
      } else {
        toast.error(data.error || '폴더 삭제에 실패했습니다.');
      }
    } catch {
      toast.error('폴더 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-accent/50 transition-colors ${
          isSelected ? 'bg-accent text-accent-foreground font-medium' : ''
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => onSelectFolder(node.id)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setIsEditing(true);
          setEditName(node.name);
        }}
      >
        {hasChildren ? (
          <button
            className="p-0.5 hover:bg-accent rounded shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              toggleExpand(node.id);
            }}
          >
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="w-[22px] shrink-0" />
        )}

        {isExpanded ? (
          <FolderOpen className="h-4 w-4 text-amber-500 shrink-0" />
        ) : (
          <Folder className="h-4 w-4 text-amber-500 shrink-0" />
        )}

        {isEditing ? (
          <Input
            ref={inputRef}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename();
              if (e.key === 'Escape') {
                setIsEditing(false);
                setEditName(node.name);
              }
            }}
            className="h-6 text-sm px-1 py-0"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="truncate flex-1">{node.name}</span>
        )}

        {!isEditing && (
          <div className="hidden group-hover:flex items-center gap-0.5 ml-auto shrink-0">
            <button
              className="p-0.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
                setEditName(node.name);
              }}
              title="이름 변경"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              className="p-0.5 hover:bg-destructive/10 rounded text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              disabled={isDeleting}
              title="삭제"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {isExpanded &&
        node.children.map((child) => (
          <FolderNode
            key={child.id}
            node={child}
            level={level + 1}
            selectedFolderId={selectedFolderId}
            onSelectFolder={onSelectFolder}
            onRefresh={onRefresh}
            expandedIds={expandedIds}
            toggleExpand={toggleExpand}
          />
        ))}
    </div>
  );
}

export default function FolderTree({
  folders,
  selectedFolderId,
  onSelectFolder,
  onRefresh,
}: FolderTreeProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const createInputRef = useRef<HTMLInputElement>(null);

  const tree = buildTree(folders);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (isCreating && createInputRef.current) {
      createInputRef.current.focus();
    }
  }, [isCreating]);

  const handleCreate = async () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setIsCreating(false);
      setNewFolderName('');
      return;
    }

    try {
      const res = await fetch(API.MEDIA.FOLDERS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          parent_id: selectedFolderId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('폴더가 생성되었습니다.');
        onRefresh();
        if (selectedFolderId) {
          setExpandedIds((prev) => new Set(prev).add(selectedFolderId));
        }
      } else {
        toast.error(data.error || '폴더 생성에 실패했습니다.');
      }
    } catch {
      toast.error('폴더 생성 중 오류가 발생했습니다.');
    }
    setIsCreating(false);
    setNewFolderName('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <span className="text-sm font-medium">폴더</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setIsCreating(true)}
          title="새 폴더"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="py-1">
          {/* Root: all files */}
          <div
            className={`flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-accent/50 transition-colors mx-1 ${
              selectedFolderId === null ? 'bg-accent text-accent-foreground font-medium' : ''
            }`}
            onClick={() => onSelectFolder(null)}
          >
            <span className="w-[22px] shrink-0" />
            <FolderRoot className="h-4 w-4 text-blue-500 shrink-0" />
            <span className="truncate flex-1">전체</span>
          </div>

          {/* Folder tree */}
          <div className="mx-1">
            {tree.map((node) => (
              <FolderNode
                key={node.id}
                node={node}
                level={0}
                selectedFolderId={selectedFolderId}
                onSelectFolder={onSelectFolder}
                onRefresh={onRefresh}
                expandedIds={expandedIds}
                toggleExpand={toggleExpand}
              />
            ))}
          </div>

          {/* Inline create */}
          {isCreating && (
            <div className="flex items-center gap-1 px-3 py-1">
              <Folder className="h-4 w-4 text-amber-500 shrink-0" />
              <Input
                ref={createInputRef}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="폴더 이름"
                className="h-6 text-sm px-1 py-0"
                onBlur={handleCreate}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate();
                  if (e.key === 'Escape') {
                    setIsCreating(false);
                    setNewFolderName('');
                  }
                }}
              />
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
