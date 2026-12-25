import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export interface CreateVersionSnapshotParams {
  contentId: string;
  data: Record<string, unknown>;
  status: string;
  changedFields?: string[];
  changeSummary?: string;
  createdBy: string;
}

export async function createVersionSnapshot(params: CreateVersionSnapshotParams) {
  const supabase = createAdminSupabaseClient();

  // Get next version number
  const { data: latest } = await supabase
    .from('content_version')
    .select('version_number')
    .eq('content_id', params.contentId)
    .order('version_number', { ascending: false })
    .limit(1)
    .single();

  const nextVersion = (latest?.version_number || 0) + 1;

  const { error } = await supabase.from('content_version').insert({
    content_id: params.contentId,
    version_number: nextVersion,
    data: params.data,
    status: params.status,
    changed_fields: params.changedFields || [],
    change_summary: params.changeSummary || null,
    created_by: params.createdBy,
  });

  if (error) {
    console.error('Version snapshot creation error:', error);
    throw error;
  }

  // Cleanup old versions (keep max 50)
  const { data: versions } = await supabase
    .from('content_version')
    .select('id')
    .eq('content_id', params.contentId)
    .order('version_number', { ascending: false });

  if (versions && versions.length > 50) {
    const toDelete = versions.slice(50).map(v => v.id);
    await supabase.from('content_version').delete().in('id', toDelete);
  }

  return nextVersion;
}
