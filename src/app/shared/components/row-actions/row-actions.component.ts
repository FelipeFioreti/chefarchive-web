import {booleanAttribute, ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {RouterLink} from '@angular/router';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {NgbDropdownModule} from '@ng-bootstrap/ng-bootstrap';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

@Component({
    selector: 'app-row-actions',
    standalone: true,
    imports: [RouterLink, FaIconComponent, NgbDropdownModule, IconButtonComponent],
    templateUrl: './row-actions.component.html',
    styles: [':host { display: inline-flex; justify-content: flex-end; }'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowActionsComponent {
    readonly itemName = input.required<string>();
    readonly viewLink = input<string | readonly unknown[] | null>(null);
    readonly editLink = input<string | readonly unknown[] | null>(null);
    readonly canDelete = input(true, {transform: booleanAttribute});
    readonly large = input(false, {transform: booleanAttribute});

    readonly deleteRequested = output<void>();
    readonly openChange = output<boolean>();
}
