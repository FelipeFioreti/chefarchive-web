import {Injectable, signal} from '@angular/core';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
    label: string;
    handler: () => void;
}

export interface ToastOptions {
    action?: ToastAction;
}

export interface ToastMessage {
    id: number;
    tone: ToastTone;
    title: string;
    message: string;
    action?: ToastAction;
}

const MAX_TOASTS = 3;
const TOAST_DURATION_MS = 5000;

@Injectable({providedIn: 'root'})
export class NotificationService {
    private nextId = 0;
    private readonly state = signal<ToastMessage[]>([]);
    readonly messages = this.state.asReadonly();

    show(title: string, message: string, tone: ToastTone = 'info', options: ToastOptions = {}): number {
        this.nextId += 1;

        const toast: ToastMessage = {
            id: this.nextId,
            title,
            message,
            tone,
            action: options.action
        };

        this.state.update(messages => [...messages, toast].slice(-MAX_TOASTS));
        setTimeout(() => this.dismiss(toast.id), TOAST_DURATION_MS);

        return toast.id;
    }

    success(title: string, message = '', options?: ToastOptions): number {
        return this.show(title, message, 'success', options);
    }

    info(title: string, message = '', options?: ToastOptions): number {
        return this.show(title, message, 'info', options);
    }

    error(title: string, message = '', options?: ToastOptions): number {
        return this.show(title, message, 'error', options);
    }

    dismiss(id: number): void {
        this.state.update(messages => messages.filter(message => message.id !== id));
    }
}
