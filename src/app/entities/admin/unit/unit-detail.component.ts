import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {TranslateModule} from '@ngx-translate/core';

import {IUnit, Unit} from '../../../core/models/unit.model';
import {AuthService} from '../../../core/services/auth.service';
import {UnitActionsService} from './unit-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {EntityAuditAccordionComponent} from '../../../shared/components/entity-audit-accordion/entity-audit-accordion.component';
import {EntityChangeLogComponent} from '../../../shared/components/entity-change-log/entity-change-log.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {BoolIconComponent} from '../../../shared/ui/atoms/boolean-icon/bool-icon.component';

@Component({
    selector: 'app-unit-detail',
    templateUrl: './unit-detail.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        RouterLink,
        FontAwesomeModule,
        TranslateModule,
        PageHeaderComponent,
        EntityAuditAccordionComponent,
        BoolIconComponent,
        EntityChangeLogComponent,
        ButtonComponent
    ]
})
export class UnitDetailComponent implements OnInit {
    readonly authService = inject(AuthService);
    readonly entityType = Unit.TYPE;

    readonly unit = signal<IUnit | null>(null);

    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly unitActionsService = inject(UnitActionsService);

    ngOnInit(): void {
        this.route.data
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({unit}) => this.unit.set(unit));
    }

    delete(unit: IUnit): void {
        this.unitActionsService.delete(unit, () => this.unitActionsService.goToList());
    }
}
