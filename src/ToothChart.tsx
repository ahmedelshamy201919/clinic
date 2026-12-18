import React from 'react';
import { LOWER, STATUS_STYLE, TOOTH_NAME, UPPER, type ToothDef } from './dental';
import type { ToothStatus } from './types';

/** "MOD" / "M D O" / "mo" all mean the same set of surfaces. */
export function surfaceSet(raw?: string): Set<string> {
    const out = new Set<string>();
    (raw || '')
        .toUpperCase()
        .split(/[^MDBLO]+/)
        .forEach((token) => token.split('').forEach((c) => out.add(c)));
    return out;
}

/*
 * Odontogram: each tooth is drawn with its crown at the occlusal edge and its
 * roots pointing away from the midline, laid along a curved arch. Local
 * coordinates put the occlusal edge at y = 0, the crown body below it and the
 * roots furthest away, so one drawing serves both arches (the upper arch is
 * flipped vertically).
 */

const CROWN: Record<ToothDef['kind'], string> = {
    incisor: 'M-9.5,-1 Q0,-3 9.5,-1 L8.5,15 Q0,19 -8.5,15 Z',
    canine: 'M0,-6 L9,3 L7.5,15 Q0,19 -7.5,15 L-9,3 Z',
    premolar: 'M-8.5,2 Q-5.5,-3.5 -2.5,0.5 Q0,3.5 2.5,0.5 Q5.5,-3.5 8.5,2 L8.5,15 Q0,19.5 -8.5,15 Z',
    molar: 'M-11,2 Q-8,-3.5 -5,0.5 Q-2.5,3.5 0,1.5 Q2.5,3.5 5,0.5 Q8,-3.5 11,2 L10,15.5 Q0,20.5 -10,15.5 Z',
};

/** Root strokes per kind: [path, width] in local coordinates. */
const ROOTS: Record<ToothDef['kind'], [string, number][]> = {
    incisor: [['M0,14 L0,38', 5]],
    canine: [['M0,14 L0,42', 5.5]],
    premolar: [
        ['M-3,14 L-4.5,34', 3.6],
        ['M3,14 L4.5,34', 3.6],
    ],
    molar: [
        ['M-5.5,14 L-7,33', 4],
        ['M5.5,14 L7,33', 4],
    ],
};

function Tooth({
    def,
    status,
    surfaces,
    active,
    onPick,
}: {
    def: ToothDef;
    status: ToothStatus;
    surfaces?: string;
    active: boolean;
    onPick: (n: number) => void;
}) {
    const st = STATUS_STYLE[status];
    const clipId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const marked = surfaceSet(surfaces);
    const upper = def.arch === 'upper';
    const off = def.slot - 7.5;
    const cell = 30;
    const x = cell / 2 + def.slot * cell;
    const curve = off * off * 0.42;
    const y = upper ? 96 - curve : 34 + curve;
    const tilt = off * 2.6;
    const scale = 1 - Math.abs(off) * 0.012;
    const crownFill = status === 'sound' ? '#ffffff' : st.wash;
    const stroke = status === 'sound' ? '#9fb0ba' : st.color;
    const rootColor = status === 'missing' ? '#d3dade' : status === 'implant' ? '#8d9aa3' : '#c3ced5';

    return (
        <g
            className={'dc-tooth' + (active ? ' is-active' : '')}
            transform={'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + (upper ? -tilt : tilt).toFixed(1) + ') scale(' + scale.toFixed(3) + ')'}
            onClick={() => onPick(def.n)}
            role="button"
            tabIndex={0}
            aria-label={'ضرس ' + def.n + ' — ' + TOOTH_NAME[def.n] + ' — ' + st.label}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPick(def.n);
                }
            }}
        >
            <g transform={upper ? 'scale(1,-1)' : undefined}>
                {status !== 'missing' && status !== 'implant'
                    ? ROOTS[def.kind].map(([d, w], i) => (
                          <path key={i} d={d} stroke={rootColor} strokeWidth={w} strokeLinecap="round" fill="none" />
                      ))
                    : null}
                {status === 'implant' ? (
                    <g stroke={rootColor} strokeWidth="4.6" strokeLinecap="round">
                        <line x1="0" y1="14" x2="0" y2="34" />
                        <line x1="-5" y1="18" x2="5" y2="18" strokeWidth="1.6" />
                        <line x1="-5" y1="23" x2="5" y2="23" strokeWidth="1.6" />
                        <line x1="-4" y1="28" x2="4" y2="28" strokeWidth="1.6" />
                    </g>
                ) : null}
                <defs>
                    <clipPath id={'c' + clipId}>
                        <path d={CROWN[def.kind]} />
                    </clipPath>
                </defs>
                <path
                    d={CROWN[def.kind]}
                    fill={status === 'missing' ? '#f4f6f7' : crownFill}
                    stroke={stroke}
                    strokeWidth={status === 'sound' ? 1.1 : 1.5}
                    strokeLinejoin="round"
                    strokeDasharray={status === 'missing' ? '2.5 2.5' : undefined}
                />
                {status !== 'missing' ? (
                    <g clipPath={'url(#c' + clipId + ')'}>
                        {[
                            { k: 'B', x: -4.6, y: -8, w: 9.2, h: 11 },
                            { k: 'L', x: -4.6, y: 12, w: 9.2, h: 9 },
                            { k: 'M', x: -13, y: 3, w: 8.4, h: 9 },
                            { k: 'D', x: 4.6, y: 3, w: 8.4, h: 9 },
                            { k: 'O', x: -4.6, y: 3, w: 9.2, h: 9 },
                        ].map((zone) => (
                            <rect
                                key={zone.k}
                                x={zone.x}
                                y={zone.y}
                                width={zone.w}
                                height={zone.h}
                                fill={marked.has(zone.k) ? st.color : 'transparent'}
                                fillOpacity={marked.has(zone.k) ? 0.5 : 0}
                                stroke={marked.has(zone.k) ? st.color : '#b9c6cd'}
                                strokeWidth={marked.has(zone.k) ? 0.9 : 0.4}
                                strokeOpacity={marked.has(zone.k) ? 0.9 : 0.5}
                            />
                        ))}
                    </g>
                ) : null}
                {status === 'caries' ? (
                    <g fill={st.color} opacity="0.85">
                        <circle cx="-2.5" cy="9" r="2.1" />
                        <circle cx="2.4" cy="6.5" r="1.5" />
                    </g>
                ) : null}
                {status === 'filled' ? (
                    <path d="M-5,6 H5 V12 H-5 Z" fill={st.color} opacity="0.75" />
                ) : null}
                {status === 'rct' ? (
                    <g stroke={st.color} strokeWidth="1.5" strokeLinecap="round">
                        <line x1="-1.8" y1="4" x2="-2.6" y2="30" />
                        <line x1="1.8" y1="4" x2="2.6" y2="30" />
                    </g>
                ) : null}
                {status === 'crown' ? (
                    <path d="M-9,3 H9" stroke={st.color} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
                ) : null}
                {status === 'bridge' ? (
                    <g stroke={st.color} strokeWidth="2.4" strokeLinecap="round" opacity="0.75">
                        <line x1="-12" y1="6" x2="-9" y2="6" />
                        <line x1="9" y1="6" x2="12" y2="6" />
                    </g>
                ) : null}
                {status === 'missing' ? (
                    <g stroke={st.color} strokeWidth="1.4" strokeLinecap="round" opacity="0.9">
                        <line x1="-6" y1="3" x2="6" y2="14" />
                        <line x1="6" y1="3" x2="-6" y2="14" />
                    </g>
                ) : null}
            </g>
            <text
                x="0"
                y={upper ? 26 : -24}
                textAnchor="middle"
                fontSize="7.6"
                fill={status === 'sound' ? '#8c9aa4' : st.color}
                fontWeight={active ? 700 : 500}
            >
                {def.n}
            </text>
        </g>
    );
}

