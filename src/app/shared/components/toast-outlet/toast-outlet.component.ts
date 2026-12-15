import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {IconProp} from '@fortawesome/fontawesome-svg-core';

import {NotificationService, ToastTone} from '../../../core/services/notification.service';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

const TONE_ICONS: Record<ToastTone, IconProp> = {
    success: 'circle-check',
    info: 'circle-info',
    warning: 'triangle-exclamation',
    error: 'circle-exclamation'
};

@Component({
    selector: 'app-toast-outlet',
    standalone: true,
    imports: [FaIconComponent, IconButtonComponent],
    templateUrl: './toast-outlet.component.html',
    styleUrls: ['./toast-outlet.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastOutletComponent {
    readonly notificationService = inject(NotificationService);

    iconFor(tone: ToastTone): IconProp {
        return TONE_ICONS[tone];
    }

    runAction(id: number, handler: () => void): void {
        handler();
        this.dismiss(id);
    }

    dismiss(id: number): void {
        this.notificationService.dismiss(id);
    }
}
