import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {CommonModule} from '@angular/common';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {NgbAccordionModule, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateModule} from '@ngx-translate/core';
import {catchError, map, of, startWith, switchMap} from 'rxjs';

import {EntityType} from '../../../core/enums/entity-type';
import {IChangeLog} from '../../../core/models/change-log.model';
import {ChangeLogService} from '../../../core/services/change-log.service';
import {ChangeLogDetailModalComponent} from '../change-log-detail-modal/change-log-detail-modal.component';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

interface ChangeLogState {
    loading: boolean;
    error: boolean;
    logs: IChangeLog[];
}

const loadingState: ChangeLogState = {loading: true, error: false, logs: []};

@Component({
    selector: 'app-entity-change-log',
    standalone: true,
    imports: [
        CommonModule,
        FontAwesomeModule,
        TranslateModule,
        NgbAccordionModule,
        IconButtonComponent
    ],
    templateUrl: './entity-change-log.component.html',
    styleUrls: ['./entity-change-log.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EntityChangeLogComponent {
    private readonly changeLogService = inject(ChangeLogService);
    private readonly modalService = inject(NgbModal);

    readonly entityType = input.required<EntityType>();
    readonly entityUuid = input<string | null | undefined>(null);
    readonly collapsed = input(true);

    private readonly query = computed(() => ({entityType: this.entityType(), entityUuid: this.entityUuid()}));

    readonly state = toSignal(
        toObservable(this.query).pipe(
            switchMap(({entityType, entityUuid}) => {
                if (!entityUuid) {
                    return of<ChangeLogState>({loading: false, error: false, logs: []});
                }

                return this.changeLogService.getByEntity(entityType, entityUuid).pipe(
                    map((logs): ChangeLogState => ({loading: false, error: false, logs})),
                    catchError(() => of<ChangeLogState>({loading: false, error: true, logs: []})),
                    startWith(loadingState)
                );
            })
        ),
        {initialValue: loadingState}
    );

    readonly sortedLogs = computed(() =>
        [...this.state().logs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );

    openDetails(log: IChangeLog): void {
        const modalRef = this.modalService.open(ChangeLogDetailModalComponent, {
            scrollable: true,
            centered: true,
            fullscreen: 'sm',
            ariaLabelledBy: 'change-log-modal-title',
            windowClass: 'ca-modal ca-modal-lg'
        });

        modalRef.componentInstance.changeLog = log;
    }
}
