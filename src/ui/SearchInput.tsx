import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View, type Role } from 'react-native';
import { colors, fonts, radius } from '@/theme/tokens';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function SearchInput({ label, placeholder, value, onChange, ref }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View role={'search' as Role} style={[styles.box, focused && styles.focused]}>
      <Icon name="search" size={18} color={colors.inkFaint} />
      <TextInput
        ref={ref}
        testID="search"
        aria-label={label}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={80}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {value ? (
        <IconButton icon="x" size={32} label="Clear search" onPress={() => onChange('')} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    paddingLeft: 18,
    paddingRight: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  focused: { borderColor: colors.ink },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
});
