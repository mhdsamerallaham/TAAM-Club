import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../staff/_lib/adminAuth.js';
import { getSupabaseAdmin } from '../staff/_lib/supabase.js';
import { applySecurityHeaders, readJsonBody, sendJson } from '../staff/_lib/http.js';

const ALLOWED_STATUSES = new Set(['new', 'contacted', 'in_review', 'approved', 'rejected']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applySecurityHeaders(res);

  const admin = await requireAdmin(req);
  if (!admin) {
    return sendJson(res, 401, { ok: false, error: 'Yetkisiz erişim. Lütfen yönetici hesabıyla giriş yapın.' });
  }

  const sb = getSupabaseAdmin();

  if (req.method === 'GET') {
    const { data, error } = await sb
      .from('franchise_applications')
      .select('id, first_name, last_name, phone, email, city, district, status, admin_notes, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      return sendJson(res, 500, {
        ok: false,
        error: 'Franchise başvuruları yüklenemedi. 011_franchise_applications.sql migration dosyasının çalıştırıldığından emin olun.',
      });
    }

    return sendJson(res, 200, { ok: true, items: data ?? [] });
  }

  if (req.method === 'PATCH') {
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody<Record<string, unknown>>(req);
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Geçersiz istek.' });
    }

    const id = String(body.id ?? '').trim();
    if (!id) {
      return sendJson(res, 400, { ok: false, error: 'Başvuru ID gerekli.' });
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.status === 'string') {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return sendJson(res, 400, { ok: false, error: 'Geçersiz durum değeri.' });
      }
      patch.status = body.status;
    }

    if (typeof body.admin_notes === 'string') {
      patch.admin_notes = body.admin_notes.trim().slice(0, 2000);
    }

    const { data, error } = await sb
      .from('franchise_applications')
      .update(patch)
      .eq('id', id)
      .select('id, first_name, last_name, phone, email, city, district, status, admin_notes, created_at, updated_at')
      .single();

    if (error) {
      return sendJson(res, 500, { ok: false, error: 'Başvuru güncellenemedi.' });
    }

    return sendJson(res, 200, { ok: true, item: data });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '').trim();
    if (!id) {
      return sendJson(res, 400, { ok: false, error: 'Silinecek başvuru ID gerekli.' });
    }

    const { error } = await sb.from('franchise_applications').delete().eq('id', id);
    if (error) {
      return sendJson(res, 500, { ok: false, error: 'Başvuru silinemedi.' });
    }

    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}
