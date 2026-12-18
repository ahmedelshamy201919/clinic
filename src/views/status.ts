import type { ApptStatus } from '../types';

export const STATUS_LABEL: Record<ApptStatus, string> = {
    booked: 'محجوز',
    arrived: 'وصل',
    done: 'خلص',
    cancelled: 'ملغي',
};

export const STATUS_TONE: Record<ApptStatus, 'teal' | 'red' | 'muted' | 'ink'> = {
    booked: 'muted',
    arrived: 'teal',
    done: 'ink',
    cancelled: 'red',
};
