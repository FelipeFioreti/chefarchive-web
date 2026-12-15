import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    OnInit,
    signal,
    viewChild
} from '@angular/core';
import {AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {NgTemplateOutlet} from '@angular/common';
import {ActivatedRoute} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {catchError} from 'rxjs/operators';
import {Observable, of} from 'rxjs';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {TranslateModule} from '@ngx-translate/core';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

import {RecipeActionsService} from './recipe-actions.service';
import {RecipeService} from '../../../core/services/recipe-service';
import {CategoriesService} from '../../../core/services/categories.service';
import {UnitsService} from '../../../core/services/units.service';
import {NotificationService} from '../../../core/services/notification.service';
import {RecipeCatalogService} from '../../../core/services/recipe-catalog.service';
import {ViewportService} from '../../../core/services/viewport.service';
import {AuthService} from '../../../core/services/auth.service';
import {IRecipe, Recipe} from '../../../core/models/recipe.model';
import {ICategory} from '../../../core/models/category.model';
import {IUnit} from '../../../core/models/unit.model';
import {IIngredient} from '../../../core/models/ingredient.model';
import {IStep} from '../../../core/models/step.model';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';
import {IconButtonComponent} from '../../../shared/ui/atoms/icon-button/icon-button.component';
import {EntityAuditAccordionComponent} from '../../../shared/components/entity-audit-accordion/entity-audit-accordion.component';
import {GenericActionModalComponent} from '../../../shared/components/generic-action-modal/generic-action-modal.component';
import {NumberInputComponent} from '../../../shared/ui/atoms/number-input/number-input.component';
import {SelectComponent} from '../../../shared/ui/atoms/select/select.component';
import {SelectOptionDirective} from '../../../shared/ui/atoms/select/select-option.directive';
import {TextInputComponent} from '../../../shared/ui/atoms/text-input/text-input.component';
import {TextareaComponent} from '../../../shared/ui/atoms/textarea/textarea.component';
import {FormFieldComponent} from '../../../shared/ui/molecules/form-field/form-field.component';

interface FormIssue {
    id: string;
    label: string;
    section: 'info' | 'ingredients' | 'steps';
}

type SectionKey = FormIssue['section'];

@Component({
    selector: 'app-rec-recipe-update',
    templateUrl: './recipe-update.component.html',
    styleUrls: ['./recipe-update.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        NgTemplateOutlet,
        FontAwesomeModule,
        TranslateModule,
        PageHeaderComponent,
        ButtonComponent,
        IconButtonComponent,
        EntityAuditAccordionComponent,
        NumberInputComponent,
        SelectComponent,
        SelectOptionDirective,
        FormFieldComponent,
        TextInputComponent,
        TextareaComponent
    ]
})
export class RecipeUpdateComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly recipeActionsService = inject(RecipeActionsService);
    private readonly recipeService = inject(RecipeService);
    private readonly categoriesService = inject(CategoriesService);
    private readonly unitsService = inject(UnitsService);
    private readonly notificationService = inject(NotificationService);
    private readonly catalog = inject(RecipeCatalogService);
    private readonly modalService = inject(NgbModal);
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly cdr = inject(ChangeDetectorRef);
    readonly viewport = inject(ViewportService);

    private readonly summary = viewChild<ElementRef<HTMLElement>>('errorSummary');

    readonly recipe = signal<IRecipe | null>(null);
    readonly categories = signal<ICategory[]>([]);
    readonly units = signal<IUnit[]>([]);
    readonly isAdmin = signal<boolean>(this.authService.isAdmin());
    readonly isSaving = signal(false);
    readonly submitted = signal(false);
    readonly draggedStepIndex = signal<number | null>(null);
    readonly announcement = signal('');
    private activeStepPointerId: number | null = null;
    private saved = false;

    editForm = this.fb.group({
        id: [{value: 0, disabled: true}],
        name: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(255)]],
        description: ['', [Validators.maxLength(2000)]],
        category: this.fb.control<ICategory | null>(null, [Validators.required]),
        ingredients: this.fb.array<FormGroup>([]),
        steps: this.fb.array<FormGroup>([]),
    });

    readonly isEdit = computed(() => !!this.recipe()?.id);
    readonly pageTitle = computed(() => this.isEdit() ? 'Editar receita' : 'Nova receita');
    readonly breadcrumbs = computed(() => {
        const recipe = this.recipe();
        const crumbs: { label: string; link?: unknown[] | string }[] = [
            {label: 'Início', link: '/app/home'},
            {label: 'Receitas', link: '/app/recipes'}
        ];

        if (recipe?.id) {
            crumbs.push({label: recipe.name || 'Receita', link: ['/app/recipes', recipe.id, 'view']});
            crumbs.push({label: 'Editar'});
        } else {
            crumbs.push({label: 'Nova receita'});
        }

        return crumbs;
    });

    get ingredients(): FormArray<FormGroup> {
        return this.editForm.controls.ingredients;
    }

    get steps(): FormArray<FormGroup> {
        return this.editForm.controls.steps;
    }

    ngOnInit(): void {
        this.loadCategories();
        this.loadUnits();

        this.route.data
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(data => {
                const recipe = data['recipe'] as IRecipe;
                this.bindRecipe(recipe && recipe.id ? recipe : new Recipe());
            });
    }

    canLeave(): boolean | Observable<boolean> {
        if (this.saved || !this.editForm.dirty) {
            return true;
        }

        const modalRef = GenericActionModalComponent.open(this.modalService, {
            title: 'Descartar alterações?',
            message: 'Você tem alterações que ainda não foram salvas. Se sair agora, elas serão perdidas.',
            actionLabel: 'Descartar e sair',
            cancelLabel: 'Continuar editando',
            icon: 'triangle-exclamation',
            actionIcon: 'right-from-bracket',
            cancelIcon: 'pen'
        });

        return new Observable<boolean>(subscriber => {
            const closed = modalRef.closed.subscribe(() => {
                subscriber.next(true);
                subscriber.complete();
            });
            const dismissed = modalRef.dismissed.subscribe(() => {
                subscriber.next(false);
                subscriber.complete();
            });

            return () => {
                closed.unsubscribe();
                dismissed.unsubscribe();
            };
        });
    }

    cancel(): void {
        this.recipeActionsService.goToViewOrList(this.recipe());
    }

    save(): void {
        const recipe = this.recipe();

        if (!recipe || this.isSaving()) {
            return;
        }

        this.submitted.set(true);

        if (this.editForm.invalid) {
            this.editForm.markAllAsTouched();
            this.cdr.markForCheck();
            setTimeout(() => this.focusSummary());
            return;
        }

        this.isSaving.set(true);
        this.updateRecipe(recipe);

        const request = recipe.id
            ? this.recipeService.update(recipe)
            : this.recipeService.create(recipe);

        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (res) => this.onSaveSuccess(res.body!),
            error: () => this.onSaveError()
        });
    }

    issues(): FormIssue[] {
        const issues: FormIssue[] = [];
        const controls = this.editForm.controls;

        if (controls.name.invalid) {
            issues.push({id: 'recipe-name', label: 'Nome da receita', section: 'info'});
        }

        if (controls.category.invalid) {
            issues.push({id: 'recipe-category', label: 'Categoria', section: 'info'});
        }

        if (controls.description.invalid) {
            issues.push({id: 'recipe-description', label: 'Descrição', section: 'info'});
        }

        this.ingredients.controls.forEach((group, index) => {
            const rawName = group.get('name')?.value;
            const name = rawName ? `“${rawName}”` : `${index + 1}`;

            if (group.get('name')?.invalid) {
                issues.push({id: `ing-name-${index}`, label: `Nome do ingrediente ${index + 1}`, section: 'ingredients'});
            }
            if (group.get('quantity')?.invalid) {
                issues.push({id: `ing-qty-${index}`, label: `Quantidade do ingrediente ${name}`, section: 'ingredients'});
            }
            if (group.get('unit')?.invalid) {
                issues.push({id: `ing-unit-${index}`, label: `Unidade do ingrediente ${name}`, section: 'ingredients'});
            }
        });

        this.steps.controls.forEach((group, index) => {
            if (group.invalid) {
                issues.push({id: `step-${index}`, label: `Descrição do passo ${index + 1}`, section: 'steps'});
            }
        });

        return issues;
    }

    sectionHasIssue(section: SectionKey): boolean {
        return this.issues().some(issue => issue.section === section);
    }

    isTouchedInvalid(control: AbstractControl | null): boolean {
        return !!control && control.invalid && control.touched;
    }

    focusField(event: Event, id: string): void {
        event.preventDefault();
        const element = this.host.nativeElement.querySelector<HTMLElement>(`#${CSS.escape(id)}`);

        element?.scrollIntoView({behavior: this.scrollBehavior(), block: 'center'});
        element?.focus({preventScroll: true});
    }

    goToSection(event: Event, id: string): void {
        event.preventDefault();
        this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)
            ?.scrollIntoView({behavior: this.scrollBehavior(), block: 'start'});
    }

    addIngredient(ingredient: IIngredient = {}, focus = true): void {
        this.ingredients.push(this.createIngredient(ingredient));

        if (focus) {
            this.editForm.markAsDirty();
            this.focusLater(`ing-name-${this.ingredients.length - 1}`);
        }
    }

    removeIngredient(index: number): void {
        const group = this.ingredients.at(index);
        const value = group.getRawValue();
        const filled = !!(value.name || value.quantity || value.unit);

        this.ingredients.removeAt(index);
        this.editForm.markAsDirty();

        if (filled) {
            this.offerUndo(`Ingrediente “${value.name || index + 1}” removido`, () => {
                this.ingredients.insert(Math.min(index, this.ingredients.length), group);
                this.cdr.markForCheck();
            });
        }
    }

    addStep(step: IStep = {}, focus = true): void {
        this.steps.push(this.createStep(step));

        if (focus) {
            this.editForm.markAsDirty();
            this.focusLater(`step-${this.steps.length - 1}`);
        }
    }

    removeStep(index: number): void {
        const group = this.steps.at(index);
        const filled = !!group.get('description')?.value;

        this.steps.removeAt(index);
        this.normalizeStepPositions();
        this.editForm.markAsDirty();

        if (filled) {
            this.offerUndo(`Passo ${index + 1} removido`, () => {
                this.steps.insert(Math.min(index, this.steps.length), group);
                this.normalizeStepPositions();
                this.cdr.markForCheck();
            });
        }
    }

    moveStepBy(index: number, delta: number): void {
        const target = index + delta;

        if (target < 0 || target >= this.steps.length) {
            return;
        }

        this.moveStep(index, target);
        this.announcement.set(`Passo movido para a posição ${target + 1} de ${this.steps.length}.`);
        this.focusLater(`step-move-${delta < 0 ? 'up' : 'down'}-${target}`, `step-${target}`);
    }

    startStepDrag(index: number, event: PointerEvent): void {
        if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) {
            return;
        }

        event.preventDefault();
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        this.activeStepPointerId = event.pointerId;
        this.draggedStepIndex.set(index);
    }

    moveStepDrag(event: PointerEvent): void {
        if (this.activeStepPointerId !== event.pointerId) {
            return;
        }

        event.preventDefault();
        const sourceIndex = this.draggedStepIndex();
        const target = document.elementFromPoint(event.clientX, event.clientY)
            ?.closest<HTMLElement>('[data-step-index]');
        const targetIndex = Number(target?.dataset['stepIndex']);

        if (sourceIndex === null || !Number.isInteger(targetIndex) || sourceIndex === targetIndex) {
            return;
        }

        this.moveStep(sourceIndex, targetIndex);
        this.draggedStepIndex.set(targetIndex);
    }

    endStepDrag(event?: PointerEvent): void {
        if (event && this.activeStepPointerId !== event.pointerId) {
            return;
        }

        const handle = event?.currentTarget as HTMLElement | null;
        if (event && handle?.hasPointerCapture(event.pointerId)) {
            handle.releasePointerCapture(event.pointerId);
        }

        const index = this.draggedStepIndex();
        if (index !== null) {
            this.announcement.set(`Passo solto na posição ${index + 1} de ${this.steps.length}.`);
        }

        this.activeStepPointerId = null;
        this.draggedStepIndex.set(null);
    }

    private loadCategories(): void {
        this.categoriesService.getAll()
            .pipe(catchError(() => of([])), takeUntilDestroyed(this.destroyRef))
            .subscribe(categories => this.categories.set(categories));
    }

    private loadUnits(): void {
        this.unitsService.getAll()
            .pipe(catchError(() => of([])), takeUntilDestroyed(this.destroyRef))
            .subscribe(res => this.units.set(res || []));
    }

    private bindRecipe(recipe: IRecipe): void {
        this.recipe.set(recipe);
        this.updateForm(recipe);
    }

    private updateForm(recipe: IRecipe): void {
        this.editForm.patchValue({
            id: recipe.id,
            name: recipe.name,
            description: recipe.description,
            category: recipe.category
        });

        this.ingredients.clear();
        (recipe.ingredients || []).forEach(ingredient => this.addIngredient(ingredient, false));
        this.steps.clear();
        [...(recipe.steps || [])]
            .sort((a, b) => (a.position || 0) - (b.position || 0))
            .forEach(step => this.addStep(step, false));

        this.editForm.markAsPristine();
    }

    private updateRecipe(recipe: IRecipe): void {
        const value = this.editForm.getRawValue();

        recipe.name = value.name?.trim() ?? '';
        recipe.description = value.description ?? '';
        recipe.category = value.category ?? undefined;
        recipe.categoryId = recipe.category?.id;
        recipe.ingredients = this.ingredients.getRawValue().map((ingredient) => ({
            id: ingredient['id'] || undefined,
            name: ingredient['name']?.trim(),
            quantity: Number(ingredient['quantity']),
            unitId: Number(ingredient['unit']?.id)
        }));
        recipe.steps = this.steps.getRawValue().map((step, index) => ({
            id: step['id'] || undefined,
            position: index + 1,
            description: step['description']?.trim()
        }));
    }

    private createIngredient(ingredient: IIngredient): FormGroup {
        return this.fb.group({
            id: [ingredient.id],
            name: [ingredient.name || '', [Validators.required, Validators.maxLength(255)]],
            quantity: [ingredient.quantity ?? null, [Validators.required, Validators.min(1)]],
            unit: [ingredient.unit || null, Validators.required]
        });
    }

    private createStep(step: IStep): FormGroup {
        return this.fb.group({
            id: [step.id],
            position: [step.position || this.steps.length + 1],
            description: [step.description || '', [Validators.required, Validators.maxLength(2000)]]
        });
    }

    private normalizeStepPositions(): void {
        this.steps.controls.forEach((step, index) => step.get('position')?.setValue(index + 1, {emitEvent: false}));
    }

    private moveStep(sourceIndex: number, targetIndex: number): void {
        const step = this.steps.at(sourceIndex);
        this.steps.removeAt(sourceIndex, {emitEvent: false});
        this.steps.insert(targetIndex, step);
        this.normalizeStepPositions();
        this.editForm.markAsDirty();
    }

    private offerUndo(title: string, undo: () => void): void {
        this.notificationService.info(title, 'Você pode desfazer por alguns segundos.', {
            action: {label: 'Desfazer', handler: undo}
        });
    }

    private focusLater(id: string, fallbackId?: string): void {
        this.cdr.markForCheck();

        setTimeout(() => {
            const root = this.host.nativeElement;
            const element = root.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
                ?? (fallbackId ? root.querySelector<HTMLElement>(`#${CSS.escape(fallbackId)}`) : null);
            const target = element?.matches('input, textarea, button')
                ? element
                : element?.querySelector<HTMLElement>('input, textarea, button') ?? element;

            if (target instanceof HTMLButtonElement && target.disabled && fallbackId) {
                root.querySelector<HTMLElement>(`#${CSS.escape(fallbackId)}`)?.focus();
                return;
            }

            target?.scrollIntoView({behavior: this.scrollBehavior(), block: 'center'});
            target?.focus({preventScroll: true});
        });
    }

    private focusSummary(): void {
        const element = this.summary()?.nativeElement;

        element?.scrollIntoView({behavior: this.scrollBehavior(), block: 'start'});
        element?.focus({preventScroll: true});
    }

    private scrollBehavior(): ScrollBehavior {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    }

    private onSaveSuccess(recipe: IRecipe): void {
        this.isSaving.set(false);
        this.saved = true;
        this.catalog.invalidate();
        this.notificationService.success('Salvo com sucesso');
        this.recipeActionsService.goToView(recipe);
    }

    private onSaveError(): void {
        this.isSaving.set(false);
        this.notificationService.error('Não foi possível salvar', 'Suas alterações continuam aqui no formulário.', {
            action: {label: 'Tentar de novo', handler: () => this.save()}
        });
    }
}
