import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterLink, FaIconComponent, TranslateModule],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthLayoutComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly footerText = input('');
  readonly footerLinkLabel = input('');
  readonly footerLink = input('');
  readonly wide = input(false, { transform: booleanAttribute });
}
