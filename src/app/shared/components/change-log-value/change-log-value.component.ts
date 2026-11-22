import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {TranslateModule} from '@ngx-translate/core';

type JsonRecord = Record<string, unknown>;

type ChangeLogValueView =
    | {kind: 'empty'}
    | {kind: 'primitive'; text: string}
    | {kind: 'primitiveList'; items: string[]}
    | {kind: 'record'; entries: {key: string; value: unknown}[]}
    | {kind: 'recordList'; columns: string[]; rows: JsonRecord[]};

const isRecord = (value: unknown): value is JsonRecord =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isEmpty = (value: unknown): boolean =>
    value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

@Component({
    selector: 'app-change-log-value',
    standalone: true,
    imports: [TranslateModule],
    templateUrl: './change-log-value.component.html',
    styleUrls: ['./change-log-value.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeLogValueComponent {
    readonly value = input<unknown>(null);
    readonly variant = input<'before' | 'after' | 'plain'>('plain');

    readonly view = computed<ChangeLogValueView>(() => {
        const value = this.value();

        if (isEmpty(value)) {
            return {kind: 'empty'};
        }

        if (Array.isArray(value)) {
            if (value.every(isRecord)) {
                const columns = [...new Set(value.flatMap(item => Object.keys(item)))];

                return {kind: 'recordList', columns, rows: value};
            }

            return {kind: 'primitiveList', items: value.map(item => this.toText(item))};
        }

        if (isRecord(value)) {
            return {kind: 'record', entries: Object.entries(value).map(([key, entry]) => ({key, value: entry}))};
        }

        return {kind: 'primitive', text: String(value)};
    });

    private toText(value: unknown): string {
        if (isEmpty(value)) {
            return '-';
        }

        return typeof value === 'object' ? JSON.stringify(value) : String(value);
    }
}
