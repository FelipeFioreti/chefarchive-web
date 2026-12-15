import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

export type AlertVariant = 'danger' | 'success' | 'warning' | 'info';

const ALERT_ICONS: Record<AlertVariant, IconProp> = {
  success: 'circle-check',
  info: 'circle-info',
  warning: 'triangle-exclamation',
  danger: 'circle-exclamation'
};

@Component({
  selector: 'app-alert',
  imports: [FaIconComponent],
  templateUrl: './alert.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' }
})
export class AlertComponent {
  readonly variant = input<AlertVariant>('info');
  readonly title = input('');

  protected readonly icon = computed(() => ALERT_ICONS[this.variant()]);
  protected readonly role = computed(() =>
    this.variant() === 'danger' || this.variant() === 'warning' ? 'alert' : 'status'
  );
}
