import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {catchError, finalize, map, of} from 'rxjs';

import {ICategory} from '../../../core/models/category.model';
import {CategoriesService} from '../../../core/services/categories.service';
import {ViewportService} from '../../../core/services/viewport.service';
import {CategoryActionsService} from './category-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {RowActionsComponent} from '../../../shared/components/row-actions/row-actions.component';
import {ListPagerComponent} from '../../../shared/components/list-pager/list-pager.component';
import {EmptyStateComponent} from '../../../shared/components/empty-state/empty-state.component';
import {createLocalList} from '../../../shared/utils/local-list';

const LIST_MAX_SIZE = 1000;

@Component({
    selector: 'app-rec-category',
    templateUrl: './category.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        RouterLink,
        FontAwesomeModule,
        PageHeaderComponent,
        ButtonComponent,
        RowActionsComponent,
        ListPagerComponent,
        EmptyStateComponent
    ],
})
export class CategoryComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly categoriesService = inject(CategoriesService);
    readonly categoryActionsService = inject(CategoryActionsService);
    readonly viewport = inject(ViewportService);

    readonly categories = signal<ICategory[]>([]);
    readonly loading = signal(true);
    readonly skeletonRows = [1, 2, 3, 4, 5];
    readonly openMenuId = signal<number | null>(null);
    readonly list = createLocalList(this.categories, category => [category.name]);

    ngOnInit(): void {
        this.loadAll();
    }

    setQuery(value: string): void {
        this.list.query.set(value);
        this.list.page.set(1);
    }

    setPageSize(size: number): void {
        this.list.pageSize.set(size);
        this.list.page.set(1);
    }

    delete(category: ICategory): void {
        this.categoryActionsService.delete(category, () => this.loadAll());
    }

    onMenuToggle(id: number | undefined, open: boolean): void {
        this.openMenuId.set(open && id ? id : null);
    }

    private loadAll(): void {
        this.categoriesService
            .getAllPaged({page: 0, size: LIST_MAX_SIZE})
            .pipe(
                map(response => response.body ?? []),
                catchError(() => of([] as ICategory[])),
                finalize(() => this.loading.set(false)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(categories => this.categories.set(
                [...categories].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'pt-BR'))
            ));
    }
}
