import { AfterViewInit, ChangeDetectionStrategy, Component, computed, ElementRef, forwardRef, input, viewChild } from '@angular/core';
import { BaseControl } from '../base-control/base-control.directive';
import { InputDirective } from '../input/input.directive';
import { formatQuantity, parseDecimal } from '../../../utils/text-util';

@Component({
  selector: 'app-number-input',
  imports: [InputDirective],
  templateUrl: './number-input.component.html',
  styles: [':host input.number-input { text-align: right; font-variant-numeric: tabular-nums; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: BaseControl, useExisting: forwardRef(() => NumberInputComponent) }],
  host: { class: 'd-block' }
})
export class NumberInputComponent extends BaseControl<number | null> implements AfterViewInit {
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly step = input<number | 'any' | null>(null);
  readonly ariaLabel = input('');

  protected readonly inputMode = computed(() => {
    const step = this.step();

    return step !== null && step !== 'any' && Number.isInteger(step) ? 'numeric' : 'decimal';
  });

  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  private writtenValue = '';

  ngAfterViewInit(): void {
    this.syncView();
  }

  writeValue(value: number | null): void {
    this.writtenValue = value === null || value === undefined || Number.isNaN(value) ? '' : formatQuantity(value);
    this.syncView();
  }

  protected handleInput(event: Event): void {
    const parsed = parseDecimal((event.target as HTMLInputElement).value);

    this.onChange(parsed === null || Number.isNaN(parsed) ? null : parsed);
  }

  protected handleBlur(): void {
    const element = this.field()?.nativeElement;
    const parsed = element ? parseDecimal(element.value) : null;

    if (element && parsed !== null && !Number.isNaN(parsed)) {
      element.value = formatQuantity(parsed);
    }

    this.onTouched();
  }

  private syncView(): void {
    const element = this.field()?.nativeElement;

    if (element) {
      element.value = this.writtenValue;
    }
  }
}
