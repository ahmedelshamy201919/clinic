
const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

function Tooth({ n, on, onToggle }: { n: number; on: boolean; onToggle: (n: number) => void }) {
    return (
        <button
            type="button"
            className={'cl-tooth' + (on ? ' is-on' : '')}
            aria-pressed={on}
            aria-label={'ضرس رقم ' + n}
            onClick={() => onToggle(n)}
        >
            <svg viewBox="0 0 24 30" width="18" height="22" aria-hidden="true">
                <path
                    d="M12 2c4.2 0 7 2.6 7 6.4 0 2.2-.6 3.6-1.2 5.6-.5 1.7-.8 3.2-1.2 5.4-.4 2.3-.7 4.6-1.6 4.6-.9 0-1-2.2-1.4-4.2-.3-1.6-.8-2.6-1.6-2.6s-1.3 1-1.6 2.6C9.9 21.8 9.8 24 8.9 24c-.9 0-1.2-2.3-1.6-4.6-.4-2.2-.7-3.7-1.2-5.4C5.5 12 5 10.6 5 8.4 5 4.6 7.8 2 12 2z"
                    fill={on ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                />
            </svg>
            <span className="cl-tooth-n">{n}</span>
        </button>
    );
}

export function ToothChart({ value, onChange }: { value: number[]; onChange: (next: number[]) => void }) {
    const selected = value || [];
    const toggle = (n: number) => {
        if (selected.indexOf(n) >= 0) onChange(selected.filter((x) => x !== n));
        else onChange(selected.concat([n]).sort((a, b) => a - b));
    };
    const row = (nums: number[]) => nums.map((n) => <Tooth key={n} n={n} on={selected.indexOf(n) >= 0} onToggle={toggle} />);
    return (
        <div className="cl-teeth" dir="ltr">
            <div className="cl-teeth-row">{row(UPPER_RIGHT)}<div className="cl-teeth-gap" />{row(UPPER_LEFT)}</div>
            <div className="cl-teeth-row">{row(LOWER_RIGHT)}<div className="cl-teeth-gap" />{row(LOWER_LEFT)}</div>
        </div>
    );
}
