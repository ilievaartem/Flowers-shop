import { memo, useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { ribbonById, wrapById } from '../catalog';
import { CANVAS } from '../geometry';
import type { RibbonId, WrapId } from '../types';

const viewBox = `0 0 ${CANVAS.width} ${CANVAS.height}`;
/** Ids go into url(#...), where React's own id characters are not safe everywhere. */
const useSvgId = (name: string) => `${name}${useId().replace(/\W/g, '')}`;

/** The sheet behind the flowers. */
export const WrapBack = memo(function WrapBack({ wrap, width }: { wrap: WrapId; width: number }) {
  const outer = useSvgId('back');
  if (wrap === 'none') return null;
  const { colors } = wrapById(wrap);
  return (
    <Svg width={width} height={(width * CANVAS.height) / CANVAS.width} viewBox={viewBox}>
      <Defs>
        <LinearGradient id={outer} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.inner} />
          <Stop offset="1" stopColor={colors.shade} />
        </LinearGradient>
      </Defs>
      <Path
        d="M500 935 L148 520 Q136 502 146 482 L196 392 Q204 378 220 382 L352 404 L470 322 Q486 312 502 322 L640 398 L786 372 Q802 370 810 384 L858 486 Q866 504 854 520 Z"
        fill={`url(#${outer})`}
      />
      <G stroke={colors.shade} strokeOpacity={0.35} strokeWidth={2.5} fill="none">
        <Path d="M500 935 L352 404" />
        <Path d="M500 935 L640 398" />
        <Path d="M500 935 L486 320" />
      </G>
    </Svg>
  );
});

/** Two folds crossing over the stems, in front of the flowers. */
export const WrapFront = memo(function WrapFront({ wrap, width }: { wrap: WrapId; width: number }) {
  const left = useSvgId('left');
  const right = useSvgId('right');
  if (wrap === 'none') return null;
  const { colors } = wrapById(wrap);
  return (
    <Svg width={width} height={(width * CANVAS.height) / CANVAS.width} viewBox={viewBox}>
      <Defs>
        <LinearGradient id={left} x1="0" y1="0" x2="1" y2="0.7">
          <Stop offset="0" stopColor={colors.inner} />
          <Stop offset="0.55" stopColor={colors.outer} />
          <Stop offset="1" stopColor={colors.shade} />
        </LinearGradient>
        <LinearGradient id={right} x1="1" y1="0" x2="0.15" y2="0.8">
          <Stop offset="0" stopColor={colors.inner} />
          <Stop offset="0.6" stopColor={colors.outer} />
          <Stop offset="1" stopColor={colors.outer} />
        </LinearGradient>
      </Defs>
      <Path
        d="M508 945 L478 945 L128 540 Q116 524 134 514 L190 494 Q204 490 216 500 Q356 622 640 716 Q650 720 645 730 Z"
        fill={`url(#${left})`}
      />
      <Path d="M478 945 L190 494" stroke={colors.shade} strokeOpacity={0.35} strokeWidth={2.5} />
      <Path
        d="M500 960 L372 768 Q366 758 376 752 Q640 650 776 500 Q788 488 802 494 L862 516 Q880 524 868 540 L528 945 Z"
        fill={colors.shade}
        opacity={0.28}
        transform="translate(-9 7)"
      />
      <Path
        d="M492 945 L372 768 Q366 758 376 752 Q640 650 776 500 Q788 488 802 494 L862 516 Q880 524 868 540 L524 945 Z"
        fill={`url(#${right})`}
      />
      <G stroke={colors.shade} strokeOpacity={0.4} strokeWidth={2.5} fill="none">
        <Path d="M512 940 L800 498" />
        <Path d="M506 940 L640 652" />
        <Path d="M498 938 L470 722" />
      </G>
    </Svg>
  );
});

export const Ribbon = memo(function Ribbon({ ribbon, width }: { ribbon: RibbonId; width: number }) {
  const band = useSvgId('band');
  const loop = useSvgId('loop');
  const { color, dark } = ribbonById(ribbon);
  const twine = ribbon === 'none';
  return (
    <Svg width={width} height={(width * CANVAS.height) / CANVAS.width} viewBox={viewBox}>
      <Defs>
        <LinearGradient id={band} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={dark} />
          <Stop offset="0.35" stopColor={color} />
          <Stop offset="0.7" stopColor={color} />
          <Stop offset="1" stopColor={dark} />
        </LinearGradient>
        <LinearGradient id={loop} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={dark} />
        </LinearGradient>
      </Defs>
      {twine ? (
        <G fill="none" stroke={color} strokeWidth={6} strokeLinecap="round">
          <Path d="M462 918 Q500 930 540 916" />
          <Path d="M460 930 Q500 943 542 928" stroke={dark} />
          <Path d="M462 942 Q500 955 540 940" />
          <Path d="M498 938 Q440 880 420 925 Q418 952 498 938 Q560 880 582 925 Q584 952 498 938" />
          <Path d="M498 940 Q480 990 452 1030 M500 940 Q524 990 545 1022" />
        </G>
      ) : (
        <G>
          <Path
            d="M488 940 Q470 1010 420 1086 L450 1078 L462 1104 Q506 1010 512 945 Z"
            fill={`url(#${loop})`}
          />
          <Path
            d="M500 940 Q530 1015 588 1070 L556 1072 L550 1100 Q498 1020 484 945 Z"
            fill={`url(#${loop})`}
          />
          <Path d="M456 912 Q500 926 544 910 L546 950 Q500 966 454 952 Z" fill={`url(#${band})`} />
          <Path
            d="M496 932 Q430 862 376 880 Q344 900 368 944 Q400 984 496 940 Z"
            fill={`url(#${loop})`}
          />
          <Path
            d="M504 932 Q570 860 626 878 Q658 898 634 942 Q602 984 504 940 Z"
            fill={`url(#${loop})`}
          />
          <Path
            d="M490 930 Q440 900 404 906 Q392 922 410 934 Q446 944 490 936 Z"
            fill={dark}
            opacity={0.55}
          />
          <Path
            d="M510 930 Q560 898 598 904 Q610 920 592 932 Q554 944 510 936 Z"
            fill={dark}
            opacity={0.55}
          />
          <Path
            d="M482 918 Q500 910 518 918 Q526 936 518 954 Q500 962 482 954 Q474 936 482 918 Z"
            fill={color}
          />
          <Path
            d="M490 922 Q486 938 491 952 M508 921 Q513 937 508 953"
            stroke={dark}
            strokeOpacity={0.5}
            strokeWidth={2.5}
            fill="none"
          />
        </G>
      )}
    </Svg>
  );
});
