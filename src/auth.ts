import { CLOUD } from './config';
import type { Role, Session } from './types';

const SESSION_KEY = 'clinic.session.v1';

type AuthUser = { id?: string; email?: string; user_metadata?: { name?: string; role?: string } };
type AuthResponse = {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    user?: AuthUser;
    error?: string;
    error_description?: string;
    msg?: string;
};

/**
 * Least privilege: an account whose role is missing or unknown is treated as
 * secretary, never as the doctor.
 */
function roleOf(user: AuthUser | undefined): Role {
    const raw = user && user.user_metadata ? String(user.user_metadata.role || '') : '';
    return raw === 'doctor' ? 'doctor' : 'secretary';
}

/**
 * The role that actually counts lives in the database (public.profiles), so a
 * tampered client cannot promote itself.
 */
async function profileOf(token: string, id: string): Promise<{ role: Role; name: string }> {
    try {
        const res = await fetch(CLOUD.url + '/rest/v1/profiles?select=role,name&id=eq.' + encodeURIComponent(id), {
            headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + token },
        });
        if (!res.ok) return { role: 'secretary', name: '' };
        const rows = (await res.json()) as { role?: string; name?: string }[];
        const row = Array.isArray(rows) ? rows[0] : null;
        return {
            role: row && row.role === 'doctor' ? 'doctor' : 'secretary',
            name: row && row.name ? String(row.name) : '',
        };
    } catch (e) {
        return { role: 'secretary', name: '' };
    }
}

function sessionFrom(body: AuthResponse): Session {
    if (!body.access_token || !body.user) throw new Error('رد غير متوقع من السيرفر');
    const expiresIn = Number(body.expires_in) || 3600;
    return {
        email: String(body.user.email || ''),
        name: String((body.user.user_metadata && body.user.user_metadata.name) || ''),
        role: roleOf(body.user),
        accessToken: body.access_token,
        refreshToken: body.refresh_token || '',
        expiresAt: Date.now() + expiresIn * 1000,
    };
}

export function savedSession(): Session | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw) as Session;
        if (!s || !s.accessToken || !s.email) return null;
        if (!s.expiresAt || s.expiresAt < Date.now() + 30000) return null;
        return s;
    } catch (e) {
        return null;
    }
}

export function storeSession(s: Session | null): void {
    try {
        if (!s) localStorage.removeItem(SESSION_KEY);
        else localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch (e) {
        /* storage unavailable: session stays in memory only */
    }
}

async function post(path: string, body: unknown): Promise<AuthResponse> {
    if (!CLOUD.configured) throw new Error('السيرفر مش متظبط');
    const res = await fetch(CLOUD.url + '/auth/v1/' + path, {
        method: 'POST',
        headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    let data: AuthResponse = {};
    try {
        data = (await res.json()) as AuthResponse;
    } catch (e) {
        data = {};
    }
    if (!res.ok) {
        const msg = data.error_description || data.msg || data.error || '';
        if (res.status === 400 || res.status === 401) throw new Error('الإيميل أو كلمة السر غلط.');
        if (res.status === 429) throw new Error('محاولات كتير. استنى شوية وجرب تاني.');
        throw new Error(msg ? 'مش قادر أدخل: ' + msg : 'مش قادر أدخل (' + res.status + ').');
    }
    return data;
}

export async function signIn(email: string, password: string): Promise<Session> {
    const body = await post('token?grant_type=password', { email: email.trim(), password });
    const session = sessionFrom(body);
    if (body.user && body.user.id) {
        const profile = await profileOf(session.accessToken, String(body.user.id));
        session.role = profile.role;
        if (profile.name) session.name = profile.name;
    }
    storeSession(session);
    return session;
}

export async function refresh(session: Session): Promise<Session> {
    if (!session.refreshToken) throw new Error('الجلسة انتهت');
    const body = await post('token?grant_type=refresh_token', { refresh_token: session.refreshToken });
    const next = sessionFrom(body);
    if (body.user && body.user.id) {
        const profile = await profileOf(next.accessToken, String(body.user.id));
        next.role = profile.role;
        if (profile.name) next.name = profile.name;
    }
    storeSession(next);
    return next;
}

export async function signOut(session: Session | null): Promise<void> {
    storeSession(null);
    if (!session || !CLOUD.configured) return;
    try {
        await fetch(CLOUD.url + '/auth/v1/logout', {
            method: 'POST',
            headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + session.accessToken },
        });
    } catch (e) {
        /* local sign-out already done */
    }
}
