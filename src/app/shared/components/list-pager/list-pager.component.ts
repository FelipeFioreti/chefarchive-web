import {ChangeDetectionStrategy, Component, computed, inject, input, output} from '@angular/core';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';

import {ViewportService} from '../../../core/services/viewport.service';

type PageToken = number | 'gap';

@Component({
    selector: 'app-list-pager',
    standalone: true,
    imports: [FaIconComponent],
    templateUrl: './list-pager.component.html',
    styleUrls: ['./list-pager.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListPagerComponent {
    readonly viewport = inject(ViewportService);

    readonly page = input.required<number>();
    readonly pageSize = input.required<number>();
    readonly total = input.required<number>();
    readonly pageSizeOptions = input<readonly number[]>([10, 20, 50]);

    readonly pageChange = output<number>();
    readonly pageSizeChange = output<number>();

    readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
    readonly start = computed(() => this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1);
    readonly end = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

    readonly pages = computed<PageToken[]>(() => {
        const count = this.pageCount();
        const current = this.page();
        const max = 5;

        if (count <= max) {
            return Array.from({length: count}, (_, index) => index + 1);
        }

        let first = Math.max(1, current - 2);
        const last = Math.min(count, first + max - 1);
        first = Math.max(1, last - max + 1);

        const tokens: PageToken[] = [];

        if (first > 1) {
            tokens.push(1);
            if (first > 2) {
                tokens.push('gap');
            }
        }

        for (let page = first; page <= last; page++) {
            if (!tokens.includes(page)) {
                tokens.push(page);
            }
        }

        if (last < count) {
            if (last < count - 1) {
                tokens.push('gap');
            }
            tokens.push(count);
        }

        return tokens;
    });

    go(page: number): void {
        const target = Math.min(Math.max(1, page), this.pageCount());

        if (target !== this.page()) {
            this.pageChange.emit(target);
        }
    }

    changeSize(value: string): void {
        this.pageSizeChange.emit(Number(value));
    }
}
