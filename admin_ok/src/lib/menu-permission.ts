import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { RoleName } from '@/types';
import { AuthUser } from '@/types/auth';

/**
 * Server-side DB-based menu permission check.
 * Checks if a user's role has access to the given menu path via the role_menu table.
 * SUPERADMIN always has access.
 */
export async function hasMenuPermission(
  user: AuthUser,
  menuPath: string
): Promise<boolean> {
  if (user.role === RoleName.SUPERADMIN) return true;

  const supabase = createAdminSupabaseClient();

  // Find menu by path
  const { data: menu } = await supabase
    .from('menu')
    .select('id')
    .eq('path', menuPath)
    .eq('is_active', true)
    .maybeSingle();

  if (!menu) return false;

  // Check if role has access to this menu
  const { data: roleMenu } = await supabase
    .from('role_menu')
    .select('id')
    .eq('role_id', user.role_id)
    .eq('menu_id', menu.id)
    .maybeSingle();

  return !!roleMenu;
}
