import { create } from 'zustand';

export type Toast = {
  id: number;
  message: string;
  tone: 'default' | 'error';
  action?: { label: string; onPress: () => void };
};

type ToastState = {
  toast: Toast | null;
  show: (message: string, options?: Partial<Pick<Toast, 'tone' | 'action'>>) => void;
  dismiss: () => void;
};

let nextId = 1;

export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (message, options) =>
    set({
      toast: { id: nextId++, message, tone: options?.tone ?? 'default', action: options?.action },
    }),
  dismiss: () => set({ toast: null }),
}));

export const toast = (message: string, options?: Partial<Pick<Toast, 'tone' | 'action'>>) =>
  useToast.getState().show(message, options);
