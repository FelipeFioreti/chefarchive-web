import {computed, Signal, signal, WritableSignal} from '@angular/core';

import {matchesText} from './text-util';

export interface LocalList<T> {
    query: WritableSignal<string>;
    page: WritableSignal<number>;
    pageSize: WritableSignal<number>;
    filtered: Signal<T[]>;
    pageItems: Signal<T[]>;
    total: Signal<number>;
    pageCount: Signal<number>;
    currentPage: Signal<number>;
}

export const createLocalList = <T>(
    source: Signal<T[]>,
    searchFields: (item: T) => (string | null | undefined)[],
    initialPageSize = 10
): LocalList<T> => {
    const query = signal('');
    const page = signal(1);
    const pageSize = signal(initialPageSize);

    const filtered = computed(() => {
        const term = query();

        return source().filter(item => !term || searchFields(item).some(field => matchesText(field, term)));
    });

    const total = computed(() => filtered().length);
    const pageCount = computed(() => Math.max(1, Math.ceil(total() / pageSize())));
    const currentPage = computed(() => Math.min(page(), pageCount()));
    const pageItems = computed(() => {
        const start = (currentPage() - 1) * pageSize();
        return filtered().slice(start, start + pageSize());
    });

    return {query, page, pageSize, filtered, pageItems, total, pageCount, currentPage};
};
