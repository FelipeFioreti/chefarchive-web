import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {TranslateModule} from '@ngx-translate/core';

import {IRecipe, Recipe} from '../../../core/models/recipe.model';
import {IIngredient} from '../../../core/models/ingredient.model';
import {AuthService} from '../../../core/services/auth.service';
import {RecipeActionsService} from './recipe-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {EntityAuditAccordionComponent} from '../../../shared/components/entity-audit-accordion/entity-audit-accordion.component';
import {EntityChangeLogComponent} from '../../../shared/components/entity-change-log/entity-change-log.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {formatQuantity, initialOf} from '../../../shared/utils/text-util';

interface IngredientView {
    key: string;
    name: string;
    quantity: string;
    label: string;
}

@Component({
    selector: 'app-recipe-detail',
    templateUrl: './recipe-detail.component.html',
    styleUrls: ['./recipe-detail.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        RouterLink,
        FontAwesomeModule,
        TranslateModule,
        PageHeaderComponent,
        EntityAuditAccordionComponent,
        EntityChangeLogComponent,
        ButtonComponent
    ]
})
export class RecipeDetailComponent implements OnInit {
    readonly entityType = Recipe.TYPE;

    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);
    readonly recipeActionsService = inject(RecipeActionsService);

    readonly recipe = signal<IRecipe | null>(null);
    readonly isAdmin = signal<boolean>(this.authService.isAdmin());
    readonly checked = signal<ReadonlySet<string>>(new Set());

    readonly initial = computed(() => initialOf(this.recipe()?.name));

    readonly ingredients = computed<IngredientView[]>(() =>
        (this.recipe()?.ingredients ?? []).map((ingredient, index) => {
            const quantity = this.quantityLabel(ingredient);

            return {
                key: String(ingredient.id ?? `i${index}`),
                name: ingredient.name ?? '',
                quantity,
                label: [quantity, ingredient.name].filter(Boolean).join(' de ')
            };
        })
    );

    readonly steps = computed(() =>
        [...(this.recipe()?.steps ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    );

    readonly doneCount = computed(() => this.ingredients().filter(item => this.checked().has(item.key)).length);
    readonly progress = computed(() => {
        const total = this.ingredients().length;
        return total ? `${Math.round((this.doneCount() / total) * 100)}%` : '0%';
    });

    readonly breadcrumbs = computed(() => [
        {label: 'Início', link: '/app/home'},
        {label: 'Receitas', link: '/app/recipes'},
        {label: this.recipe()?.name || 'Receita'}
    ]);

    ngOnInit(): void {
        this.route.data
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({recipe}) => {
                this.recipe.set(recipe);
                this.checked.set(this.readChecked(recipe));
            });
    }

    toggle(key: string, value: boolean): void {
        this.checked.update(set => {
            const next = new Set(set);
            value ? next.add(key) : next.delete(key);
            return next;
        });
        this.saveChecked();
    }

    resetChecked(): void {
        this.checked.set(new Set());
        this.saveChecked();
    }

    delete(): void {
        const recipe = this.recipe();

        if (recipe) {
            this.recipeActionsService.delete(recipe, () => this.recipeActionsService.goToList());
        }
    }

    private quantityLabel(ingredient: IIngredient): string {
        const quantity = formatQuantity(ingredient.quantity);
        const unit = ingredient.unit?.showAbbreviation ? ingredient.unit.abbreviation : '';

        return [quantity, unit].filter(Boolean).join(' ');
    }

    private storageKey(recipe: IRecipe | null): string | null {
        return recipe?.id ? `ca.ingredients.${recipe.id}` : null;
    }

    private readChecked(recipe: IRecipe | null): Set<string> {
        const key = this.storageKey(recipe);

        try {
            const raw = key ? sessionStorage.getItem(key) : null;
            const parsed = raw ? JSON.parse(raw) : [];

            return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
        } catch {
            return new Set();
        }
    }

    private saveChecked(): void {
        const key = this.storageKey(this.recipe());

        if (!key) {
            return;
        }

        try {
            sessionStorage.setItem(key, JSON.stringify([...this.checked()]));
        } catch {
        }
    }
}
