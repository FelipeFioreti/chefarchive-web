import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {Subscription} from 'rxjs';

import {ITEMS_PER_PAGE} from '../../../core/constants/pagination.constants';
import {IRecipe} from '../../../core/models/recipe.model';
import {RecipeService} from '../../../core/services/recipe-service';
import {ViewportService} from '../../../core/services/viewport.service';
import {RecipeActionsService} from './recipe-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {RowActionsComponent} from '../../../shared/components/row-actions/row-actions.component';
import {ListPagerComponent} from '../../../shared/components/list-pager/list-pager.component';
import {EmptyStateComponent} from '../../../shared/components/empty-state/empty-state.component';

const PAGE_SIZES = [10, 20, 50];

@Component({
    selector: 'app-rec-recipe',
    templateUrl: './recipe.component.html',
    styleUrls: ['./recipe.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        FontAwesomeModule,
        PageHeaderComponent,
        ButtonComponent,
        RowActionsComponent,
        ListPagerComponent,
        EmptyStateComponent
    ],
})
export class RecipeComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly recipeService = inject(RecipeService);
    readonly viewport = inject(ViewportService);
    readonly recipeActionsService = inject(RecipeActionsService);

    readonly pageSizes = PAGE_SIZES;
    readonly skeletonRows = [1, 2, 3, 4, 5];
    readonly openMenuId = signal<number | null>(null);

    private readonly params = toSignal(this.route.queryParamMap, {requireSync: true});

    readonly query = computed(() => this.params().get('q')?.trim() ?? '');
    readonly pageSize = computed(() => {
        const value = Number(this.params().get('size'));
        return PAGE_SIZES.includes(value) ? value : ITEMS_PER_PAGE;
    });
    private readonly requestedPage = computed(() => {
        const value = Number(this.params().get('page') ?? 1);
        return Number.isInteger(value) && value > 0 ? value : 1;
    });

    readonly recipes = signal<IRecipe[]>([]);
    readonly total = signal(0);
    readonly loading = signal(true);
    readonly refreshing = signal(false);

    readonly page = this.requestedPage;
    readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));

    readonly totalLabel = computed(() => `${this.total()} ${this.total() === 1 ? 'receita' : 'receitas'}`);

    private request?: Subscription;

    ngOnInit(): void {
        this.route.queryParamMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.load());
    }

    load(): void {
        this.request?.unsubscribe();
        this.refreshing.set(true);

        this.request = this.recipeService
            .getAll({page: this.page() - 1, size: this.pageSize(), name: this.query()})
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: response => {
                    this.recipes.set(response.body ?? []);
                    this.total.set(Number(response.headers.get('X-Total-Count')) || 0);
                    this.loading.set(false);
                    this.refreshing.set(false);

                    if (this.recipes().length === 0 && this.page() > this.pageCount()) {
                        this.setPage(this.pageCount());
                    }
                },
                error: () => {
                    this.loading.set(false);
                    this.refreshing.set(false);
                }
            });
    }

    setPage(page: number): void {
        this.updateParams({page: page === 1 ? null : page});
    }

    setPageSize(size: number): void {
        this.updateParams({size: size === ITEMS_PER_PAGE ? null : size, page: null});
    }

    search(value: string): void {
        this.updateParams({q: value.trim() || null, page: null});
    }

    clearQuery(): void {
        this.updateParams({q: null, page: null});
    }

    delete(recipe: IRecipe): void {
        this.recipeActionsService.delete(recipe, () => this.load());
    }

    newRecipe(): void {
        this.recipeActionsService.goToNew();
    }

    onMenuToggle(id: number | undefined, open: boolean): void {
        this.openMenuId.set(open && id ? id : null);
    }

    private updateParams(queryParams: Record<string, string | number | null>): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams,
            queryParamsHandling: 'merge'
        });
    }
}
