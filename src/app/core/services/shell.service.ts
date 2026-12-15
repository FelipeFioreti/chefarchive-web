import {Injectable, signal} from '@angular/core';

@Injectable({providedIn: 'root'})
export class ShellService {
    readonly drawerOpen = signal(false);

    openDrawer(): void {
        this.drawerOpen.set(true);
    }

    closeDrawer(): void {
        this.drawerOpen.set(false);
    }
}
