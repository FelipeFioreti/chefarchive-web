import {computed, inject, Injectable, signal} from '@angular/core';
import {catchError, finalize, map, Observable, of, shareReplay, tap} from 'rxjs';

import {IRecipe} from '../models/recipe.model';
import {RecipeService} from './recipe-service';

export const CATALOG_MAX_SIZE = 1000;

@Injectable({providedIn: 'root'})
export class RecipeCatalogService {
    private readonly recipeService = inject(RecipeService);

    private readonly state = signal<IRecipe[] | null>(null);
    private readonly loadingState = signal(false);
    private readonly errorState = signal(false);
    private request$?: Observable<IRecipe[]>;

    readonly recipes = this.state.asReadonly();
    readonly loading = this.loadingState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly loaded = computed(() => this.state() !== null);

    ensureLoaded(): void {
        if (this.state() === null && !this.request$) {
            this.load().subscribe();
        }
    }

    refresh(): void {
        this.request$ = undefined;
        this.load().subscribe();
    }

    invalidate(): void {
        this.request$ = undefined;

        if (this.state() !== null) {
            this.load().subscribe();
        }
    }

    removeLocally(id: number): void {
        this.state.update(recipes => recipes ? recipes.filter(recipe => recipe.id !== id) : recipes);
    }

    private load(): Observable<IRecipe[]> {
        if (this.request$) {
            return this.request$;
        }

        this.loadingState.set(true);
        this.errorState.set(false);

        this.request$ = this.recipeService.getAll({page: 0, size: CATALOG_MAX_SIZE}).pipe(
            map(response => response.body ?? []),
            tap(recipes => this.state.set(recipes)),
            catchError(() => {
                this.errorState.set(true);
                this.state.update(recipes => recipes ?? []);
                this.request$ = undefined;
                return of(this.state() ?? []);
            }),
            finalize(() => this.loadingState.set(false)),
            shareReplay({bufferSize: 1, refCount: false})
        );

        return this.request$;
    }
}
