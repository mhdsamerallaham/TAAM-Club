import { getStaffSupabase } from './supabase.js';

export type AuditActorType = 'admin' | 'employee' | 'kiosk' | 'system';

export async function writeAuditLog(params: {
  actorType: AuditActorType;
  actorId: string;
  action: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const db = getStaffSupabase();
    await db.from('staff_audit_logs').insert({
      actor_type: params.actorType,
      actor_id: params.actorId,
      action: params.action,
      target_id: params.targetId ?? null,
      details_json: params.details ?? {},
    });
  } catch {
    // Audit log hatası ana akışı çökertmemeli; kişisel veri basmadan kısa hata logla
    console.error('[staff-audit] Denetim kaydı yazılamadı:', params.action);
  }
}
