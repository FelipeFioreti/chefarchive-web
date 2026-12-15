import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

export type IconButtonVariant = 'ghost' | 'danger-ghost' | 'secondary';
export type IconButtonSize = 'sm' | 'md';

@Component({
  selector: 'button[appIconButton], a[appIconButton]',
  imports: [FaIconComponent],
  template: '<fa-icon [icon]="icon()" aria-hidden="true"></fa-icon>',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'btn btn-icon',
    '[class]': 'variantClass()',
    '[class.btn-sm]': 'size() === "sm"',
    '[class.disabled]': 'isAnchor && disabled()',
    '[attr.disabled]': '!isAnchor && disabled() ? "" : null',
    '[attr.aria-disabled]': 'isAnchor && disabled() ? "true" : null',
    '[attr.tabindex]': 'isAnchor && disabled() ? -1 : null',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()'
  }
})
export class IconButtonComponent {
  readonly icon = input.required<IconProp>();
  readonly label = input.required<string>();
  readonly variant = input<IconButtonVariant>('ghost');
  readonly size = input<IconButtonSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly variantClass = computed(() => `btn-${this.variant()}`);

  protected readonly isAnchor = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';
}
