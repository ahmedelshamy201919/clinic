import React from 'react';
import { useStore } from '../store';
import { money, num, todayISO } from '../lib';
import { Btn, Chip, Empty, Field, SectionHead, Stat, TextInput } from '../ui';
import type { InvItem } from '../types';

const UNITS = ['علبة', 'كيس', 'لفة', 'سرنجة', 'أمبول', 'كرتونة', 'عدد', 'متر', 'لتر'];
const CATS = ['بنج', 'حشو', 'حشو عصب', 'تركيبات', 'جراحة', 'وقاية', 'أدوات', 'مستهلكات', 'أخرى'];

const MOVE_LABEL: Record<string, string> = {
    in: 'وارد',
    out: 'صرف',
    use: 'استهلاك إجراء',
    adjust: 'تسوية',
    opening: 'رصيد افتتاحي',
};

export function Inventory() {
    const s = useStore();
    const [adding, setAdding] = React.useState(false);
    const [q, setQ] = React.useState('');

    const query = q.trim();
    const items = s.invItems
        .filter((i) => !query || i.name.indexOf(query) >= 0 || (i.category || '').indexOf(query) >= 0)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const low = s.lowStock();
    const usedThisMonth = s.invMoves.filter((m) => m.kind === 'use' && m.date.slice(0, 7) === todayISO().slice(0, 7));

    return (
        <div className="cl-view">
            <SectionHead
                title="المخزون"
                action={
                    <Btn tone="primary" small onClick={() => setAdding(!adding)}>
                        {adding ? 'إغلاق' : '+ صنف جديد'}
                    </Btn>
                }
            />

            <div className="cl-grid2">
                <Stat label="عدد الأصناف" value={num(s.invItems.length)} />
                <Stat label="تحت الحد" value={num(low.length)} hint={low.length ? 'محتاجة طلب' : 'كله تمام'} />
                <Stat label="قيمة المخزون" value={money(s.invValue())} />
                <Stat label="حركات استهلاك الشهر" value={num(usedThisMonth.length)} />
            </div>

            {adding ? <NewItem onDone={() => setAdding(false)} /> : null}

            {low.length ? (
                <div className="cl-warn cl-warn-red">
                    نواقص: {low.map((x) => x.item.name + ' (' + num(x.stock) + ' ' + x.item.unit + ')').join(' · ')}
                </div>
            ) : null}

            <TextInput placeholder="دوّر على صنف بالاسم أو النوع" value={q} onChange={(e) => setQ(e.target.value)} />

            {items.length === 0 ? (
                <Empty
                    title={query ? 'مفيش صنف بالاسم ده' : 'المخزن فاضي'}
                    hint={query ? 'جرّب اسم تاني.' : 'ضيف أصنافك (بنج، حشو، قفازات…) وبعدها اربط كل إجراء باللي بيستهلكه.'}
                />
            ) : (
                <ul className="cl-list">
                    {items.map((item) => (
                        <ItemRow key={item.id} item={item} />
                    ))}
                </ul>
            )}

            <Materials />
        </div>
    );
}

