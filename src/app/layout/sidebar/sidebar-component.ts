import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    HostListener,
    inject,
    signal,
    viewChild
} from '@angular/core';
import {Router, RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {NgbTooltipModule} from '@ng-bootstrap/ng-bootstrap';

import {NavigationItem} from '../../core/models/navigation-item.model';
import {AuthService} from '../../core/services/auth.service';
import {ShellService} from '../../core/services/shell.service';
import {ThemeService} from '../../core/services/theme.service';
import {ViewportService} from '../../core/services/viewport.service';
import {HighlightParts, highlightParts, initialOf, matchesText} from '../../shared/utils/text-util';

interface NavSection {
    label: string | null;
    items: NavigationItem[];
}

interface VisibleItem {
    item: NavigationItem;
    parts: HighlightParts;
}

interface VisibleSection {
    label: string | null;
    items: VisibleItem[];
}

@Component({
    selector: 'app-shell-layout',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive, FontAwesomeModule, NgbTooltipModule],
    templateUrl: './sidebar-component.html',
    styleUrls: ['./sidebar-component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
    readonly authService = inject(AuthService);
    readonly themeService = inject(ThemeService);
    readonly viewport = inject(ViewportService);
    readonly shell = inject(ShellService);
    private readonly router = inject(Router);

    private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('screenSearch');

    private readonly userCollapsed = signal<boolean | null>(null);
    readonly collapsed = computed(() =>
        this.viewport.isDesktop() && (this.userCollapsed() ?? !this.viewport.isWide())
    );

    readonly query = signal('');
    readonly displayName = computed(() => this.authService.getDisplayName() ?? 'Usuário');
    readonly initial = computed(() => initialOf(this.displayName()));
    readonly roleLabel = computed(() => this.authService.isAdmin() ? 'Administrador' : 'Usuário');

    private readonly sections = computed<NavSection[]>(() => {
        const sections: NavSection[] = [{
            label: null,
            items: [
                {label: 'Início', route: '/app/home', icon: 'house', exact: true},
                {label: 'Receitas', route: '/app/recipes', icon: 'book-open'}
            ]
        }];

        if (this.authService.isAdmin()) {
            sections.push({
                label: 'Administração',
                items: [
                    {label: 'Categorias', route: '/app/categories', icon: 'tags'},
                    {label: 'Unidades de medida', route: '/app/units', icon: 'scale-balanced'}
                ]
            });
        }

        return sections;
    });

    readonly visibleSections = computed<VisibleSection[]>(() => {
        const query = this.query();

        return this.sections()
            .map(section => ({
                label: section.label,
                items: section.items
                    .filter(item => matchesText(item.label, query))
                    .map(item => ({item, parts: highlightParts(item.label, query)}))
            }))
            .filter(section => section.items.length > 0);
    });

    @HostListener('document:keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape' && this.shell.drawerOpen() && !event.defaultPrevented) {
            this.shell.closeDrawer();
            return;
        }

        if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }

        const target = event.target as HTMLElement | null;

        if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
            return;
        }

        event.preventDefault();
        this.focusScreenSearch();
    }

    toggleCollapsed(): void {
        this.userCollapsed.set(!this.collapsed());
    }

    focusScreenSearch(): void {
        if (!this.viewport.isDesktop()) {
            this.shell.openDrawer();
        } else if (this.collapsed()) {
            this.toggleCollapsed();
        }

        setTimeout(() => this.searchInput()?.nativeElement.focus());
    }

    onSearchKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.query.set('');
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            const first = this.visibleSections()[0]?.items[0]?.item;

            if (first?.route) {
                void this.router.navigateByUrl(first.route);
            }
        }
    }

    closeDrawer(): void {
        this.shell.closeDrawer();
    }

    onPageChange(): void {
        this.closeDrawer();
        this.query.set('');
    }

    toggleTheme(): void {
        this.themeService.toggle();
    }

    signOut(): void {
        this.shell.closeDrawer();
        this.authService.logout();
    }
}
