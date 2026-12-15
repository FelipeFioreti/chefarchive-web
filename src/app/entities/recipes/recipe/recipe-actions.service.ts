import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

import {RecipeService} from '../../../core/services/recipe-service';
import {IRecipe} from '../../../core/models/recipe.model';
import {NotificationService} from '../../../core/services/notification.service';
import {RecipeCatalogService} from '../../../core/services/recipe-catalog.service';
import {GenericActionModalComponent} from '../../../shared/components/generic-action-modal/generic-action-modal.component';

@Injectable({providedIn: 'root'})
export class RecipeActionsService {
    private readonly recipeService = inject(RecipeService);
    private readonly catalog = inject(RecipeCatalogService);
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly modalService = inject(NgbModal);

    delete(recipe: IRecipe, successCallback?: () => void): void {
        const modalRef = GenericActionModalComponent.open(this.modalService, {
            title: 'Excluir receita?',
            message: 'A receita',
            itemName: recipe.name || 'sem nome',
            hint: 'será removida do seu arquivo. Esta ação não pode ser desfeita.',
            actionLabel: 'Excluir receita',
            loadingLabel: 'Excluindo…',
            action: () => this.recipeService.delete(recipe.id!)
        });

        modalRef.closed.subscribe(() => {
            this.catalog.removeLocally(recipe.id!);
            this.catalog.invalidate();
            this.notificationService.success('Receita excluída', `“${recipe.name}” saiu do seu arquivo.`);
            successCallback?.();
        });
    }

    goToList(): void {
        this.router.navigate(['/app/recipes']);
    }

    goToView(recipe: IRecipe): void {
        this.router.navigate(['/app/recipes', recipe.id!, 'view']);
    }

    goToViewOrList(recipe?: IRecipe | null): void {
        recipe && recipe.id ? this.goToView(recipe) : this.goToList();
    }

    goToNew(): void {
        this.router.navigate(['/app/recipes/new']);
    }

    goToEdit(recipe: IRecipe): void {
        this.router.navigate(['/app/recipes', recipe.id!, 'edit']);
    }
}
