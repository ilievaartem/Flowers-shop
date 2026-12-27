import { PressLink } from '@/ui/PressLink';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { messageOf } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Page } from '@/shell/Page';
import { colors, space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Button } from '@/ui/Button';
import { Container } from '@/ui/Container';
import { Field } from '@/ui/Field';
import { Icon, type IconName } from '@/ui/Icon';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import type { User } from '../repository';
import { useSession } from '../store';
import { AuthForm } from './AuthForm';

const LINKS: { href: Href; label: string; icon: IconName }[] = [
  { href: '/orders', label: 'Orders', icon: 'package' },
  { href: '/bouquets', label: 'Your bouquets', icon: 'gift' },
  { href: '/favorites', label: 'Favorites', icon: 'heart' },
];

export function AccountScreen() {
  const { isCompact } = useBreakpoint();
  const { user, ready } = useSession();
  return (
    <Page title="Account">
      <Container maxWidth={1080} style={{ paddingTop: space.xl, gap: space.xl }}>
        {!ready ? (
          <Skeleton height={300} />
        ) : (
          <View style={isCompact ? { gap: space.xl } : styles.columns}>
            <View style={!isCompact && { flex: 1.5 }}>
              {user ? <Profile key={user.id} user={user} /> : <AuthForm />}
            </View>
            <View style={!isCompact && { flex: 1 }} role="navigation" aria-label="Account">
              {LINKS.map((l) => (
                <PressLink key={l.label} href={l.href}>
                  <View style={styles.link}>
                    <Icon name={l.icon} />
                    <Text variant="label" style={{ flex: 1 }}>
                      {l.label}
                    </Text>
                    <Icon name="chevron-right" size={18} />
                  </View>
                </PressLink>
              ))}
            </View>
          </View>
        )}
      </Container>
    </Page>
  );
}

function Profile({ user }: { user: User }) {
  const router = useRouter();
  const { updateProfile, signOut } = useSession();
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone,
    recipientName: user.address?.recipientName ?? '',
    street: user.address?.street ?? '',
    city: user.address?.city ?? '',
    postcode: user.address?.postcode ?? '',
  });
  const [nameError, setNameError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    maxLength: 120,
    onChangeText: (value: string) => setForm((f) => ({ ...f, [key]: value })),
  });

  const save = async () => {
    const { name, phone, ...address } = form;
    if (!name.trim()) return setNameError('Enter your name');
    setNameError(undefined);
    setBusy(true);
    try {
      const filled = Object.values(address).some((v) => v.trim());
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: filled ? address : null,
      });
      toast('Details saved');
    } catch (error) {
      toast(messageOf(error), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      toast(messageOf(error), { tone: 'error' });
    }
  };

  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: 4 }}>
        <Text variant="title" level={1}>
          Hello, {user.name.split(' ')[0]}
        </Text>
        <Text color="inkSoft">{user.email}</Text>
      </View>
      <View style={styles.pair}>
        <Field inRow label="Name" autoComplete="name" error={nameError} {...bind('name')} />
        <Field inRow label="Phone" autoComplete="tel" inputMode="tel" {...bind('phone')} />
      </View>
      <Text variant="subheading" level={2}>
        Usual delivery address
      </Text>
      <Field label="Recipient" {...bind('recipientName')} />
      <Field label="Street and house number" autoComplete="street-address" {...bind('street')} />
      <View style={styles.pair}>
        <Field inRow label="City" {...bind('city')} />
        <Field inRow label="Postcode" autoComplete="postal-code" {...bind('postcode')} />
      </View>
      <View style={styles.actions}>
        <Button label="Save details" loading={busy} onPress={() => void save()} />
        <Button tone="quiet" label="Sign out" onPress={() => void leave()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: space.xxl },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
});
