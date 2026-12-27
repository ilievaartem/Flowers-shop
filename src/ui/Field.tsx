import { useId, useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Text } from './Text';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  /** Share a wrapping row with other fields. */
  inRow?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Field({
  label,
  error,
  hint,
  optional,
  inRow,
  multiline,
  onFocus,
  onBlur,
  ref,
  ...rest
}: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const message = error ?? hint;
  return (
    <View style={[styles.field, inRow && styles.inRow]}>
      <Text variant="label" nativeID={`${id}-label`}>
        {label}
        {optional ? (
          <Text variant="small" color="inkSoft">
            {'  '}optional
          </Text>
        ) : null}
      </Text>
      <TextInput
        ref={ref}
        testID={`field-${label}`}
        {...rest}
        multiline={multiline}
        aria-label={label}
        aria-labelledby={`${id}-label`}
        {...{ 'aria-describedby': message ? `${id}-message` : undefined, 'aria-invalid': !!error }}
        placeholderTextColor={colors.inkFaint}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          error ? styles.invalid : null,
        ]}
      />
      {message ? (
        <Text
          variant="small"
          nativeID={`${id}-message`}
          color={error ? 'danger' : 'inkSoft'}
          role={error ? 'alert' : undefined}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  inRow: { flexGrow: 1, flexShrink: 1, flexBasis: 200, minWidth: 0 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  focused: { borderColor: colors.ink },
  invalid: { borderColor: colors.danger },
});
