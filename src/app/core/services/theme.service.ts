import {DOCUMENT} from '@angular/common';
import {inject, Injectable, signal} from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'ca.theme';

@Injectable({providedIn: 'root'})
export class ThemeService {
    private readonly document = inject(DOCUMENT);
    readonly theme = signal<ThemeMode>(this.readInitialTheme());

    toggle(): void {
        this.apply(this.theme() === 'dark' ? 'light' : 'dark');
    }

    apply(theme: ThemeMode): void {
        this.theme.set(theme);

        const root = this.document.documentElement;
        root.classList.toggle('dark', theme === 'dark');
        root.setAttribute('data-bs-theme', theme);

        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch {
        }
    }

    private readInitialTheme(): ThemeMode {
        return this.document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
}
