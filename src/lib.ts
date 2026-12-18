export const CURRENCY = 'ج.م';

export function money(n: number): string {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return v.toLocaleString('en-US') + ' ' + CURRENCY;
}

export function num(n: number): string {
    return (Number(n) || 0).toLocaleString('en-US');
}

export function isoOf(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
}

export function todayISO(): string {
    return isoOf(new Date());
}

export function parseISO(iso: string): Date {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, n: number): string {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return isoOf(d);
}

export function addMonths(iso: string, n: number): string {
    const d = parseISO(iso);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    return isoOf(d);
}

export function monthKey(iso: string): string {
    return iso.slice(0, 7);
}

const AR = 'ar-EG-u-nu-latn';

function fmt(iso: string, opts: Intl.DateTimeFormatOptions): string {
    try {
        return new Intl.DateTimeFormat(AR, opts).format(parseISO(iso));
    } catch (e) {
        return iso;
    }
}

export function arFull(iso: string): string {
    return fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
}

export function arDay(iso: string): string {
    return fmt(iso, { day: 'numeric', month: 'long' });
}

export function arWeekday(iso: string): string {
    return fmt(iso, { weekday: 'long' });
}

export function arMonth(iso: string): string {
    return fmt(iso, { month: 'long', year: 'numeric' });
}

export function arTime(t: string): string {
    if (!t || t.indexOf(':') < 0) return t || '';
    const [h, m] = t.split(':').map(Number);
    const hh = h % 12 === 0 ? 12 : h % 12;
    const suffix = h < 12 ? 'ص' : 'م';
    return hh + ':' + String(m || 0).padStart(2, '0') + ' ' + suffix;
}

export function uid(prefix: string): string {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function toIntlPhone(phone: string): string {
    const p = (phone || '').replace(/[^\d+]/g, '');
    if (!p) return '';
    if (p.startsWith('+')) return p.slice(1);
    if (p.startsWith('00')) return p.slice(2);
    if (p.startsWith('0')) return '20' + p.slice(1);
    return p;
}

export function waLink(phone: string, text: string): string {
    const p = toIntlPhone(phone);
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text);
}

export function bytesOf(value: unknown): number {
    try {
        return new TextEncoder().encode(JSON.stringify(value)).length;
    } catch (e) {
        return 0;
    }
}

export function sum(list: number[]): number {
    return list.reduce((a, b) => a + (Number(b) || 0), 0);
}

export function firstWords(name: string): string {
    const parts = (name || '').trim().split(/\s+/);
    return parts[0] || '';
}

export function copyText(text: string): Promise<void> {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
        try {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(area);
            if (ok) resolve();
            else reject(new Error('copy failed'));
        } catch (e) {
            reject(e as Error);
        }
    });
}