function ItemRow({ item }: { item: InvItem }) {
    const s = useStore();
    const [mode, setMode] = React.useState<'' | 'in' | 'out' | 'history' | 'del'>('');
    const [qty, setQty] = React.useState('');
    const [note, setNote] = React.useState('');
    const stock = s.stockOf(item.id);
    const low = stock <= (Number(item.min_qty) || 0);
    const moves = s.invMoves
        .filter((m) => m.item_id === item.id)
        .slice()
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 12);

    const save = () => {
        const value = Number(qty) || 0;
        if (value <= 0) return;
        s.addInvMove({
            item_id: item.id,
            date: todayISO(),
            qty: mode === 'in' ? value : -value,
            kind: mode === 'in' ? 'in' : 'out',
            ref_kind: '',
            ref_id: '',
            note: note.trim(),
        });
        setQty('');
        setNote('');
        setMode('');
    };

    return (
        <li>
            <div className="cl-row">
                <div className="cl-row-main">
                    <div className="cl-row-title">{item.name}</div>
                    <div className="cl-row-meta">
                        {item.category ? item.category + ' · ' : ''}
                        {item.unit}
                        {item.cost ? ' · ' + money(item.cost) + ' للوحدة' : ''}
                        {item.min_qty ? ' · الحد ' + num(item.min_qty) : ''}
                    </div>
                </div>
                <div className="inv-actions">
                    <Chip tone={low ? 'red' : 'teal'}>
                        {num(stock)} {item.unit}
                    </Chip>
                    <button type="button" className="cl-opt cl-opt-sm" onClick={() => setMode(mode === 'in' ? '' : 'in')}>
                        + وارد
                    </button>
                    <button type="button" className="cl-opt cl-opt-sm" onClick={() => setMode(mode === 'out' ? '' : 'out')}>
                        − صرف
                    </button>
                    <button type="button" className="cl-opt cl-opt-sm" onClick={() => setMode(mode === 'history' ? '' : 'history')}>
                        السجل
                    </button>
                    <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => setMode(mode === 'del' ? '' : 'del')}>
                        حذف
                    </button>
                </div>
            </div>

            {mode === 'in' || mode === 'out' ? (
                <div className="pf-inline-form">
                    <div className="cl-form-row">
                        <Field label={mode === 'in' ? 'الكمية الداخلة' : 'الكمية المصروفة'}>
                            <TextInput value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="0" />
                        </Field>
                        <Field label="ملاحظة">
                            <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder={mode === 'in' ? 'فاتورة مورد' : 'استخدام نقدي'} />
                        </Field>
                    </div>
                    <div className="cl-form-actions">
                        <Btn tone="primary" small onClick={save}>
                            حفظ الحركة
                        </Btn>
                        <Btn tone="plain" small onClick={() => setMode('')}>
                            إلغاء
                        </Btn>
                    </div>
                </div>
            ) : null}

            {mode === 'del' ? (
                <div className="pf-inline-form">
                    <div>تحذف «{item.name}» وكل حركاته من المخزن؟ الحركة المسجلة عليه هتتمسح معاه.</div>
                    <div className="cl-form-actions">
                        <Btn
                            tone="danger"
                            small
                            onClick={() => {
                                s.deleteInvItem(item.id);
                                setMode('');
                            }}
                        >
                            احذف الصنف
                        </Btn>
                        <Btn tone="plain" small onClick={() => setMode('')}>
                            إلغاء
                        </Btn>
                    </div>
                </div>
            ) : null}

            {mode === 'history' ? (
                moves.length ? (
                    <ul className="cl-list inv-history">
                        {moves.map((m) => (
                            <li key={m.id} className="cl-row">
                                <div className="cl-row-main">
                                    <div className="cl-row-title">
                                        {MOVE_LABEL[m.kind] || m.kind}
                                        {m.note ? ' · ' + m.note : ''}
                                    </div>
                                    <div className="cl-row-meta">
                                        {m.date}
                                        {m.created_by ? ' · ' + m.created_by : ''}
                                    </div>
                                </div>
                                <div className={'cl-row-value ' + (m.qty < 0 ? 'inv-minus' : 'inv-plus')}>
                                    {m.qty > 0 ? '+' : ''}
                                    {num(m.qty)}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="cl-help">مفيش حركات على الصنف ده لسه.</p>
                )
            ) : null}
        </li>
    );
}

function NewItem({ onDone }: { onDone: () => void }) {
    const s = useStore();
    const [name, setName] = React.useState('');
    const [unit, setUnit] = React.useState('علبة');
    const [category, setCategory] = React.useState('مستهلكات');
    const [cost, setCost] = React.useState('');
    const [min, setMin] = React.useState('');
    const [opening, setOpening] = React.useState('');
    const [err, setErr] = React.useState('');

    const save = () => {
        if (!name.trim()) {
            setErr('اكتب اسم الصنف.');
            return;
        }
        void addItem();
    };

    const addItem = async () => {
        const id = await s.addInvItem({
            name: name.trim(),
            unit,
            category,
            cost: Number(cost) || 0,
            min_qty: Number(min) || 0,
            note: '',
            active: true,
        });
        const start = Number(opening) || 0;
        if (start > 0) {
            s.addInvMove({
                item_id: id,
                date: todayISO(),
                qty: start,
                kind: 'opening',
                ref_kind: '',
                ref_id: '',
                note: 'رصيد افتتاحي',
            });
        }
        onDone();
    };

    return (
        <div className="cl-form">
            <div className="cl-form-title">صنف جديد</div>
            <div className="cl-form-row">
                <Field label="الاسم">
                    <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: بنج أزرق" />
                </Field>
                <Field label="الوحدة">
                    <select className="cl-input" value={unit} onChange={(e) => setUnit(e.target.value)}>
                        {UNITS.map((u) => (
                            <option key={u}>{u}</option>
                        ))}
                    </select>
                </Field>
            </div>
            <div className="cl-form-row">
                <Field label="النوع">
                    <select className="cl-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                        {CATS.map((c) => (
                            <option key={c}>{c}</option>
                        ))}
                    </select>
                </Field>
                <Field label="سعر الوحدة">
                    <TextInput value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
            </div>
            <div className="cl-form-row">
                <Field label="حد التنبيه">
                    <TextInput value={min} onChange={(e) => setMin(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="رصيد افتتاحي">
                    <TextInput value={opening} onChange={(e) => setOpening(e.target.value)} inputMode="decimal" placeholder="0" />
                </Field>
            </div>
            {err ? <div className="cl-err">{err}</div> : null}
            <div className="cl-form-actions">
                <Btn tone="primary" onClick={save}>
                    حفظ الصنف
                </Btn>
                <Btn tone="plain" onClick={onDone}>
                    إلغاء
                </Btn>
            </div>
        </div>
    );
}

