import {ChangeLogSnapshot} from '../../core/models/change-log.model';

export interface ChangeLogDiff {
    field: string;
    before: unknown;
    after: unknown;
}

type JsonRecord = Record<string, unknown>;

export const diffChangeLogSnapshots = (
    oldValue: ChangeLogSnapshot | null,
    newValue: ChangeLogSnapshot | null
): ChangeLogDiff[] => {
    const diffs: ChangeLogDiff[] = [];

    collectDiffs('', oldValue ?? {}, newValue ?? {}, diffs);

    return diffs;
};

const collectDiffs = (path: string, before: unknown, after: unknown, diffs: ChangeLogDiff[]): void => {
    if (isRecord(before) && isRecord(after)) {
        const keys = new Set([...Object.keys(before), ...Object.keys(after)]);

        keys.forEach(key => collectDiffs(joinPath(path, key), before[key], after[key], diffs));
        return;
    }

    const beforeItems = toItemsById(before, after);
    const afterItems = toItemsById(after, before);

    if (beforeItems && afterItems) {
        const ids = new Set([...beforeItems.keys(), ...afterItems.keys()]);

        ids.forEach(id => {
            const itemPath = `${path}[${id}]`;
            const beforeItem = beforeItems.get(id);
            const afterItem = afterItems.get(id);

            if (beforeItem && afterItem) {
                collectDiffs(itemPath, beforeItem, afterItem, diffs);
            } else {
                diffs.push({field: itemPath, before: beforeItem ?? null, after: afterItem ?? null});
            }
        });
        return;
    }

    if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) {
        diffs.push({field: path, before: before ?? null, after: after ?? null});
    }
};

const toItemsById = (value: unknown, other: unknown): Map<unknown, JsonRecord> | null => {
    const items = value === null || value === undefined ? (Array.isArray(other) ? [] : null) : value;

    if (!Array.isArray(items) || !items.every(item => isRecord(item) && 'Id' in item)) {
        return null;
    }

    return new Map(items.map(item => [(item as JsonRecord)['Id'], item as JsonRecord]));
};

const isRecord = (value: unknown): value is JsonRecord =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const joinPath = (path: string, key: string): string => (path ? `${path}.${key}` : key);
