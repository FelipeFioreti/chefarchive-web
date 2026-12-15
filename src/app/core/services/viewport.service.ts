import {DestroyRef, inject, Injectable, signal, Signal} from '@angular/core';

@Injectable({providedIn: 'root'})
export class ViewportService {
    private readonly destroyRef = inject(DestroyRef);

    readonly isMobile = this.watch('(max-width: 767.98px)');
    readonly isTablet = this.watch('(min-width: 768px) and (max-width: 991.98px)');
    readonly isDesktop = this.watch('(min-width: 992px)');
    readonly isWide = this.watch('(min-width: 1200px)');
    readonly isFinePointer = this.watch('(pointer: fine)');

    private watch(query: string): Signal<boolean> {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return signal(false).asReadonly();
        }

        const media = window.matchMedia(query);
        const state = signal(media.matches);
        const listener = (event: MediaQueryListEvent) => state.set(event.matches);

        media.addEventListener('change', listener);
        this.destroyRef.onDestroy(() => media.removeEventListener('change', listener));

        return state.asReadonly();
    }
}
