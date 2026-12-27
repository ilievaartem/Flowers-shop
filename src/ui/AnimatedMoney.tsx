import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { formatMoney } from '@/lib/money';
import { Text } from './Text';

type Props = { cents: number } & Omit<Parameters<typeof Text>[0], 'children'>;

/** Counts from the old price to the new one, and announces only the final figure. */
export function AnimatedMoney({ cents, style, ...rest }: Props) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(cents);
  const from = useRef(cents);

  useEffect(() => {
    const start = from.current;
    if (start === cents) return;
    let frame = 0;
    const began = Date.now();
    const duration = still ? 0 : 420;
    const tick = () => {
      const t = duration === 0 ? 1 : Math.min(1, (Date.now() - began) / duration);
      const value = Math.round(start + (cents - start) * (1 - (1 - t) ** 3));
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cents, still]);

  return (
    <Text
      {...rest}
      aria-label={formatMoney(cents)}
      style={[{ fontVariant: ['tabular-nums'] }, style]}
    >
      {formatMoney(shown)}
    </Text>
  );
}
