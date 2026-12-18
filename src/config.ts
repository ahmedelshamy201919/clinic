/**
 * Server configuration.
 *
 * Left empty on purpose: the app is deployed without a database yet, and the
 * login screen must fail closed until one exists. Fill both values (build time)
 * to turn the server mode on:
 *
 *   VITE_SUPABASE_URL=https://<project>.supabase.co
 *   VITE_SUPABASE_ANON_KEY=<anon public key>
 *
 * There is deliberately no "demo" or "auto login" switch anywhere in this app.
 */
const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const auth = (import.meta.env.VITE_AUTH || 'open').trim();

export const CLOUD = {
    url,
    key,
    /**
     * 'open'     — anyone with the link uses the app, no accounts. The one gate
     *              is the optional access code stored in the database.
     * 'accounts' — email + password sign-in, doctor/secretary roles.
     * Switching to accounts is a build flag, not a rewrite.
     */
    auth: (auth === 'accounts' ? 'accounts' : 'open') as 'open' | 'accounts',
    configured: /^https:\/\/[^\s]+$/i.test(url) && key.length > 20,
};

export const CLINIC = {
    name: 'عيادة د/ أحمد الشامى',
    doctor: 'د/ أحمد الشامى',
    phone: '01008643877',
};
