import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { firstParam, useUrlParams } from '@/lib/useUrlParams';
import { Page } from '@/shell/Page';
import { space } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';
import { Container } from '@/ui/Container';
import { Photo } from '@/ui/Photo';
import { useSession } from '../store';
import { AuthForm } from './AuthForm';

/** Only our own screens may be returned to, whatever the link says. */
const RETURN_TO: readonly string[] = ['/checkout', '/orders', '/bouquets', '/builder', '/account'];

export function SignInScreen() {
  const { isCompact } = useBreakpoint();
  const router = useRouter();
  const wanted = firstParam(useUrlParams().next);
  const next = (RETURN_TO.includes(wanted ?? '') ? wanted : '/account') as Href;
  const signedIn = useSession((s) => s.user !== null);

  useEffect(() => {
    if (signedIn) router.replace(next);
  }, [signedIn, next, router]);

  return (
    <Page title="Sign in">
      <Container style={[styles.row, isCompact && styles.stack]}>
        <View style={[styles.form, !isCompact && { flex: 1 }]}>
          <AuthForm />
        </View>
        {isCompact ? null : (
          <Photo
            name="held-roses"
            alt="Hands holding a bunch of roses"
            aspect={0.95}
            style={{ flex: 1 }}
          />
        )}
      </Container>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.xxl, paddingTop: space.xl },
  stack: { flexDirection: 'column' },
  form: { paddingTop: space.lg, alignItems: 'center' },
});
