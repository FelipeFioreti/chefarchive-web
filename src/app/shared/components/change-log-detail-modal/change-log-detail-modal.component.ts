import {ChangeDetectionStrategy, Component, inject, Input} from '@angular/core';
import {CommonModule} from '@angular/common';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateModule} from '@ngx-translate/core';

import {ChangeLogChange} from '../../../core/enums/change-log-change';
import {IChangeLog} from '../../../core/models/change-log.model';
import {ChangeLogDiff, diffChangeLogSnapshots} from '../../utils/change-log-diff';
import {ChangeLogValueComponent} from '../change-log-value/change-log-value.component';

@Component({
    selector: 'app-change-log-detail-modal',
    standalone: true,
    imports: [CommonModule, TranslateModule, ChangeLogValueComponent],
    templateUrl: './change-log-detail-modal.component.html',
    styleUrls: ['./change-log-detail-modal.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeLogDetailModalComponent {
    readonly activeModal = inject(NgbActiveModal);

    readonly changeBadgeClass: Record<ChangeLogChange, string> = {
        [ChangeLogChange.CREATE]: 'text-bg-success',
        [ChangeLogChange.UPDATE]: 'text-bg-primary',
        [ChangeLogChange.DELETE]: 'text-bg-danger'
    };

    log: IChangeLog | null = null;
    diffs: ChangeLogDiff[] = [];

    @Input()
    set changeLog(value: IChangeLog | null) {
        this.log = value;
        this.diffs = value ? diffChangeLogSnapshots(value.oldValue, value.newValue) : [];
    }

    close(): void {
        this.activeModal.dismiss('close');
    }
}
