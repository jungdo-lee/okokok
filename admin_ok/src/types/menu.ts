export interface Menu {
  id: string;
  name: string;
  path: string | null;
  icon: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface MenuTreeItem extends Menu {
  children: MenuTreeItem[];
}

export interface MenuCreateInput {
  name: string;
  path?: string;
  icon?: string;
  parent_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface MenuUpdateInput {
  name?: string;
  path?: string;
  icon?: string;
  parent_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface RoleMenu {
  id: string;
  role_id: string;
  menu_id: string;
  created_at: string;
}

export interface RoleMenuAssignment {
  role_id: string;
  menu_ids: string[];
}

export interface MenuReorderItem {
  id: string;
  parent_id: string | null;
  sort_order: number;
}
