import {booleanAttribute, ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';

import {IRecipe} from '../../../core/models/recipe.model';
import {initialOf, relativeTime} from '../../utils/text-util';

@Component({
    selector: 'app-recipe-card',
    standalone: true,
    imports: [RouterLink, FaIconComponent],
    templateUrl: './recipe-card.component.html',
    styleUrls: ['./recipe-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecipeCardComponent {
    readonly recipe = input<IRecipe | null>(null);
    readonly loading = input(false, {transform: booleanAttribute});

    readonly initial = computed(() => initialOf(this.recipe()?.name));
    readonly updated = computed(() => relativeTime(this.recipe()?.updatedAt ?? this.recipe()?.createdAt));
    readonly ingredientCount = computed(() => this.recipe()?.ingredients?.length ?? 0);
    readonly stepCount = computed(() => this.recipe()?.steps?.length ?? 0);
}
