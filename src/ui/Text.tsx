import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/theme/tokens';
import { useBreakpoint } from '@/theme/useBreakpoint';

type Variant =
  'hero' | 'title' | 'heading' | 'subheading' | 'lead' | 'body' | 'small' | 'label' | 'latin';

type Props = RNTextProps & {
  variant?: Variant;
  color?: keyof typeof colors;
  align?: TextStyle['textAlign'];
  /** Heading level for assistive technology and the HTML outline. */
  level?: 1 | 2 | 3;
};

const wide: Record<Variant, TextStyle> = {
  hero: { fontFamily: fonts.display, fontSize: 92, lineHeight: 92, letterSpacing: -2 },
  title: { fontFamily: fonts.display, fontSize: 54, lineHeight: 58, letterSpacing: -0.9 },
  heading: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.3 },
  subheading: { fontFamily: fonts.display, fontSize: 23, lineHeight: 29 },
  lead: { fontFamily: fonts.body, fontSize: 19, lineHeight: 30 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20 },
  latin: { fontFamily: fonts.italic, fontSize: 13.5, lineHeight: 20 },
};
const compact: Partial<Record<Variant, TextStyle>> = {
  hero: { fontSize: 50, lineHeight: 51, letterSpacing: -1 },
  title: { fontSize: 38, lineHeight: 42, letterSpacing: -0.5 },
  heading: { fontSize: 28, lineHeight: 33 },
  subheading: { fontSize: 20, lineHeight: 25 },
  lead: { fontSize: 17, lineHeight: 27 },
};

export function Text({ variant = 'body', color = 'ink', align, level, style, ...rest }: Props) {
  const { isCompact } = useBreakpoint();
  return (
    <RNText
      {...(level ? { role: 'heading' as const, 'aria-level': level } : {})}
      {...rest}
      style={[
        wide[variant],
        isCompact && compact[variant],
        { color: colors[color], textAlign: align },
        style,
      ]}
    />
  );
}
