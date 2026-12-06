import {ChangeDetectionStrategy, Component, computed, inject, OnInit} from '@angular/core';

import {AuthService} from '../../core/services/auth.service';
import {RecipeCatalogService} from '../../core/services/recipe-catalog.service';
import {IRecipe} from '../../core/models/recipe.model';
import {PageHeaderComponent} from '../../shared/components/page-header/page-header.component';
import {StatCardComponent} from '../../shared/components/stat-card/stat-card.component';
import {RecipeCardComponent} from '../../shared/components/recipe-card/recipe-card.component';
import {EmptyStateComponent} from '../../shared/components/empty-state/empty-state.component';
import {firstName, greetingFor} from '../../shared/utils/text-util';
import {RecipeActionsService} from '../recipes/recipe/recipe-actions.service';

const timeOf = (recipe: IRecipe): number =>
    new Date(recipe.updatedAt ?? recipe.createdAt ?? 0).getTime() || 0;

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [PageHeaderComponent, StatCardComponent, RecipeCardComponent, EmptyStateComponent],
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {
    readonly authService = inject(AuthService);
    readonly catalog = inject(RecipeCatalogService);
    private readonly recipeActions = inject(RecipeActionsService);

    readonly placeholders = [1, 2, 3, 4, 5, 6];

    readonly greeting = computed(() => {
        const name = firstName(this.authService.getDisplayName());

        return name ? `${greetingFor()}, ${name}` : greetingFor();
    });

    readonly loading = computed(() => !this.catalog.loaded());
    readonly recipes = computed(() => this.catalog.recipes() ?? []);

    readonly recent = computed(() =>
        [...this.recipes()].sort((a, b) => timeOf(b) - timeOf(a)).slice(0, 6)
    );

    private readonly topCategory = computed(() => {
        const counts = new Map<string, number>();

        for (const recipe of this.recipes()) {
            const name = recipe.category?.name || 'Sem categoria';
            counts.set(name, (counts.get(name) ?? 0) + 1);
        }

        const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));

        return top ? {name: top[0], count: top[1]} : null;
    });

    readonly categoryCount = computed(() =>
        new Set(this.recipes().map(recipe => recipe.category?.id ?? recipe.category?.name).filter(Boolean)).size
    );

    readonly createdThisMonth = computed(() => {
        const now = new Date();

        return this.recipes().filter(recipe => {
            const created = recipe.createdAt ? new Date(recipe.createdAt) : null;

            return created && created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        }).length;
    });

    readonly monthLabel = computed(() => {
        const label = new Intl.DateTimeFormat('pt-BR', {month: 'long', year: 'numeric'}).format(new Date());

        return label.charAt(0).toUpperCase() + label.slice(1);
    });

    readonly biggestCategory = computed(() => {
        const top = this.topCategory();

        return top ? `Maior: ${top.name} (${top.count})` : 'Nenhuma ainda';
    });

    ngOnInit(): void {
        this.catalog.refresh();
    }

    newRecipe(): void {
        this.recipeActions.goToNew();
    }
}
