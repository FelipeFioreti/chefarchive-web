import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

import {IUnit} from '../../../core/models/unit.model';
import {NotificationService} from '../../../core/services/notification.service';
import {UnitsService} from '../../../core/services/units.service';
import {GenericActionModalComponent} from '../../../shared/components/generic-action-modal/generic-action-modal.component';

@Injectable({providedIn: 'root'})
export class UnitActionsService {
    private readonly unitsService = inject(UnitsService);
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly modalService = inject(NgbModal);

    delete(unit: IUnit, successCallback?: () => void): void {
        const modalRef = GenericActionModalComponent.open(this.modalService, {
            title: 'Excluir unidade?',
            message: 'A unidade',
            itemName: unit.name || 'sem nome',
            hint: 'deixará de aparecer nos cadastros. Esta ação não pode ser desfeita.',
            actionLabel: 'Excluir unidade',
            loadingLabel: 'Excluindo…',
            action: () => this.unitsService.delete(unit.id!)
        });

        modalRef.closed.subscribe(() => {
            this.notificationService.success('Unidade excluída', `“${unit.name}” foi removida.`);
            successCallback?.();
        });
    }

    goToList(): void {
        this.router.navigate(['/app/units']);
    }

    goToView(unit: IUnit): void {
        this.router.navigate(['/app/units', unit.id!, 'view']);
    }

    goToViewOrList(unit?: IUnit): void {
        unit && unit.id ? this.goToView(unit) : this.goToList();
    }

    goToNew(): void {
        this.router.navigate(['/app/units/new']);
    }

    goToEdit(unit: IUnit): void {
        this.router.navigate(['/app/units', unit.id!, 'edit']);
    }
}
