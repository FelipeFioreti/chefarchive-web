import {booleanAttribute, ChangeDetectionStrategy, Component, input} from '@angular/core';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {IconProp} from '@fortawesome/fontawesome-svg-core';

@Component({
    selector: 'app-stat-card',
    standalone: true,
    imports: [FaIconComponent],
    templateUrl: './stat-card.component.html',
    styleUrls: ['./stat-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatCardComponent {
    readonly label = input.required<string>();
    readonly value = input<string | number>('');
    readonly helper = input('');
    readonly badge = input('');
    readonly icon = input<IconProp>('book-open');
    readonly loading = input(false, {transform: booleanAttribute});
}
