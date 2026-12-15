import {ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnChanges, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {NgbAccordionModule, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateModule} from '@ngx-translate/core';
import {Subscription} from 'rxjs';

import {ITEMS_PER_PAGE} from '../../../core/constants/pagination.constants';
import {EntityType} from '../../../core/enums/entity-type';
import {IChangeLog} from '../../../core/models/change-log.model';
import {ChangeLogService} from '../../../core/services/change-log.service';
import {ChangeLogDetailModalComponent} from '../change-log-detail-modal/change-log-detail-modal.component';
import {ListPagerComponent} from '../list-pager/list-pager.component';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

@Component({
    selector: 'app-entity-change-log',
    standalone: true,
    imports: [
        CommonModule,
        FontAwesomeModule,
        TranslateModule,
        NgbAccordionModule,
        IconButtonComponent,
        ListPagerComponent
    ],
    templateUrl: './entity-change-log.component.html',
    styleUrls: ['./entity-change-log.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EntityChangeLogComponent implements OnChanges {
    private readonly destroyRef = inject(DestroyRef);
    private readonly changeLogService = inject(ChangeLogService);
    private readonly modalService = inject(NgbModal);

    readonly entityType = input.required<EntityType>();
    readonly entityUuid = input<string | null | undefined>(null);
    readonly collapsed = input(true);

    readonly pageSize = ITEMS_PER_PAGE;
    readonly logs = signal<IChangeLog[]>([]);
    readonly total = signal(0);
    readonly page = signal(1);
    readonly loading = signal(true);
    readonly error = signal(false);

    private request?: Subscription;

    ngOnChanges(): void {
        this.page.set(1);
        this.loading.set(true);
        this.load();
    }

    setPage(page: number): void {
        this.page.set(page);
        this.load();
    }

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

    private load(): void {
        this.request?.unsubscribe();

        const entityUuid = this.entityUuid();

        if (!entityUuid) {
            this.logs.set([]);
            this.total.set(0);
            this.loading.set(false);
            return;
        }

        this.request = this.changeLogService
            .getByEntity(this.entityType(), entityUuid, this.page() - 1, this.pageSize)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: response => {
                    this.logs.set(response.body ?? []);
                    this.total.set(Number(response.headers.get('X-Total-Count')) || 0);
                    this.error.set(false);
                    this.loading.set(false);
                },
                error: () => {
                    this.error.set(true);
                    this.loading.set(false);
                }
            });
    }
}
