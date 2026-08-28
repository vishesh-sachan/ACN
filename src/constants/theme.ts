/**
 * ACN Apple Live Activity / Dynamic Island Design Tokens
 * Soft frosted dark surfaces, rounded capsule cards, subtle glows, and approachable iOS palette.
 */

export interface ThemeTokens {
  background: string;
  backgroundSubtle: string;
  surface: string;
  surfaceSubdued: string;
  surfaceActive: string;
  surfaceHover: string;
  
  border: string;
  borderSubtle: string;
  borderStrong: string;
  borderHighlight: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;

  primary: string;
  primaryForeground: string;

  // Signature Apple Accents
  mint: string;
  mintBg: string;
  mintBorder: string;

  blue: string;
  blueBg: string;
  blueBorder: string;

  amethyst: string;
  amethystBg: string;
  amethystBorder: string;

  status: {
    success: string;
    successBg: string;
    successBorder: string;

    warning: string;
    warningBg: string;
    warningBorder: string;

    danger: string;
    dangerBg: string;
    dangerBorder: string;

    info: string;
    infoBg: string;
    infoBorder: string;

    neutral: string;
    neutralBg: string;
    neutralBorder: string;
  };

  sim: {
    sim1: string;
    sim1Bg: string;
    sim1Border: string;
    sim2: string;
    sim2Bg: string;
    sim2Border: string;
  };
}

export const darkThemeTokens: ThemeTokens = {
  // Pure OLED Deep Black & Apple System Dark Surfaces
  background: '#000000',
  backgroundSubtle: '#141416',
  surface: '#1C1C1E',
  surfaceSubdued: '#2C2C2E',
  surfaceActive: '#3A3A3C',
  surfaceHover: '#262629',

  border: 'rgba(255, 255, 255, 0.12)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderStrong: 'rgba(255, 255, 255, 0.20)',
  borderHighlight: 'rgba(255, 255, 255, 0.32)',

  textPrimary: '#FFFFFF',
  textSecondary: '#EBEBF5',
  textMuted: '#8E8E93',
  textDisabled: '#48484A',

  primary: '#FFFFFF',
  primaryForeground: '#000000',

  mint: '#30D158',
  mintBg: 'rgba(48, 209, 88, 0.15)',
  mintBorder: 'rgba(48, 209, 88, 0.30)',

  blue: '#0A84FF',
  blueBg: 'rgba(10, 132, 255, 0.15)',
  blueBorder: 'rgba(10, 132, 255, 0.30)',

  amethyst: '#BF5AF2',
  amethystBg: 'rgba(191, 90, 242, 0.15)',
  amethystBorder: 'rgba(191, 90, 242, 0.30)',

  status: {
    success: '#30D158',
    successBg: 'rgba(48, 209, 88, 0.15)',
    successBorder: 'rgba(48, 209, 88, 0.30)',

    warning: '#FF9F0A',
    warningBg: 'rgba(255, 159, 10, 0.15)',
    warningBorder: 'rgba(255, 159, 10, 0.30)',

    danger: '#FF453A',
    dangerBg: 'rgba(255, 69, 58, 0.15)',
    dangerBorder: 'rgba(255, 69, 58, 0.30)',

    info: '#64D2FF',
    infoBg: 'rgba(100, 210, 255, 0.15)',
    infoBorder: 'rgba(100, 210, 255, 0.30)',

    neutral: '#8E8E93',
    neutralBg: 'rgba(142, 142, 147, 0.15)',
    neutralBorder: 'rgba(142, 142, 147, 0.28)',
  },

  sim: {
    sim1: '#0A84FF',
    sim1Bg: 'rgba(10, 132, 255, 0.15)',
    sim1Border: 'rgba(10, 132, 255, 0.30)',

    sim2: '#BF5AF2',
    sim2Bg: 'rgba(191, 90, 242, 0.15)',
    sim2Border: 'rgba(191, 90, 242, 0.30)',
  },
};

