import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute} from '@angular/router';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {TranslateModule} from '@ngx-translate/core';

import {IUnit, Unit} from '../../../core/models/unit.model';
import {UnitsService} from '../../../core/services/units.service';
import {NotificationService} from '../../../core/services/notification.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {EntityAuditAccordionComponent} from '../../../shared/components/entity-audit-accordion/entity-audit-accordion.component';
import {TextInputComponent} from '../../../shared/ui/atoms/text-input/text-input.component';
import {FormFieldComponent} from '../../../shared/ui/molecules/form-field/form-field.component';
import {UnitActionsService} from './unit-actions.service';

@Component({
    selector: 'app-rec-unit-update',
    templateUrl: './unit-update.component.html',
    styles: ['.unit-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        FontAwesomeModule,
        TranslateModule,
        PageHeaderComponent,
        ButtonComponent,
        EntityAuditAccordionComponent,
        FormFieldComponent,
        TextInputComponent
    ]
})
export class UnitUpdateComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly unitActionsService = inject(UnitActionsService);
    private readonly unitsService = inject(UnitsService);
    private readonly notificationService = inject(NotificationService);
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);

    readonly unit = signal<IUnit | null>(null);
    readonly isSaving = signal(false);

    editForm = this.fb.group({
        id: [{value: 0, disabled: true}],
        name: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(50)]],
        showAbbreviation: [false],
        abbreviation: ['', [Validators.maxLength(10)]],
    });

    private readonly formValue = toSignal(this.editForm.valueChanges, {initialValue: this.editForm.getRawValue()});

    readonly preview = computed(() => {
        const value = this.formValue();
        const name = (value.name || 'xícara').toLowerCase();
        const unit = value.showAbbreviation && value.abbreviation ? value.abbreviation : name;

        return `2 ${unit} de açúcar`;
    });

    ngOnInit(): void {
        this.route.data
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(data => {
                const unit = data['unit'] as IUnit;
                this.bindUnit(unit && unit.id ? unit : new Unit());
            });
    }

    cancel(): void {
        this.unitActionsService.goToViewOrList(this.unit()!);
    }

    save(): void {
        const unit = this.unit();

        if (!unit || this.isSaving()) {
            return;
        }

        if (this.editForm.invalid) {
            this.editForm.markAllAsTouched();
            return;
        }

        this.isSaving.set(true);
        this.updateUnit(unit);

        const request = unit.id && unit.id > 0
            ? this.unitsService.update(unit)
            : this.unitsService.create(unit);

        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (res) => this.onSaveSuccess(res),
            error: () => this.onSaveError()
        });
    }

    private bindUnit(unit: IUnit): void {
        this.unit.set(unit);
        this.editForm.patchValue({
            id: unit.id,
            name: unit.name,
            showAbbreviation: unit.showAbbreviation ?? false,
            abbreviation: unit.abbreviation,
        });
    }

    private updateUnit(unit: IUnit): void {
        unit.name = this.editForm.get(['name'])!.value ?? '';
        unit.showAbbreviation = this.editForm.get(['showAbbreviation'])!.value ?? false;
        unit.abbreviation = this.editForm.get(['abbreviation'])!.value ?? '';
    }

    private onSaveSuccess(unit: IUnit): void {
        this.isSaving.set(false);
        this.notificationService.success('Salvo com sucesso');
        this.unitActionsService.goToView(unit);
    }

    private onSaveError(): void {
        this.isSaving.set(false);
        this.notificationService.error('Não foi possível salvar', 'Confira os dados e tente de novo.');
    }
}
