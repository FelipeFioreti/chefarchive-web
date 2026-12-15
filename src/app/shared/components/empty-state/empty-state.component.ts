import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {IconProp} from '@fortawesome/fontawesome-svg-core';
import {ButtonComponent} from '../../ui/atoms/button/button.component';

export type EmptyStateVariant = 'empty' | 'search';

@Component({
    selector: 'app-empty-state',
    standalone: true,
    imports: [FaIconComponent, ButtonComponent],
    templateUrl: './empty-state.component.html',
    styleUrls: ['./empty-state.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateComponent {
    readonly title = input.required<string>();
    readonly description = input.required<string>();
    readonly actionLabel = input('');
    readonly actionIcon = input<IconProp | null>(null);
    readonly variant = input<EmptyStateVariant>('empty');
    readonly icon = input<IconProp | null>(null);
    readonly actionTriggered = output<void>();

    triggerAction(): void {
        this.actionTriggered.emit();
    }
}
