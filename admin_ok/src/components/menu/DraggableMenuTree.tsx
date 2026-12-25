'use client';

import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { Menu, MenuTreeItem, MenuReorderItem } from '@/types/menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  GripVertical,
  Pencil,
  Trash2,
  LayoutDashboard,
  Users,
  History,
  Menu as MenuIcon,
  Shield,
  Settings,
  FileText,
  Home,
  Folder,
  BarChart3,
  Bell,
  Mail,
  Search,
  Star,
  Tag,
  Zap,
  Globe,
  Lock,
  UserCog,
  Image,
  HardDrive,
  AlertTriangle,
  Calendar,
  Languages,
  ClipboardCheck,
  UserPlus,
  Timer,
  Import,
  Key,
  BookOpen,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  History,
  Menu: MenuIcon,
  Shield,
  Settings,
  FileText,
  Home,
  Folder,
  BarChart3,
  Bell,
  Mail,
  Search,
  Star,
  Tag,
  Zap,
  Globe,
  Lock,
  UserCog,
  Image,
  HardDrive,
  AlertTriangle,
  Calendar,
  Languages,
  ClipboardCheck,
  UserPlus,
  Timer,
  Import,
  Trash2,
  Key,
  BookOpen,
  PlayCircle,
};

interface FlatMenuItem {
  menu: Menu;
  depth: number;
}

function flattenTree(items: MenuTreeItem[], depth: number = 0): FlatMenuItem[] {
  const result: FlatMenuItem[] = [];
  for (const item of items) {
    result.push({ menu: item, depth });
    if (item.children && item.children.length > 0) {
      result.push(...flattenTree(item.children, depth + 1));
    }
  }
  return result;
}

interface SortableMenuItemProps {
  item: FlatMenuItem;
  onEdit: (menu: Menu) => void;
  onDelete: (menu: Menu) => void;
}

function SortableMenuItem({ item, onEdit, onDelete }: SortableMenuItemProps) {
  const { menu, depth } = item;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: menu.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const Icon = menu.icon ? iconMap[menu.icon] : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5 transition-colors',
        isDragging && 'opacity-50 shadow-lg',
        !menu.is_active && 'opacity-60'
      )}
    >
      <div style={{ width: depth * 24 }} className="shrink-0" />

      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none p-1 text-gray-400 hover:text-gray-600"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-500" />}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium truncate">{menu.name}</span>
          {!menu.is_active && (
            <Badge variant="secondary" className="text-xs">비활성</Badge>
          )}
        </div>
        {menu.path && (
          <p className="text-xs text-muted-foreground truncate">{menu.path}</p>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(menu)}
          className="h-8 w-8 p-0"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(menu)}
          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function DragOverlayItem({ item }: { item: FlatMenuItem }) {
  const { menu } = item;
  const Icon = menu.icon ? iconMap[menu.icon] : null;

  return (
    <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5 shadow-lg">
      <GripVertical className="h-4 w-4 text-gray-400" />
      {Icon && <Icon className="h-4 w-4 text-gray-500" />}
      <span className="text-sm font-medium">{menu.name}</span>
    </div>
  );
}

interface DraggableMenuTreeProps {
  tree: MenuTreeItem[];
  onReorder: (items: MenuReorderItem[]) => void;
  onEdit: (menu: Menu) => void;
  onDelete: (menu: Menu) => void;
}

export function DraggableMenuTree({ tree, onReorder, onEdit, onDelete }: DraggableMenuTreeProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const flatItems = flattenTree(tree);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = flatItems.findIndex((item) => item.menu.id === active.id);
    const newIndex = flatItems.findIndex((item) => item.menu.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Create a new ordered list
    const newFlatItems = [...flatItems];
    const [moved] = newFlatItems.splice(oldIndex, 1);

    // When moving an item, use the depth of the target position
    const targetDepth = flatItems[newIndex].depth;
    moved.depth = targetDepth;

    newFlatItems.splice(newIndex, 0, moved);

    // Determine parent_id based on depth
    // Items at depth 0 have null parent
    // Items at depth > 0 look back for the first item at depth - 1
    const reorderItems: MenuReorderItem[] = newFlatItems.map((item, index) => {
      let parentId: string | null = null;

      if (item.depth > 0) {
        // Look backwards for parent
        for (let i = index - 1; i >= 0; i--) {
          if (newFlatItems[i].depth === item.depth - 1) {
            parentId = newFlatItems[i].menu.id;
            break;
          }
        }
      }

      return {
        id: item.menu.id,
        parent_id: parentId,
        sort_order: index,
      };
    });

    onReorder(reorderItems);
  };

  const activeItem = activeId ? flatItems.find((item) => item.menu.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={flatItems.map((item) => item.menu.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-1.5">
          {flatItems.map((item) => (
            <SortableMenuItem
              key={item.menu.id}
              item={item}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeItem ? <DragOverlayItem item={activeItem} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
