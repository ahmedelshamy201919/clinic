import { LOWER, STATUS_STYLE, TOOTH_NAME, UPPER, type ToothDef } from './dental';
import type { ToothStatus } from './types';

/** Crown outline per tooth type, drawn in a 24 x 30 box, root towards the top. */
const CROWN: Record<ToothDef['kind'], string> = {
    incisor: 'M6 6 Q12 3 18 6 L17 22 Q12 26 7 22 Z',
    canine: 'M6 6 Q12 2 18 6 L16 18 Q12 27 8 18 Z',
    premolar: 'M5 7 Q12 3 19 7 L18 19 Q12 26 6 19 Z',
    molar: 'M4 7 Q12 2 20 7 L19 19 Q16 26 12 26 Q8 26 5 19 Z',
};

function Tooth({
    def,
    status,
    active,
    onPick,
}: {
    def: ToothDef;
    status: ToothStatus;
    active: boolean;
    onPick: (n: number) => void;
}) {
    const style = STATUS_STYLE[status];
    const off = def.slot - 7.5;
    const curve = off * off * 0.16;
    const tilt = off * 3.4;
    const upper = def.arch === 'upper';
    const fill = status === 'sound' ? '#ffffff' : style.wash;
    const stroke = status === 'sound' ? '#b9c4cb' : style.color;

    return (
        <button
            type="button"
            className={'dc-tooth' + (active ? ' is-active' : '')}
            aria-pressed={active}
            aria-label={'ضرس ' + def.n + ' — ' + TOOTH_NAME[def.n] + ' — ' + style.label}
            title={def.n + ' · ' + TOOTH_NAME[def.n] + ' · ' + style.label}
            onClick={() => onPick(def.n)}
            style={{
                transform: 'translateY(' + (upper ? curve : -curve).toFixed(1) + 'px) rotate(' + (upper ? tilt : -tilt).toFixed(1) + 'deg)',
            }}
        >
            <svg viewBox="0 0 24 30" width="20" height="26" aria-hidden="true">
                <path
                    d={CROWN[def.kind]}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={status === 'sound' ? 1.1 : 1.4}
                    strokeLinejoin="round"
                    transform={upper ? 'rotate(180 12 15)' : undefined}
                />
                {status === 'missing' ? (
                    <g stroke={style.color} strokeWidth="1.6" strokeLinecap="round">
                        <line x1="7" y1="9" x2="17" y2="21" />
                        <line x1="17" y1="9" x2="7" y2="21" />
                    </g>
                ) : null}
                {status === 'rct' ? (
                    <g stroke={style.color} strokeWidth="1.2" strokeLinecap="round">
                        <line x1="12" y1="8" x2="12" y2="20" />
                    </g>
                ) : null}
                {status === 'implant' ? (
                    <g stroke={style.color} strokeWidth="1.1" strokeLinecap="round">
                        <line x1="10" y1="10" x2="10" y2="20" />
                        <line x1="14" y1="10" x2="14" y2="20" />
                    </g>
                ) : null}
                {status === 'crown' || status === 'bridge' ? (
                    <path d="M6 10 H18" stroke={style.color} strokeWidth="1.2" strokeLinecap="round" />
                ) : null}
            </svg>
            <span className="dc-num">{def.n}</span>
        </button>
    );
}

export function ToothChart({
    statuses,
    selected,
    onPick,
}: {
    statuses: Record<number, ToothStatus>;
    selected?: number | null;
    onPick: (n: number) => void;
}) {
    const row = (teeth: ToothDef[]) => (
        <div className={'dc-arch dc-arch-' + teeth[0].arch}>
            {teeth.map((t) => (
                <Tooth
                    key={t.n}
                    def={t}
                    status={statuses[t.n] || 'sound'}
                    active={selected === t.n}
                    onPick={onPick}
                />
            ))}
        </div>
    );

    return (
        <div className="dc-chart" dir="ltr">
            <div className="dc-half">
                <div className="dc-side dc-side-r">يمين</div>
                <div className="dc-side dc-side-l">شمال</div>
            </div>
            {row(UPPER)}
            <div className="dc-midline" aria-hidden="true" />
            {row(LOWER)}
        </div>
    );
}

export function ChartLegend({ counts }: { counts: Partial<Record<ToothStatus, number>> }) {
    const keys = (Object.keys(STATUS_STYLE) as ToothStatus[]).filter((k) => (counts[k] || 0) > 0);
    if (!keys.length) return null;
    return (
        <div className="dc-legend">
            {keys.map((k) => (
                <span key={k} className="dc-legend-item">
                    <span className="dc-dot" style={{ background: STATUS_STYLE[k].wash, borderColor: STATUS_STYLE[k].color }} />
                    {STATUS_STYLE[k].label}
                    <b>{counts[k]}</b>
                </span>
            ))}
        </div>
    );
}
