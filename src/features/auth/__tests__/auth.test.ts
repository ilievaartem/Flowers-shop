import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptyDesign } from '@/features/builder/design';
import { credentialsSchema, signUpSchema } from '../repository';
import { useSession } from '../store';
import { mergeBouquets } from '../sync';

const session = () => useSession.getState();

beforeEach(async () => {
  await AsyncStorage.clear();
  useSession.setState({ user: null, ready: false });
});

describe('demo accounts', () => {
  it('signs up, restores the session, signs out and signs in again', async () => {
    await session().signUp('Ada Moss', 'ada@example.com', 'sweet-peas');
    useSession.setState({ user: null });
    await session().restore();
    expect(session().user?.name).toBe('Ada Moss');

    await session().signOut();
    await session().restore();
    expect(session().user).toBeNull();

    await session().signIn('ada@example.com', 'sweet-peas');
    expect(session().user?.email).toBe('ada@example.com');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await session().signUp('Ada', 'ada@example.com', 'sweet-peas');
    await session().signOut();
    const wrong = 'That email and password do not match.';
    await expect(session().signIn('ada@example.com', 'nettles1')).rejects.toThrow(wrong);
    await expect(session().signIn('who@example.com', 'nettles1')).rejects.toThrow(wrong);
    expect(session().user).toBeNull();
  });

  it('does not store the password', async () => {
    await session().signUp('Ada', 'ada@example.com', 'sweet-peas');
    const keys = await AsyncStorage.getAllKeys();
    const stored = await Promise.all(keys.map((k) => AsyncStorage.getItem(k)));
    expect(stored.join()).not.toContain('sweet-peas');
  });

  it('refuses a second account for one email', async () => {
    await session().signUp('Ada', 'ada@example.com', 'sweet-peas');
    await expect(session().signUp('Eve', 'ada@example.com', 'nettles1')).rejects.toThrow(/already/);
  });

  it('keeps profile changes', async () => {
    await session().signUp('Ada', 'ada@example.com', 'sweet-peas');
    const address = { recipientName: 'Ada', street: '5 Elm', city: 'Portland', postcode: '97201' };
    await session().updateProfile({ name: 'Ada M', phone: '555', address });
    await session().restore();
    expect(session().user).toMatchObject({ name: 'Ada M', phone: '555', address });
  });
});

describe('form rules', () => {
  it('normalizes the email and checks the password length', () => {
    const parsed = credentialsSchema.parse({ email: ' Ada@Example.COM ', password: '12345678' });
    expect(parsed.email).toBe('ada@example.com');
    expect(
      signUpSchema.safeParse({ name: ' ', email: 'x', password: 'short' }).error?.issues,
    ).toHaveLength(3);
  });
});

describe('merging bouquets', () => {
  it('keeps the newest copy of each, newest first', () => {
    const make = (id: string, updatedAt: string, name: string) => ({
      id,
      updatedAt,
      design: { ...emptyDesign(), name },
    });
    const merged = mergeBouquets(
      [make('a', '2027-01-01T00:00:00+00:00', 'old'), make('b', '2027-01-03T00:00:00Z', 'b')],
      [make('a', '2027-01-02T00:00:00.000Z', 'new')],
    );
    expect(merged.map((b) => b.design.name)).toEqual(['b', 'new']);
  });
});
