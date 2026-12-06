import {booleanAttribute, ChangeDetectionStrategy, Component, computed, HostListener, inject, input, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';

import {ShellService} from '../../../core/services/shell.service';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

export interface Breadcrumb {
    label: string;
    link?: string | readonly unknown[];
}

@Component({
    selector: 'app-page-header',
    standalone: true,
    imports: [RouterLink, FaIconComponent, IconButtonComponent],
    templateUrl: './page-header.component.html',
    styleUrls: ['./page-header.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[class.is-scrolled]': 'scrolled()',
        '[class.hide-title-mobile]': 'hideTitleOnMobile()'
    }
})
export class PageHeaderComponent {
    private readonly shell = inject(ShellService);

    readonly title = input.required<string>();
    readonly breadcrumbs = input<readonly Breadcrumb[]>([]);
    readonly hideTitleOnMobile = input(false, {transform: booleanAttribute});

    readonly scrolled = signal(false);

    readonly parent = computed(() => {
        const crumbs = this.breadcrumbs();

        for (let index = crumbs.length - 1; index >= 0; index--) {
            if (crumbs[index].link) {
                return crumbs[index];
            }
        }

        return null;
    });

    readonly lastIndex = computed(() => this.breadcrumbs().length - 1);

    @HostListener('window:scroll')
    onScroll(): void {
        this.scrolled.set(window.scrollY > 4);
    }

    openMenu(): void {
        this.shell.openDrawer();
    }
}