export const lightThemeTokens: ThemeTokens = {
  // Apple System Gray 6 Light Canvas
  background: '#F2F2F7',
  backgroundSubtle: '#E5E5EA',
  surface: '#FFFFFF',
  surfaceSubdued: '#F2F2F7',
  surfaceActive: '#E5E5EA',
  surfaceHover: '#EBEBF0',

  border: 'rgba(0, 0, 0, 0.08)',
  borderSubtle: 'rgba(0, 0, 0, 0.04)',
  borderStrong: 'rgba(0, 0, 0, 0.16)',
  borderHighlight: 'rgba(0, 0, 0, 0.26)',

  textPrimary: '#000000',
  textSecondary: '#3C3C43',
  textMuted: '#8E8E93',
  textDisabled: '#C7C7CC',

  primary: '#000000',
  primaryForeground: '#FFFFFF',

  mint: '#34C759',
  mintBg: 'rgba(52, 199, 89, 0.12)',
  mintBorder: 'rgba(52, 199, 89, 0.28)',

  blue: '#007AFF',
  blueBg: 'rgba(0, 122, 255, 0.12)',
  blueBorder: 'rgba(0, 122, 255, 0.28)',

  amethyst: '#AF52DE',
  amethystBg: 'rgba(175, 82, 222, 0.12)',
  amethystBorder: 'rgba(175, 82, 222, 0.28)',

  status: {
    success: '#34C759',
    successBg: 'rgba(52, 199, 89, 0.12)',
    successBorder: 'rgba(52, 199, 89, 0.28)',

    warning: '#FF9500',
    warningBg: 'rgba(255, 149, 0, 0.12)',
    warningBorder: 'rgba(255, 149, 0, 0.28)',

    danger: '#FF3B30',
    dangerBg: 'rgba(255, 59, 48, 0.12)',
    dangerBorder: 'rgba(255, 59, 48, 0.28)',

    info: '#007AFF',
    infoBg: 'rgba(0, 122, 255, 0.12)',
    infoBorder: 'rgba(0, 122, 255, 0.28)',

    neutral: '#8E8E93',
    neutralBg: 'rgba(142, 142, 147, 0.12)',
    neutralBorder: 'rgba(142, 142, 147, 0.24)',
  },

  sim: {
    sim1: '#007AFF',
    sim1Bg: 'rgba(0, 122, 255, 0.12)',
    sim1Border: 'rgba(0, 122, 255, 0.28)',

    sim2: '#AF52DE',
    sim2Bg: 'rgba(175, 82, 222, 0.12)',
    sim2Border: 'rgba(175, 82, 222, 0.28)',
  },
};

export const BrandTheme = {
  colors: darkThemeTokens,
  radius: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 22,
    xl: 28,
    full: 9999,
  },
  typography: {
    headingTracking: -0.5,
    monoFont: 'monospace',
  },
};

export type ThemeColor =
  | 'text'
  | 'textSecondary'
  | 'background'
  | 'backgroundElement'
  | 'backgroundSelected'
  | 'tint'
  | 'icon'
  | 'tabIconDefault'
  | 'tabIconSelected';

export const Colors: Record<'light' | 'dark', Record<ThemeColor, string>> = {
  light: {
    text: '#000000',
    textSecondary: '#3C3C43',
    background: '#F2F2F7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E5E5EA',
    tint: '#34C759',
    icon: '#8E8E93',
    tabIconDefault: '#C7C7CC',
    tabIconSelected: '#34C759',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#EBEBF5',
    background: '#000000',
    backgroundElement: '#1C1C1E',
    backgroundSelected: '#2C2C2E',
    tint: '#30D158',
    icon: '#EBEBF5',
    tabIconDefault: '#8E8E93',
    tabIconSelected: '#30D158',
  },
};

export const Fonts = {
  mono: 'monospace',
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
};

export const MaxContentWidth = 800;
