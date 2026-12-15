export interface HighlightParts {
    pre: string;
    hit: string;
    post: string;
}

export const normalizeText = (value: string | null | undefined): string =>
    (value ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();

export const matchesText = (value: string | null | undefined, query: string): boolean => {
    const normalizedQuery = normalizeText(query);

    return !normalizedQuery || normalizeText(value).includes(normalizedQuery);
};

export const highlightParts = (value: string | null | undefined, query: string): HighlightParts => {
    const text = value ?? '';
    const normalizedQuery = normalizeText(query);
    const index = normalizedQuery ? normalizeText(text).indexOf(normalizedQuery) : -1;

    if (index < 0) {
        return {pre: text, hit: '', post: ''};
    }

    return {
        pre: text.slice(0, index),
        hit: text.slice(index, index + normalizedQuery.length),
        post: text.slice(index + normalizedQuery.length)
    };
};

export const initialOf = (value: string | null | undefined): string =>
    (value ?? '').trim().charAt(0).toUpperCase() || '?';

export const firstName = (value: string | null | undefined): string =>
    (value ?? '').trim().split(/\s+/)[0] ?? '';

export const pluralize = (count: number, singular: string, plural: string): string =>
    `${count} ${count === 1 ? singular : plural}`;

const toDate = (value: Date | string | null | undefined): Date | null => {
    if (!value) {
        return null;
    }

    const date = value instanceof Date ? value : new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
};

export const relativeTime = (value: Date | string | null | undefined, now = new Date()): string => {
    const date = toDate(value);

    if (!date) {
        return '—';
    }

    const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (minutes < 1) {
        return 'agora';
    }

    if (minutes < 60) {
        return `há ${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24 && date.getDate() === now.getDate()) {
        return `há ${hours} h`;
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    if (date.toDateString() === yesterday.toDateString()) {
        return 'ontem';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return date.getFullYear() === now.getFullYear()
        ? `${day}/${month}`
        : `${day}/${month}/${date.getFullYear()}`;
};

export const greetingFor = (now = new Date()): string => {
    const hour = now.getHours();

    if (hour < 5) {
        return 'Boa noite';
    }

    if (hour < 12) {
        return 'Bom dia';
    }

    return hour < 18 ? 'Boa tarde' : 'Boa noite';
};

export const formatQuantity = (value: number | null | undefined): string =>
    value === null || value === undefined
        ? ''
        : new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 3}).format(value);

export const parseDecimal = (value: string): number | null => {
    const cleaned = value.trim().replace(/\s/g, '');

    if (!cleaned) {
        return null;
    }

    const normalized = cleaned.includes(',')
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned;

    if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(normalized)) {
        return Number.NaN;
    }

    return Number(normalized);
};
