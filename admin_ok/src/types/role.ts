export interface Role {
  id: string;
  name: string;
  code: string;
  description: string | null;
  level: number;
  is_active: boolean;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}