export function ToothChart({
    statuses,
    surfaces,
    selected,
    onPick,
}: {
    statuses: Record<number, ToothStatus>;
    surfaces?: Record<number, string>;
    selected?: number | null;
    onPick: (n: number) => void;
}) {
    const arch = (teeth: ToothDef[], upper: boolean) => (
        <svg className="dc-svg" viewBox="0 0 480 130" preserveAspectRatio="xMidYMid meet" role="group" aria-label={upper ? 'الفك العلوي' : 'الفك السفلي'}>
            {teeth.map((t) => (
                <Tooth
                    key={t.n}
                    def={t}
                    status={statuses[t.n] || 'sound'}
                    surfaces={surfaces ? surfaces[t.n] : undefined}
                    active={selected === t.n}
                    onPick={onPick}
                />
            ))}
        </svg>
    );

    return (
        <div className="dc-chart" dir="ltr">
            <div className="dc-half">
                <span className="dc-side">يمين · 1</span>
                <span className="dc-mid">الفك العلوي</span>
                <span className="dc-side">2 · شمال</span>
            </div>
            {arch(UPPER, true)}
            <div className="dc-midline" aria-hidden="true" />
            {arch(LOWER, false)}
            <div className="dc-half dc-half-b">
                <span className="dc-side">يمين · 4</span>
                <span className="dc-mid">الفك السفلي</span>
                <span className="dc-side">3 · شمال</span>
            </div>
            <div className="dc-surfaces-key" aria-hidden="true">
                <span>M = ميزيال</span>
                <span>D = ديستال</span>
                <span>B = بوكال</span>
                <span>L = لينجوال</span>
                <span>O = أوكلوزال</span>
            </div>
        </div>
    );
}

export function ChartLegend({ counts }: { counts: Partial<Record<ToothStatus, number>> }) {
    const keys = Object.keys(STATUS_STYLE) as ToothStatus[];
    return (
        <div className="dc-legend">
            {keys.map((k) => (
                <span key={k} className="dc-legend-item">
                    <span className="dc-dot" style={{ background: STATUS_STYLE[k].wash, borderColor: STATUS_STYLE[k].color }} />
                    {STATUS_STYLE[k].label}
                    <b>{counts[k] || 0}</b>
                </span>
            ))}
        </div>
    );
}
