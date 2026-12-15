import {ChangeDetectionStrategy, Component, computed, inject, OnInit} from '@angular/core';
import {DatePipe} from '@angular/common';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {TranslateModule} from '@ngx-translate/core';
import {map} from 'rxjs';

import {Category, ICategory} from '../../../core/models/category.model';
import {AuthService} from '../../../core/services/auth.service';
import {RecipeCatalogService} from '../../../core/services/recipe-catalog.service';
import {CategoryActionsService} from './category-actions.service';
import {PageHeaderComponent} from '../../../shared/components/page-header/page-header.component';
import {EntityAuditAccordionComponent} from '../../../shared/components/entity-audit-accordion/entity-audit-accordion.component';
import {EntityChangeLogComponent} from '../../../shared/components/entity-change-log/entity-change-log.component';
import {ButtonComponent} from '../../../shared/ui/atoms/button/button.component';

@Component({
    selector: 'app-category-detail',
    templateUrl: './category-detail.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        RouterLink,
        FontAwesomeModule,
        TranslateModule,
        PageHeaderComponent,
        EntityAuditAccordionComponent,
        EntityChangeLogComponent,
        ButtonComponent
    ]
})
export class CategoryDetailComponent implements OnInit {
    readonly entityType = Category.TYPE;

    private readonly route = inject(ActivatedRoute);
    private readonly catalog = inject(RecipeCatalogService);
    private readonly categoryActionsService = inject(CategoryActionsService);
    readonly authService = inject(AuthService);

    readonly category = toSignal(
        this.route.data.pipe(map(({category}) => category as ICategory | null)),
        {initialValue: null}
    );

    readonly recipeCount = computed(() => {
        const recipes = this.catalog.recipes();
        const id = this.category()?.id;

        return recipes ? recipes.filter(recipe => recipe.category?.id === id).length : '—';
    });

    ngOnInit(): void {
        this.catalog.ensureLoaded();
    }

    delete(category: ICategory): void {
        this.categoryActionsService.delete(category, () => this.categoryActionsService.goToList());
    }
}
