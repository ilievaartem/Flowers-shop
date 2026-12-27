import { create } from 'zustand';
import { authRepository, type ProfileInput, type User } from './repository';

type SessionState = {
  user: User | null;
  /** False until the saved session has been checked. */
  ready: boolean;
  restore: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  /** Resolves to true when the customer still has to confirm their email. */
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (input: ProfileInput) => Promise<void>;
};

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  ready: false,
  restore: async () => {
    try {
      set({ user: await authRepository.current(), ready: true });
    } catch (error) {
      console.warn('Could not restore the session', error);
      set({ user: null, ready: true });
    }
  },
  signIn: async (email, password) => set({ user: await authRepository.signIn(email, password) }),
  signUp: async (name, email, password) => {
    const { user, needsConfirmation } = await authRepository.signUp(name, email, password);
    if (user) set({ user });
    return needsConfirmation;
  },
  signOut: async () => {
    await authRepository.signOut();
    set({ user: null });
  },
  updateProfile: async (input) => {
    const { user } = get();
    if (!user) return;
    set({ user: await authRepository.updateProfile(user, input) });
  },
}));
