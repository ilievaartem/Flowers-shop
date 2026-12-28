import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import { fieldErrors, type FieldErrors } from '@/features/checkout/delivery';
import { messageOf } from '@/lib/errors';
import { isRemote } from '@/lib/supabase';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Message } from '@/ui/Message';
import { Text } from '@/ui/Text';
import { TextButton } from '@/ui/TextButton';
import { credentialsSchema, signUpSchema } from '../repository';
import { useSession } from '../store';

type Values = { name: string; email: string; password: string };

export function AuthForm({ onDone }: { onDone?: () => void }) {
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState<Values>({ name: '', email: '', password: '' });
  // The go key can arrive before the last letters are rendered, so submit reads them from here.
  const typed = useRef(values);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const email = useRef<ComponentRef<typeof TextInput>>(null);
  const password = useRef<ComponentRef<typeof TextInput>>(null);
  const { signIn, signUp } = useSession();

  const set = (key: keyof Values, value: string) => {
    typed.current = { ...typed.current, [key]: value };
    setValues(typed.current);
    setErrors((e) => ({ ...e, [key]: undefined }));
    setFailure(null);
  };

  const submit = async () => {
    const parsed = (creating ? signUpSchema : credentialsSchema).safeParse(typed.current);
    if (!parsed.success) return setErrors(fieldErrors<Values>(parsed.error as never));
    setBusy(true);
    setFailure(null);
    try {
      const { email: address, password: secret } = parsed.data;
      if (creating) {
        const needsConfirmation = await signUp(typed.current.name.trim(), address, secret);
        if (needsConfirmation) return setConfirm(true);
      } else {
        await signIn(address, secret);
      }
      onDone?.();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  if (confirm) {
    return (
      <Message
        role="status"
        title="Check your email"
        body={`We sent a link to ${values.email}. Open it to finish creating your account, then sign in.`}
      >
        <Button
          label="Sign in"
          onPress={() => {
            setConfirm(false);
            setCreating(false);
          }}
        />
      </Message>
    );
  }

  return (
    <View style={styles.form} role="form" aria-label={creating ? 'Create an account' : 'Sign in'}>
      <View style={{ gap: 8 }}>
        <Text variant="title" level={1}>
          {creating ? 'Create an account' : 'Welcome back'}
        </Text>
        <Text color="inkSoft">
          {creating
            ? 'Keep your bouquets, favorites and addresses in one place.'
            : 'Sign in to see your orders and saved bouquets.'}
        </Text>
      </View>
      {creating ? (
        <Field
          label="Name"
          autoComplete="name"
          value={values.name}
          onChangeText={(text) => set('name', text)}
          error={errors.name}
          returnKeyType="next"
          onSubmitEditing={() => email.current?.focus()}
        />
      ) : null}
      <Field
        ref={email}
        label="Email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        value={values.email}
        onChangeText={(text) => set('email', text)}
        error={errors.email}
        returnKeyType="next"
        onSubmitEditing={() => password.current?.focus()}
      />
      <Field
        ref={password}
        label="Password"
        secureTextEntry
        autoComplete={creating ? 'new-password' : 'current-password'}
        value={values.password}
        onChangeText={(text) => set('password', text)}
        error={errors.password}
        hint={creating ? 'At least 8 characters' : undefined}
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />
      {failure ? (
        <Text role="alert" color="danger">
          {failure}
        </Text>
      ) : null}
      <Button
        label={creating ? 'Create account' : 'Sign in'}
        loading={busy}
        onPress={() => void submit()}
      />
      <View style={styles.switch}>
        <Text color="inkSoft">{creating ? 'Already have an account?' : 'New here?'}</Text>
        <TextButton
          label={creating ? 'Sign in instead' : 'Create an account'}
          onPress={() => {
            setCreating(!creating);
            setErrors({});
            setFailure(null);
          }}
        />
      </View>
      {isRemote ? null : (
        <Text variant="small" color="inkSoft">
          Demo mode: accounts are kept on this device only, so please use a made-up password.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.md + 4, width: '100%', maxWidth: 440 },
  switch: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
});
