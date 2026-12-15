import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {catchError, finalize, map, of} from 'rxjs';

import {IUnit} from '../../../core/models/unit.model';
import {UnitsService} from '../../../core/services/units.service';
import {ViewportService} from '../../../core/services/viewport.service';
import {UnitActionsService} from './unit-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {RowActionsComponent} from '../../../shared/components/row-actions/row-actions.component';
import {ListPagerComponent} from '../../../shared/components/list-pager/list-pager.component';
import {EmptyStateComponent} from '../../../shared/components/empty-state/empty-state.component';
import {BoolIconComponent} from '../../../shared/ui/atoms/boolean-icon/bool-icon.component';
import {createLocalList} from '../../../shared/utils/local-list';

const LIST_MAX_SIZE = 1000;

@Component({
    selector: 'app-rec-unit',
    templateUrl: './unit.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        FontAwesomeModule,
        PageHeaderComponent,
        ButtonComponent,
        RowActionsComponent,
        ListPagerComponent,
        EmptyStateComponent,
        BoolIconComponent
    ],
})
export class UnitComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly unitsService = inject(UnitsService);
    readonly unitActionsService = inject(UnitActionsService);
    readonly viewport = inject(ViewportService);

    readonly units = signal<IUnit[]>([]);
    readonly loading = signal(true);
    readonly skeletonRows = [1, 2, 3, 4, 5];
    readonly openMenuId = signal<number | null>(null);
    readonly list = createLocalList(this.units, unit => [unit.name, unit.abbreviation]);

    ngOnInit(): void {
        this.loadAll();
    }

    setQuery(value: string): void {
        this.list.query.set(value);
        this.list.page.set(1);
    }

    setPageSize(size: number): void {
        this.list.pageSize.set(size);
        this.list.page.set(1);
    }

    delete(unit: IUnit): void {
        this.unitActionsService.delete(unit, () => this.loadAll());
    }

    onMenuToggle(id: number | undefined, open: boolean): void {
        this.openMenuId.set(open && id ? id : null);
    }

    private loadAll(): void {
        this.unitsService
            .getAllPaged({page: 0, size: LIST_MAX_SIZE})
            .pipe(
                map(response => response.body ?? []),
                catchError(() => of([] as IUnit[])),
                finalize(() => this.loading.set(false)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(units => this.units.set(
                [...units].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'pt-BR'))
            ));
    }
}
