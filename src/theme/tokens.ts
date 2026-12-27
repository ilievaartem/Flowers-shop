/**
 * Anthology design tokens.
 * Paper is a cool, faintly green white; ink is aubergine rather than black.
 * Sweet pea, leaf and butter are the accents, one per surface at most.
 */
export const colors = {
  paper: '#F5F6F1',
  surface: '#FFFFFF',
  mist: '#E8ECE3',
  line: '#D5DBCF',
  ink: '#2C1C2B',
  inkSoft: '#665865',
  inkFaint: '#7A6E79',
  sweetpea: '#EFC9D3',
  sweetpeaDeep: '#A63D5F',
  leaf: '#45593C',
  leafSoft: '#C9D4BD',
  butter: '#F3E3A9',
  lilac: '#DCD2E8',
  sky: '#D3E0E6',
  danger: '#A3282F',
  dangerSoft: '#F8E3E1',
  onInk: '#F8F5F4',
  scrim: 'rgba(44, 28, 43, 0.45)',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40, xxl: 64, xxxl: 104 } as const;

export const radius = { sm: 4, md: 10, lg: 18, pill: 999 } as const;

export const fonts = {
  display: 'LibreCaslonDisplay_400Regular',
  italic: 'LibreCaslonText_400Regular_Italic',
  body: 'HankenGrotesk_400Regular',
  medium: 'HankenGrotesk_500Medium',
  bold: 'HankenGrotesk_600SemiBold',
} as const;

export const layout = { maxWidth: 1360, headerHeight: 76, tabBarHeight: 62 } as const;

export const motion = {
  quick: 160,
  base: 260,
  slow: 520,
  spring: { damping: 17, stiffness: 150, mass: 0.9 },
} as const;

/** Tints used behind product cut-outs. */
export const plateTints = [
  colors.mist,
  colors.sweetpea,
  colors.butter,
  colors.lilac,
  colors.sky,
] as const;
