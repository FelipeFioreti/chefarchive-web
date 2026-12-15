import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

import {ICategory} from '../../../core/models/category.model';
import {CategoriesService} from '../../../core/services/categories.service';
import {NotificationService} from '../../../core/services/notification.service';
import {RecipeCatalogService} from '../../../core/services/recipe-catalog.service';
import {GenericActionModalComponent} from '../../../shared/components/generic-action-modal/generic-action-modal.component';

@Injectable({providedIn: 'root'})
export class CategoryActionsService {
    private readonly categoriesService = inject(CategoriesService);
    private readonly catalog = inject(RecipeCatalogService);
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly modalService = inject(NgbModal);

    delete(category: ICategory, successCallback?: () => void): void {
        const modalRef = GenericActionModalComponent.open(this.modalService, {
            title: 'Excluir categoria?',
            message: 'A categoria',
            itemName: category.name || 'sem nome',
            hint: 'deixará de aparecer nos cadastros. Esta ação não pode ser desfeita.',
            actionLabel: 'Excluir categoria',
            loadingLabel: 'Excluindo…',
            action: () => this.categoriesService.delete(category.id!)
        });

        modalRef.closed.subscribe(() => {
            this.catalog.invalidate();
            this.notificationService.success('Categoria excluída', `“${category.name}” foi removida.`);
            successCallback?.();
        });
    }

    goToList(): void {
        this.router.navigate(['/app/categories']);
    }

    goToView(category: ICategory): void {
        this.router.navigate(['/app/categories', category.id!, 'view']);
    }

    goToViewOrList(category?: ICategory | null): void {
        category && category.id ? this.goToView(category) : this.goToList();
    }

    goToNew(): void {
        this.router.navigate(['/app/categories/new']);
    }

    goToEdit(category: ICategory): void {
        this.router.navigate(['/app/categories', category.id!, 'edit']);
    }
}
