import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    HostListener,
    inject,
    signal,
    TemplateRef,
    viewChild
} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {Router} from '@angular/router';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';

import {IRecipe} from '../../../core/models/recipe.model';
import {RecipeCatalogService} from '../../../core/services/recipe-catalog.service';
import {ViewportService} from '../../../core/services/viewport.service';
import {HighlightParts, highlightParts, initialOf, matchesText, normalizeText} from '../../utils/text-util';
import {IconButtonComponent} from '../../ui/atoms/icon-button/icon-button.component';

interface SearchResult {
    recipe: IRecipe;
    parts: HighlightParts;
    initial: string;
    meta: string;
}

const MIN_CHARS = 2;
const MAX_RESULTS = 5;
const DEBOUNCE_MS = 250;
const RECENT_KEY = 'ca.recentSearches';

let nextSearchId = 0;

@Component({
    selector: 'app-recipe-search',
    standalone: true,
    imports: [FaIconComponent, NgTemplateOutlet, IconButtonComponent],
    templateUrl: './recipe-search.component.html',
    styleUrls: ['./recipe-search.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecipeSearchComponent {
    private readonly catalog = inject(RecipeCatalogService);
    private readonly router = inject(Router);
    private readonly modalService = inject(NgbModal);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly destroyRef = inject(DestroyRef);
    readonly viewport = inject(ViewportService);

    readonly listId = `nsearch-list-${++nextSearchId}`;
    readonly isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

    private readonly input = viewChild<ElementRef<HTMLInputElement>>('searchInput');
    private readonly dialogTpl = viewChild<TemplateRef<unknown>>('dialogTpl');

    readonly query = signal('');
    readonly debouncedQuery = signal('');
    readonly open = signal(false);
    readonly activeIndex = signal(-1);
    readonly recent = signal<string[]>(this.readRecent());

    private debounceHandle?: ReturnType<typeof setTimeout>;
    private dialogRef?: NgbModalRef;

    readonly pending = computed(() =>
        normalizeText(this.query()).length >= MIN_CHARS
        && (this.query() !== this.debouncedQuery() || this.catalog.loading() || !this.catalog.loaded())
    );

    private readonly allMatches = computed<IRecipe[]>(() => {
        const query = this.debouncedQuery();

        if (normalizeText(query).length < MIN_CHARS) {
            return [];
        }

        return (this.catalog.recipes() ?? []).filter(recipe => matchesText(recipe.name, query));
    });

    readonly total = computed(() => this.allMatches().length);

    readonly results = computed<SearchResult[]>(() => {
        const query = this.debouncedQuery();

        return this.allMatches().slice(0, MAX_RESULTS).map(recipe => ({
            recipe,
            parts: highlightParts(recipe.name, query),
            initial: initialOf(recipe.name),
            meta: `${recipe.category?.name || 'Sem categoria'} · ${recipe.ingredients?.length ?? 0} ingredientes`
        }));
    });

    readonly showPanel = computed(() => this.open() && normalizeText(this.query()).length >= MIN_CHARS);
    readonly activeId = computed(() => this.activeIndex() >= 0 ? `${this.listId}-opt-${this.activeIndex()}` : null);

    constructor() {
        this.destroyRef.onDestroy(() => {
            clearTimeout(this.debounceHandle);
            this.dialogRef?.dismiss();
        });
    }

    @HostListener('document:keydown', ['$event'])
    onGlobalKeydown(event: KeyboardEvent): void {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.focusSearch();
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
            this.open.set(false);
        }
    }

    focusSearch(): void {
        if (this.viewport.isMobile()) {
            this.openDialog();
            return;
        }

        const element = this.input()?.nativeElement;
        element?.focus();
        element?.select();
    }

    onFocus(): void {
        this.catalog.ensureLoaded();
        this.open.set(true);
    }

    onInput(value: string): void {
        this.query.set(value);
        this.open.set(true);
        this.activeIndex.set(-1);
        this.catalog.ensureLoaded();

        clearTimeout(this.debounceHandle);
        this.debounceHandle = setTimeout(() => this.debouncedQuery.set(value), DEBOUNCE_MS);
    }

    onKeydown(event: KeyboardEvent): void {
        const count = this.results().length;

        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                this.open.set(true);
                if (count) {
                    this.activeIndex.update(index => (index + 1) % count);
                }
                break;
            case 'ArrowUp':
                event.preventDefault();
                if (count) {
                    this.activeIndex.update(index => (index <= 0 ? count - 1 : index - 1));
                }
                break;
            case 'Enter':
                event.preventDefault();
                this.submit();
                break;
            case 'Escape':
                event.preventDefault();
                if (this.open() && this.query()) {
                    this.open.set(false);
                } else {
                    this.clear();
                }
                break;
        }
    }

    submit(): void {
        const active = this.results()[this.activeIndex()];

        if (active) {
            this.openRecipe(active.recipe);
            return;
        }

        if (normalizeText(this.query()).length >= 1) {
            this.viewAll();
        }
    }

    openRecipe(recipe: IRecipe): void {
        this.remember(this.query());
        this.reset();
        void this.router.navigate(['/app/recipes', recipe.id, 'view']);
    }

    viewAll(): void {
        const query = this.query().trim();

        this.remember(query);
        this.reset();
        void this.router.navigate(['/app/recipes'], {queryParams: {q: query || null}});
    }

    applyRecent(term: string): void {
        this.onInput(term);
        this.debouncedQuery.set(term);
        this.input()?.nativeElement.focus();
    }

    clear(): void {
        clearTimeout(this.debounceHandle);
        this.query.set('');
        this.debouncedQuery.set('');
        this.activeIndex.set(-1);
    }

    setActive(index: number): void {
        this.activeIndex.set(index);
    }

    openDialog(): void {
        const template = this.dialogTpl();

        if (!template || this.dialogRef) {
            return;
        }

        this.catalog.ensureLoaded();
        this.open.set(true);
        this.dialogRef = this.modalService.open(template, {
            fullscreen: true,
            windowClass: 'ca-modal-search',
            ariaLabelledBy: `${this.listId}-title`,
            animation: false
        });

        const done = () => {
            this.dialogRef = undefined;
            this.open.set(false);
        };

        this.dialogRef.closed.subscribe(done);
        this.dialogRef.dismissed.subscribe(done);
    }

    closeDialog(): void {
        this.dialogRef?.dismiss();
    }

    private reset(): void {
        this.clear();
        this.open.set(false);
        this.input()?.nativeElement.blur();
        this.dialogRef?.close();
    }

    private remember(term: string): void {
        const value = term.trim();

        if (!value) {
            return;
        }

        const next = [value, ...this.recent().filter(item => normalizeText(item) !== normalizeText(value))].slice(0, 5);
        this.recent.set(next);

        try {
            localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
        }
    }

    private readRecent(): string[] {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            const parsed = raw ? JSON.parse(raw) : [];

            return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string').slice(0, 5) : [];
        } catch {
            return [];
        }
    }
}
