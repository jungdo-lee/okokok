'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useMenuStore } from '@/stores/menuStore';
import { useAuthStore } from '@/stores/authStore';
import { MenuTreeItem } from '@/types/menu';
import { MENU_ITEMS } from '@/constants';
import {
  LayoutDashboard,
  Users,
  History,
  ChevronLeft,
  ChevronDown,
  Menu,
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
  Trash2,
  Import,
  Key,
  BookOpen,
  PlayCircle,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  History,
  Menu,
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
  Trash2,
  Import,
  Key,
  BookOpen,
  PlayCircle,
};

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

/** Collect all paths from a menu tree */
function collectPaths(items: MenuTreeItem[]): string[] {
  const paths: string[] = [];
  for (const item of items) {
    if (item.path) paths.push(item.path);
    if (item.children?.length) paths.push(...collectPaths(item.children));
  }
  return paths;
}

/** Find the longest menu path that matches the current pathname */
function findActivePath(pathname: string, allPaths: string[]): string | null {
  // Exact match first
  if (allPaths.includes(pathname)) return pathname;
  // Then find longest prefix match (for dynamic routes like /contents/news → /contents)
  let best: string | null = null;
  for (const p of allPaths) {
    if (p !== '/' && pathname.startsWith(p + '/')) {
      if (!best || p.length > best.length) best = p;
    }
  }
  return best;
}

function MenuItemLink({
  item,
  isOpen,
  activePath,
  depth = 0,
}: {
  item: MenuTreeItem;
  isOpen: boolean;
  activePath: string | null;
  depth?: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = item.children && item.children.length > 0;
  const Icon = item.icon ? iconMap[item.icon] : null;

  const isActive = item.path ? item.path === activePath : false;

  // For items with children but no direct path, act as a toggle
  if (hasChildren && !item.path) {
    return (
      <div>
        <button
          onClick={() => setExpanded(!expanded)}
          className={cn(
            'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          )}
          style={{ paddingLeft: isOpen ? `${12 + depth * 16}px` : undefined }}
          title={!isOpen ? item.name : undefined}
        >
          {Icon && <Icon className="h-5 w-5 shrink-0" />}
          {isOpen && (
            <>
              <span className="flex-1 text-left">{item.name}</span>
              <ChevronDown
                className={cn('h-4 w-4 shrink-0 transition-transform', !expanded && '-rotate-90')}
              />
            </>
          )}
        </button>
        {isOpen && expanded && (
          <div>
            {item.children.map((child) => (
              <MenuItemLink
                key={child.id}
                item={child}
                isOpen={isOpen}
                activePath={activePath}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <Link
        href={item.path || '#'}
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
          isActive
            ? 'bg-primary/10 text-primary'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        )}
        style={{ paddingLeft: isOpen ? `${12 + depth * 16}px` : undefined }}
        title={!isOpen ? item.name : undefined}
      >
        {Icon && <Icon className="h-5 w-5 shrink-0" />}
        {isOpen && <span className="flex-1">{item.name}</span>}
        {isOpen && hasChildren && (
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 transition-transform cursor-pointer', !expanded && '-rotate-90')}
            onClick={(e) => {
              e.preventDefault();
              setExpanded(!expanded);
            }}
          />
        )}
      </Link>
      {isOpen && hasChildren && expanded && (
        <div>
          {item.children.map((child) => (
            <MenuItemLink
              key={child.id}
              item={child}
              isOpen={isOpen}
              activePath={activePath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { menus, isLoaded, isLoading, fetchMyMenus } = useMenuStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated && !isLoaded && !isLoading) {
      fetchMyMenus();
    }
  }, [isAuthenticated, isLoaded, isLoading, fetchMyMenus]);

  // Fallback to hardcoded menu items while loading or if DB menus are empty
  const useFallback = !isLoaded && !isLoading;

  // Compute the best matching active path from all menu paths
  const allPaths = menus.length > 0
    ? collectPaths(menus)
    : MENU_ITEMS.map(i => i.href);
  const activePath = findActivePath(pathname ?? '', allPaths);

  return (
    <aside
      className={cn(
        'fixed left-0 top-14 z-20 h-[calc(100vh-3.5rem)] border-r bg-white transition-all duration-300',
        isOpen ? 'w-60' : 'w-16'
      )}
    >
      <ScrollArea className="h-[calc(100%-7rem)]">
        <nav className="flex flex-col gap-1 p-2">
          {isLoading && (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <Skeleton className="h-5 w-5 shrink-0 rounded" />
                  {isOpen && <Skeleton className="h-4 flex-1 rounded" />}
                </div>
              ))}
            </>
          )}
          {!isLoading && menus.length > 0 && menus.map((item) => (
            <MenuItemLink
              key={item.id}
              item={item}
              isOpen={isOpen}
              activePath={activePath}
            />
          ))}
          {!isLoading && useFallback && MENU_ITEMS.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = item.href === activePath;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )}
                title={!isOpen ? item.label : undefined}
              >
                {Icon && <Icon className="h-5 w-5 shrink-0" />}
                {isOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="absolute bottom-0 w-full border-t bg-white">
        <div className="p-2 border-b">
          <Link
            href="/app-preview"
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              pathname === '/app-preview'
                ? 'bg-primary/10 text-primary'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
            title={!isOpen ? '앱 미리보기' : undefined}
          >
            <Smartphone className="h-5 w-5 shrink-0" />
            {isOpen && <span>앱 미리보기</span>}
          </Link>
        </div>
        <div className="p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="w-full justify-center"
          >
            <ChevronLeft
              className={cn('h-4 w-4 transition-transform', !isOpen && 'rotate-180')}
            />
          </Button>
        </div>
      </div>
    </aside>
  );
}
