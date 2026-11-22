import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {CommonModule} from '@angular/common';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {NgbAccordionModule, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateModule} from '@ngx-translate/core';
import {catchError, map, of, startWith, switchMap} from 'rxjs';

import {ChangeLogChange} from '../../../core/enums/change-log-change';
import {EntityType} from '../../../core/enums/entity-type';
import {IChangeLog} from '../../../core/models/change-log.model';
import {ChangeLogService} from '../../../core/services/change-log.service';
import {ChangeLogDetailModalComponent} from '../change-log-detail-modal/change-log-detail-modal.component';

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
        NgbAccordionModule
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

    readonly changeBadgeClass: Record<ChangeLogChange, string> = {
        [ChangeLogChange.CREATE]: 'text-bg-success',
        [ChangeLogChange.UPDATE]: 'text-bg-primary',
        [ChangeLogChange.DELETE]: 'text-bg-danger'
    };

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

    openDetails(log: IChangeLog): void {
        const modalRef = this.modalService.open(ChangeLogDetailModalComponent, {
            size: 'lg',
            scrollable: true,
            windowClass: 'app-top-modal'
        });

        modalRef.componentInstance.changeLog = log;
    }
}
