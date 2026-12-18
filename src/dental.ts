import type { ToothStatus } from './types';

export type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';

export type ToothDef = {
    n: number;
    kind: ToothKind;
    /** position inside its arch, 0 = far right of the mouth … 15 = far left */
    slot: number;
    arch: 'upper' | 'lower';
};

function kindOf(n: number): ToothKind {
    const pos = n % 10;
    if (pos <= 2) return 'incisor';
    if (pos === 3) return 'canine';
    if (pos <= 5) return 'premolar';
    return 'molar';
}

/** FDI numbering, laid out as the patient's mouth reads: right to left, top then bottom. */
export const UPPER: ToothDef[] = [
    18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
].map((n, i) => ({ n, kind: kindOf(n), slot: i, arch: 'upper' as const }));

export const LOWER: ToothDef[] = [
    48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
].map((n, i) => ({ n, kind: kindOf(n), slot: i, arch: 'lower' as const }));

export const ALL_TEETH: ToothDef[] = UPPER.concat(LOWER);

export const TOOTH_NAME: Record<number, string> = (() => {
    const names: Record<number, string> = {};
    const posName: Record<number, string> = {
        1: 'ضرس أمامي',
        2: 'ضرس جانبي',
        3: 'ناب',
        4: 'ضاحك أول',
        5: 'ضاحك ثاني',
        6: 'ضرس أول',
        7: 'ضرس ثاني',
        8: 'ضرس عقل',
    };
    ALL_TEETH.forEach((t) => {
        const q = Math.floor(t.n / 10);
        const side = q === 1 ? 'أعلى يمين' : q === 2 ? 'أعلى شمال' : q === 3 ? 'أسفل شمال' : 'أسفل يمين';
        names[t.n] = posName[t.n % 10] + ' · ' + side;
    });
    return names;
})();

export type StatusStyle = { label: string; short: string; color: string; wash: string };

export const STATUS_STYLE: Record<ToothStatus, StatusStyle> = {
    sound: { label: 'سليم', short: 'سليم', color: '#6f7b84', wash: '#ffffff' },
    caries: { label: 'تسوس', short: 'تسوس', color: '#c0392b', wash: '#f7dcd8' },
    filled: { label: 'حشو', short: 'حشو', color: '#1a7fa8', wash: '#cfeaf5' },
    rct: { label: 'حشو عصب', short: 'عصب', color: '#6b4fa0', wash: '#e3daf3' },
    crown: { label: 'تاج', short: 'تاج', color: '#a06a12', wash: '#f6e6c8' },
    implant: { label: 'زرع', short: 'زرع', color: '#3f5a6b', wash: '#d7e1e8' },
    missing: { label: 'مفقود', short: 'مفقود', color: '#9aa3aa', wash: '#eceff1' },
    bridge: { label: 'جسر', short: 'جسر', color: '#8a6d3b', wash: '#efe3cd' },
};

export const STATUS_ORDER: ToothStatus[] = ['sound', 'caries', 'filled', 'rct', 'crown', 'implant', 'bridge', 'missing'];

export const PROCEDURES = [
    'كشف',
    'حشو',
    'حشو عصب',
    'خلع',
    'تنضيف جير',
    'تبييض',
    'تاج',
    'جسر',
    'زرع',
    'علاج لثة',
    'أشعة',
    'متابعة',
];

export const SURFACES = ['M', 'D', 'B', 'L', 'O', 'MOD', 'MO', 'DO'];

export const LAB_WORKS = ['تاج زيركون', 'تاج معدن', 'جسر', 'طقم جزئي', 'طقم كامل', 'تقويم', 'فينير'];

export const RECALL_REASONS = ['تنضيف ومتابعة', 'متابعة حشو', 'متابعة زرع', 'متابعة تقويم', 'إزالة خيوط'];
