import {ChangeDetectionStrategy, Component, EventEmitter, inject, Input, Output, signal} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {NgbActiveModal, NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {IconProp} from '@fortawesome/fontawesome-svg-core';
import {Observable} from 'rxjs';

import {ApiErrorResponse} from '../../../core/models/api-error.model';
import {ButtonComponent} from '../../ui/atoms/button/button.component';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

export type ActionModalTone = 'danger' | 'primary';

export interface ActionModalConfig {
    title: string;
    message: string;
    itemName?: string;
    hint?: string;
    actionLabel: string;
    loadingLabel?: string;
    cancelLabel?: string;
    tone?: ActionModalTone;
    icon?: IconProp;
    actionIcon?: IconProp;
    cancelIcon?: IconProp;
    action?: () => Observable<unknown>;
}

@Component({
    selector: 'app-generic-action-modal',
    standalone: true,
    imports: [FaIconComponent, ButtonComponent, IconButtonComponent],
    templateUrl: './generic-action-modal.component.html',
    styleUrls: ['./generic-action-modal.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GenericActionModalComponent {
    @Input() title = '';
    @Input() message = '';
    @Input() itemName = '';
    @Input() hint = '';
    @Input() actionLabel = '';
    @Input() loadingLabel = '';
    @Input() cancelLabel = 'Cancelar';
    @Input() tone: ActionModalTone = 'danger';
    @Input() icon: IconProp = 'trash-can';
    @Input() actionIcon: IconProp = 'trash-can';
    @Input() cancelIcon: IconProp = 'xmark';
    @Input() action?: () => Observable<unknown>;

    @Output() readonly confirmed = new EventEmitter<void>();

    readonly activeModal = inject(NgbActiveModal);
    readonly busy = signal(false);
    readonly errorMessage = signal('');

    static open(modalService: NgbModal, config: ActionModalConfig): NgbModalRef {
        const modalRef = modalService.open(GenericActionModalComponent, {
            backdrop: 'static',
            centered: true,
            fullscreen: 'sm',
            role: 'alertdialog',
            ariaLabelledBy: 'action-modal-title',
            ariaDescribedBy: 'action-modal-message',
            windowClass: 'ca-modal'
        });

        Object.assign(modalRef.componentInstance, {
            cancelLabel: 'Cancelar',
            tone: 'danger',
            icon: 'trash-can',
            actionIcon: config.icon ?? 'trash-can',
            cancelIcon: 'xmark',
            ...config
        });

        return modalRef;
    }

    cancel(): void {
        if (!this.busy()) {
            this.activeModal.dismiss('cancel');
        }
    }

    confirm(): void {
        if (!this.action) {
            this.confirmed.emit();
            this.activeModal.close(true);
            return;
        }

        this.busy.set(true);
        this.errorMessage.set('');

        this.action().subscribe({
            next: (result) => {
                this.busy.set(false);
                this.activeModal.close(result ?? true);
            },
            error: (error: unknown) => {
                this.busy.set(false);
                this.errorMessage.set(this.extractMessage(error));
            }
        });
    }

    private extractMessage(error: unknown): string {
        if (error instanceof HttpErrorResponse) {
            const payload = error.error as ApiErrorResponse | string | null;

            if (typeof payload === 'string' && payload.trim()) {
                return payload;
            }

            if (payload && typeof payload === 'object' && payload.message) {
                return payload.message;
            }

            if (error.status === 0) {
                return 'Não foi possível se conectar com a API. Verifique sua conexão e tente de novo.';
            }
        }

        return 'Não foi possível concluir a operação. Tente de novo.';
    }
}
