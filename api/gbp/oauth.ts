import {
  type ApiReq,
  type ApiRes,
  getQueryParam,
  sendJson,
} from '../staff/_lib/http.js';
import { verifyAdminRequest } from '../staff/_lib/adminAuth.js';
import { getStaffSupabase } from '../staff/_lib/supabase.js';
import { generateSecureToken, sha256Hex } from '../staff/_lib/crypto.js';
import { encryptSecret } from './_lib/crypto.js';
import { MockGoogleReviewsClient, RealGoogleReviewsClient } from './_lib/googleClient.js';
import { writeGbpAudit } from './_lib/botRunner.js';

const GBP_SCOPE = 'https://www.googleapis.com/auth/business.manage email';

function getRedirectUri(req: ApiReq): string {
  const configured = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim();
  if (configured) return configured;
  const host = req.headers.host || 'www.taamclub.com';
  const proto = host.includes('localhost') ? 'http' : 'https';
  return `${proto}://${host}/api/gbp/oauth?action=callback`;
}

function redirectAdmin(res: ApiRes, query: string): void {
  res.statusCode = 302;
  res.setHeader('Location', `/admin?tab=google-reviews&${query}`);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const action = getQueryParam(req, 'action');
  const db = getStaffSupabase();

  try {
    // ── GET ?action=start (Admin JWT ile Google OAuth URL üret) ──────────────
    if (method === 'GET' && action === 'start') {
      const admin = await verifyAdminRequest(req);
      if (!admin) {
        sendJson(res, 401, { error: 'Yetkili Supabase admin oturumu gereklidir.' });
        return;
      }

      const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
      if (!clientId) {
        sendJson(res, 400, {
          error: 'GOOGLE_OAUTH_CLIENT_ID ortam değişkeni henüz tanımlanmamış.',
        });
        return;
      }

      const rawState = generateSecureToken(24);
      const stateHash = sha256Hex(rawState);
      const stateExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      await db
        .from('gbp_oauth')
        .update({
          oauth_state_hash: stateHash,
          oauth_state_expires_at: stateExpires,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      const redirectUri = getRedirectUri(req);
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', GBP_SCOPE);
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');
      authUrl.searchParams.set('include_granted_scopes', 'true');
      authUrl.searchParams.set('state', rawState);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'oauth_started',
      });

      sendJson(res, 200, { authUrl: authUrl.toString(), redirectUri });
      return;
    }

    // ── GET ?action=callback (Google OAuth geri dönüşü) ──────────────────────
    if (method === 'GET' && action === 'callback') {
      const code = getQueryParam(req, 'code');
      const state = getQueryParam(req, 'state');
      const oauthError = getQueryParam(req, 'error');

      if (oauthError) {
        redirectAdmin(res, `gbp_error=${encodeURIComponent(`Google yetkilendirme iptal edildi: ${oauthError}`)}`);
        return;
      }

      if (!code || !state) {
        redirectAdmin(res, `gbp_error=${encodeURIComponent('Eksik OAuth parametreleri.')}`);
        return;
      }

      const { data: oauthRow } = await db
        .from('gbp_oauth')
        .select('oauth_state_hash, oauth_state_expires_at, refresh_token_enc')
        .eq('id', 1)
        .single();

      const expectedHash = sha256Hex(state);
      const expiresMs = oauthRow?.oauth_state_expires_at
        ? new Date(oauthRow.oauth_state_expires_at).getTime()
        : 0;

      if (!oauthRow || oauthRow.oauth_state_hash !== expectedHash || expiresMs < Date.now()) {
        redirectAdmin(res, `gbp_error=${encodeURIComponent('OAuth güvenlik durumu geçersiz veya süresi dolmuş. Lütfen tekrar deneyin.')}`);
        return;
      }

      const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
      const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
      if (!clientId || !clientSecret) {
        redirectAdmin(res, `gbp_error=${encodeURIComponent('Sunucu OAuth anahtarları eksik.')}`);
        return;
      }

      const redirectUri = getRedirectUri(req);
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
        error?: string;
      };

      if (!tokenRes.ok || !tokenData.access_token) {
        redirectAdmin(res, `gbp_error=${encodeURIComponent('Google token değişimi başarısız oldu.')}`);
        return;
      }

      // Bağlı Google e-posta bilgisini al (opsiyonel)
      let connectedEmail: string | null = null;
      try {
        const uiRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (uiRes.ok) {
          const ui = (await uiRes.json()) as { email?: string };
          connectedEmail = ui.email ?? null;
        }
      } catch {
        // ignore optional email fetch
      }

      const accessEnc = encryptSecret(tokenData.access_token);
      const refreshEnc = tokenData.refresh_token
        ? encryptSecret(tokenData.refresh_token)
        : oauthRow.refresh_token_enc;

      if (!refreshEnc) {
        redirectAdmin(
          res,
          `gbp_error=${encodeURIComponent('Google refresh token döndürmedi. Lütfen Google hesabınızdan uygulama erişimini kaldırıp tekrar bağlayın.')}`,
        );
        return;
      }

      const expiresAt = new Date(Date.now() + (tokenData.expires_in ?? 3500) * 1000).toISOString();

      await db
        .from('gbp_oauth')
        .update({
          status: 'connected',
          connected_email: connectedEmail,
          access_token_enc: accessEnc,
          refresh_token_enc: refreshEnc,
          token_expires_at: expiresAt,
          scope: tokenData.scope ?? GBP_SCOPE,
          oauth_state_hash: null,
          oauth_state_expires_at: null,
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: connectedEmail || 'oauth_callback',
        action: 'oauth_connected',
        details: { connected_email: connectedEmail },
      });

      redirectAdmin(res, 'gbp_connected=1');
      return;
    }

    // ── GET ?action=locations (Account & Location ID listeleme) ──────────────
    if (method === 'GET' && action === 'locations') {
      const admin = await verifyAdminRequest(req);
      if (!admin) {
        sendJson(res, 401, { error: 'Yetkili Supabase admin oturumu gereklidir.' });
        return;
      }

      const useMock = getQueryParam(req, 'mock') === '1';
      const client = useMock ? new MockGoogleReviewsClient() : new RealGoogleReviewsClient();
      const accounts = await client.listAccounts();
      const result: {
        accountId: string;
        accountName: string;
        locations: { locationId: string; title: string; address?: string }[];
      }[] = [];

      for (const acc of accounts) {
        const locations = await client.listLocations(acc.accountId).catch(() => []);
        result.push({
          accountId: acc.accountId,
          accountName: acc.accountName,
          locations,
        });
      }

      sendJson(res, 200, { accounts: result, isMock: client.isMock });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz GBP OAuth işlemi.' });
  } catch (err) {
    console.error('[gbp-oauth] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    if (action === 'callback') {
      redirectAdmin(res, `gbp_error=${encodeURIComponent('OAuth işlemi sırasında sunucu hatası oluştu.')}`);
      return;
    }
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Sunucu hatası oluştu.',
    });
  }
}
