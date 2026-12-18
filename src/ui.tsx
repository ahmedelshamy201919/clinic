import React from 'react';
import { copyText } from './lib';

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="cl-stat">
            <div className="cl-stat-label">{label}</div>
            <div className="cl-stat-value">{value}</div>
            {hint ? <div className="cl-stat-hint">{hint}</div> : null}
        </div>
    );
}

export function Chip({ children, tone }: { children: React.ReactNode; tone?: 'teal' | 'red' | 'muted' | 'ink' }) {
    const cls = 'cl-chip' + (tone ? ' cl-chip-' + tone : '');
    return <span className={cls}>{children}</span>;
}

export function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
    return (
        <div className="cl-secthead">
            <h2 className="cl-h2">{title}</h2>
            {action ? <div className="cl-secthead-action">{action}</div> : null}
        </div>
    );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
    return (
        <div className="cl-empty">
            <div className="cl-empty-title">{title}</div>
            {hint ? <div className="cl-empty-hint">{hint}</div> : null}
            {action ? <div className="cl-empty-action">{action}</div> : null}
        </div>
    );
}

export function Field({ label, children, hint, group }: { label: string; children: React.ReactNode; hint?: string; group?: boolean }) {
    const body = (
        <>
            <span className="cl-field-label">{label}</span>
            {children}
            {hint ? <span className="cl-field-hint">{hint}</span> : null}
        </>
    );
    if (group) return <div className="cl-field">{body}</div>;
    return (
        <label className="cl-field">
            {body}
        </label>
    );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={'cl-input' + (props.className ? ' ' + props.className : '')} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea {...props} className={'cl-input cl-textarea' + (props.className ? ' ' + props.className : '')} />;
}

export function Btn({
    children,
    onClick,
    tone,
    small,
    disabled,
    type,
}: {
    children: React.ReactNode;
    onClick?: () => void;
    tone?: 'primary' | 'plain' | 'quiet' | 'danger';
    small?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit';
}) {
    const cls = ['cl-btn', tone ? 'cl-btn-' + tone : 'cl-btn-plain', small ? 'cl-btn-small' : ''].join(' ').trim();
    return (
        <button type={type || 'button'} className={cls} onClick={onClick} disabled={disabled}>
            {children}
        </button>
    );
}

export function Back({ onClick, label }: { onClick: () => void; label: string }) {
    return (
        <button type="button" className="cl-back" onClick={onClick}>
            <span aria-hidden="true">›</span> {label}
        </button>
    );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
    const [msg, setMsg] = React.useState('');
    return (
        <div className="cl-copy">
            <Btn
                tone="plain"
                onClick={() => {
                    copyText(text)
                        .then(() => {
                            setMsg('اتنسخ');
                            window.setTimeout(() => setMsg(''), 2000);
                        })
                        .catch(() => setMsg('النسخ مش شغال، حدد الكلام وانسخه بنفسك.'));
                }}
            >
                {label}
            </Btn>
            {msg ? <span className="cl-copy-msg">{msg}</span> : null}
        </div>
    );
}

export function PatientPicker({
    patients,
    value,
    onChange,
}: {
    patients: { id: string; name: string; phone: string }[];
    value: string;
    onChange: (id: string) => void;
}) {
    const [q, setQ] = React.useState('');
    const query = q.trim();
    const list = patients
        .filter((p) => !query || p.name.indexOf(query) >= 0 || (p.phone || '').indexOf(query) >= 0)
        .slice(0, 6);
    return (
        <div className="cl-picker">
            <TextInput placeholder="دوّر على المريض بالاسم أو الموبايل" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="cl-picker-list">
                {list.map((p) => (
                    <button
                        type="button"
                        key={p.id}
                        className={'cl-pick' + (value === p.id ? ' is-on' : '')}
                        onClick={() => onChange(p.id)}
                    >
                        <span className="cl-pick-name">{p.name}</span>
                        <span className="cl-pick-phone">{p.phone}</span>
                    </button>
                ))}
                {list.length === 0 ? <div className="cl-picker-none">مفيش مريض بالاسم ده. ضيفه من صفحة المرضى الأول.</div> : null}
            </div>
        </div>
    );
}

export function ToothMark() {
    return (
        <svg viewBox="0 0 24 30" width="22" height="26" aria-hidden="true">
            <path
                d="M12 2c4.2 0 7 2.6 7 6.4 0 2.2-.6 3.6-1.2 5.6-.5 1.7-.8 3.2-1.2 5.4-.4 2.3-.7 4.6-1.6 4.6-.9 0-1-2.2-1.4-4.2-.3-1.6-.8-2.6-1.6-2.6s-1.3 1-1.6 2.6C9.9 21.8 9.8 24 8.9 24c-.9 0-1.2-2.3-1.6-4.6-.4-2.2-.7-3.7-1.2-5.4C5.5 12 5 10.6 5 8.4 5 4.6 7.8 2 12 2z"
                fill="currentColor"
            />
        </svg>
    );
}

/** The patient's name as a link that opens their file from any screen. */
export function PatientLink({ id, name, className }: { id?: string; name: string; className?: string }) {
    if (!id) return <span className={className}>{name}</span>;
    return (
        <a className={'cl-plink' + (className ? ' ' + className : '')} href={'#/patient/' + id}>
            {name}
        </a>
    );
}
