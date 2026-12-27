import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { z } from 'zod';
import { UserError } from '@/lib/errors';
import { createId } from '@/lib/id';
import { readJson, removeKey, writeJson } from '@/lib/persist';
import { isRemote, requireSupabase } from '@/lib/supabase';

export const addressSchema = z.object({
  recipientName: z.string(),
  street: z.string(),
  city: z.string(),
  postcode: z.string(),
});
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  phone: z.string(),
  address: addressSchema.nullable(),
});
export type User = z.infer<typeof userSchema>;
export type ProfileInput = Pick<User, 'name' | 'phone' | 'address'>;

export type SignUpResult = { user: User | null; needsConfirmation: boolean };

export type AuthRepository = {
  current: () => Promise<User | null>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  updateProfile: (user: User, input: ProfileInput) => Promise<User>;
  /** Fires when the session ends elsewhere, such as an expired refresh token. */
  onSignedOut: (callback: () => void) => () => void;
};

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter an email like name@example.com'),
  password: z.string().min(8, 'Use at least 8 characters'),
});
export const signUpSchema = credentialsSchema.extend({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Keep your name under 80 characters'),
});

/* Demo mode. Accounts live on this device only and are not a security boundary. */

const account = z.object({ user: userSchema, salt: z.string(), hash: z.string() });
const readAccounts = () => readJson('demo.accounts', z.array(account), []);
const hashOf = (salt: string, password: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

export const localAuth: AuthRepository = {
  async current() {
    const id = await readJson('demo.session', z.string().nullable(), null);
    if (id === null) return null;
    return (await readAccounts()).find((a) => a.user.id === id)?.user ?? null;
  },
  async signIn(email, password) {
    const found = (await readAccounts()).find((a) => a.user.email === email);
    if (!found || found.hash !== (await hashOf(found.salt, password))) {
      throw new UserError('That email and password do not match.');
    }
    await writeJson('demo.session', found.user.id);
    return found.user;
  },
  async signUp(name, email, password) {
    const accounts = await readAccounts();
    if (accounts.some((a) => a.user.email === email)) {
      throw new UserError('There is already an account with that email. Sign in instead.');
    }
    const user: User = { id: createId(), email, name, phone: '', address: null };
    const salt = createId();
    await writeJson('demo.accounts', [
      ...accounts,
      { user, salt, hash: await hashOf(salt, password) },
    ]);
    await writeJson('demo.session', user.id);
    return { user, needsConfirmation: false };
  },
  signOut: () => removeKey('demo.session'),
  async updateProfile(user, input) {
    const next = { ...user, ...input };
    const accounts = await readAccounts();
    await writeJson(
      'demo.accounts',
      accounts.map((a) => (a.user.id === user.id ? { ...a, user: next } : a)),
    );
    return next;
  },
  onSignedOut: () => () => undefined,
};

const profileRow = z.object({
  name: z.string(),
  phone: z.string(),
  address: addressSchema.nullable(),
});

async function loadUser(id: string, email: string): Promise<User> {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select('name, phone, address')
    .eq('id', id)
    .single();
  if (error) throw error;
  return { id, email, ...profileRow.parse(data) };
}

function authError(error: { code?: string }): Error {
  switch (error.code) {
    case 'invalid_credentials':
      return new UserError('That email and password do not match.');
    case 'email_not_confirmed':
      return new UserError('Open the link in the email we sent you, then sign in.');
    case 'user_already_exists':
    case 'email_exists':
      return new UserError('There is already an account with that email. Sign in instead.');
    case 'weak_password':
      return new UserError('Choose a longer or less common password.');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return new UserError('Too many attempts. Wait a minute, then try again.');
    default:
      return error as Error;
  }
}

const remoteAuth: AuthRepository = {
  async current() {
    const { data, error } = await requireSupabase().auth.getSession();
    if (error) throw error;
    const user = data.session?.user;
    return user ? loadUser(user.id, user.email ?? '') : null;
  },
  async signIn(email, password) {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ email, password });
    if (error) throw authError(error);
    return loadUser(data.user.id, data.user.email ?? email);
  },
  async signUp(name, email, password) {
    const { data, error } = await requireSupabase().auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw authError(error);
    if (!data.session || !data.user) return { user: null, needsConfirmation: true };
    return { user: await loadUser(data.user.id, email), needsConfirmation: false };
  },
  async signOut() {
    const { error } = await requireSupabase().auth.signOut({ scope: 'local' });
    if (error) throw error;
  },
  async updateProfile(user, input) {
    const { error } = await requireSupabase().from('profiles').update(input).eq('id', user.id);
    if (error) throw error;
    return { ...user, ...input };
  },
  onSignedOut(callback) {
    const { data } = requireSupabase().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') callback();
    });
    return () => data.subscription.unsubscribe();
  },
};

export const authRepository = isRemote ? remoteAuth : localAuth;
