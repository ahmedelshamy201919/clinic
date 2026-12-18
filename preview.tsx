import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ToothChart, ChartLegend } from './src/ToothChart';

const statuses: Record<number, any> = {
    11: 'sound', 12: 'caries', 13: 'sound', 14: 'bridge', 16: 'filled', 18: 'missing',
    21: 'sound', 22: 'sound', 23: 'sound', 24: 'crown', 26: 'caries', 27: 'rct',
    31: 'sound', 36: 'crown', 37: 'missing', 38: 'missing',
    41: 'sound', 46: 'rct', 47: 'implant', 48: 'missing',
};
const counts = { caries: 2, filled: 1, rct: 2, crown: 2, bridge: 1, implant: 1, missing: 4 };
const html = renderToStaticMarkup(
    <div className="cl-app" style={{ padding: 12, background: '#fff', fontFamily: 'system-ui' }}>
        <div className="pf-card">
            <div className="pf-card-head"><div className="pf-card-title">خريطة الأسنان <span className="pf-card-hint">دوس على أي ضرس تسجّل حالته</span></div></div>
            <ToothChart statuses={statuses} selected={26} onPick={() => {}} />
            <ChartLegend counts={counts} />
        </div>
    </div>
);
process.stdout.write(html);