/** Which materials each procedure consumes — this is what makes the deduction automatic. */
function Materials() {
    const s = useStore();
    const [procedure, setProcedure] = React.useState('');
    const [itemId, setItemId] = React.useState('');
    const [qty, setQty] = React.useState('1');

    const names = s.procedures.length
        ? s.procedures.filter((p) => p.active !== false).map((p) => p.name)
        : [];
    const active = procedure || names[0] || '';
    const rows = s.materialsFor(active);

    return (
        <div className="pf-card">
            <div className="pf-card-head">
                <div className="pf-card-title">خصم المخزون مع الإجراءات</div>
                <span className="pf-card-hint">كل إجراء بيخصم إيه أوتوماتيك</span>
            </div>
            {names.length === 0 ? (
                <p className="cl-help">لسه مفيش إجراءات متعرفة. ضيفها من الإعدادات ← الإجراءات وأسعارها.</p>
            ) : (
                <>
                    <Field label="الإجراء" group>
                        <div className="cl-chips">
                            {names.map((n) => (
                                <button
                                    type="button"
                                    key={n}
                                    className={'cl-opt' + (active === n ? ' is-on' : '')}
                                    onClick={() => setProcedure(n)}
                                >
                                    {n}
                                </button>
                            ))}
                        </div>
                    </Field>

                    {rows.length ? (
                        <ul className="cl-list">
                            {rows.map((m) => {
                                const item = s.invItems.filter((i) => i.id === m.item_id)[0];
                                return (
                                    <li key={m.id} className="cl-row">
                                        <div className="cl-row-main">
                                            <div className="cl-row-title">{item ? item.name : 'صنف محذوف'}</div>
                                            <div className="cl-row-meta">
                                                {num(m.qty)} {item ? item.unit : ''} لكل {active}
                                            </div>
                                        </div>
                                        <button type="button" className="cl-opt cl-opt-sm cl-opt-x" onClick={() => s.removeProcMaterial(m.id)}>
                                            حذف
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="cl-help">الإجراء ده مش بيخصم حاجة لسه.</p>
                    )}

                    <div className="cl-form-row">
                        <Field label="الصنف">
                            <select className="cl-input" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                                <option value="">اختار صنف…</option>
                                {s.invItems.map((i) => (
                                    <option key={i.id} value={i.id}>
                                        {i.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="الكمية لكل إجراء">
                            <TextInput value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" />
                        </Field>
                    </div>
                    <div className="cl-form-actions">
                        <Btn
                            tone="primary"
                            small
                            onClick={() => {
                                if (!itemId) return;
                                s.saveProcMaterial(active, itemId, Number(qty) || 1);
                                setItemId('');
                                setQty('1');
                            }}
                        >
                            اربط الصنف بالإجراء
                        </Btn>
                    </div>
                </>
            )}
        </div>
    );
}
