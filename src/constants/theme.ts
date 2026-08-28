/**
 * ACN Design System Tokens
 * Executive, clean, editorial dark and light design system.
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

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textDisabled: string;

  primary: string;
  primaryForeground: string;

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
  background: '#09090B',
  backgroundSubtle: '#0C0C0F',
  surface: '#131318',
  surfaceSubdued: '#1A1A22',
  surfaceActive: '#242430',
  surfaceHover: '#1E1E28',

  border: 'rgba(255, 255, 255, 0.08)',
  borderSubtle: 'rgba(255, 255, 255, 0.04)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  textPrimary: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textDisabled: '#52525B',

  primary: '#FFFFFF',
  primaryForeground: '#09090B',

  status: {
    success: '#10B981',
    successBg: 'rgba(16, 185, 129, 0.12)',
    successBorder: 'rgba(16, 185, 129, 0.25)',

    warning: '#F59E0B',
    warningBg: 'rgba(245, 158, 11, 0.12)',
    warningBorder: 'rgba(245, 158, 11, 0.25)',

    danger: '#EF4444',
    dangerBg: 'rgba(239, 68, 68, 0.12)',
    dangerBorder: 'rgba(239, 68, 68, 0.25)',

    info: '#3B82F6',
    infoBg: 'rgba(59, 130, 246, 0.12)',
    infoBorder: 'rgba(59, 130, 246, 0.25)',

    neutral: '#71717A',
    neutralBg: 'rgba(113, 113, 122, 0.12)',
    neutralBorder: 'rgba(113, 113, 122, 0.25)',
  },

  sim: {
    // SIM 1: Cyan / Electric Teal
    sim1: '#06B6D4',
    sim1Bg: 'rgba(6, 182, 212, 0.14)',
    sim1Border: 'rgba(6, 182, 212, 0.28)',

    // SIM 2: Violet / Royal Purple
    sim2: '#A855F7',
    sim2Bg: 'rgba(168, 85, 247, 0.14)',
    sim2Border: 'rgba(168, 85, 247, 0.28)',
  },
};

export const lightThemeTokens: ThemeTokens = {
  background: '#FAFAFA',
  backgroundSubtle: '#F4F4F5',
  surface: '#FFFFFF',
  surfaceSubdued: '#F4F4F5',
  surfaceActive: '#E4E4E7',
  surfaceHover: '#EDEDF0',

  border: 'rgba(0, 0, 0, 0.08)',
  borderSubtle: 'rgba(0, 0, 0, 0.04)',
  borderStrong: 'rgba(0, 0, 0, 0.15)',

  textPrimary: '#09090B',
  textSecondary: '#52525B',
  textMuted: '#71717A',
  textDisabled: '#A1A1AA',

  primary: '#09090B',
  primaryForeground: '#FFFFFF',

  status: {
    success: '#059669',
    successBg: 'rgba(5, 150, 105, 0.10)',
    successBorder: 'rgba(5, 150, 105, 0.22)',

    warning: '#D97706',
    warningBg: 'rgba(217, 119, 6, 0.10)',
    warningBorder: 'rgba(217, 119, 6, 0.22)',

    danger: '#DC2626',
    dangerBg: 'rgba(220, 38, 38, 0.10)',
    dangerBorder: 'rgba(220, 38, 38, 0.22)',

    info: '#2563EB',
    infoBg: 'rgba(37, 99, 235, 0.10)',
    infoBorder: 'rgba(37, 99, 235, 0.22)',

    neutral: '#52525B',
    neutralBg: 'rgba(82, 82, 91, 0.10)',
    neutralBorder: 'rgba(82, 82, 91, 0.22)',
  },

  sim: {
    // SIM 1: Deep Cyan Teal
    sim1: '#0891B2',
    sim1Bg: 'rgba(8, 145, 178, 0.12)',
    sim1Border: 'rgba(8, 145, 178, 0.25)',

    // SIM 2: Deep Violet Purple
    sim2: '#7E22CE',
    sim2Bg: 'rgba(126, 34, 206, 0.12)',
    sim2Border: 'rgba(126, 34, 206, 0.25)',
  },
};

export const BrandTheme = {
  colors: darkThemeTokens,
  radius: {
    xs: 4,
    sm: 6,
    md: 10,
    lg: 14,
    xl: 18,
    full: 9999,
  },
  typography: {
    headingTracking: -0.4,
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
    text: '#09090B',
    textSecondary: '#71717A',
    background: '#FAFAFA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E4E4E7',
    tint: '#09090B',
    icon: '#71717A',
    tabIconDefault: '#A1A1AA',
    tabIconSelected: '#09090B',
  },
  dark: {
    text: '#FAFAFA',
    textSecondary: '#A1A1AA',
    background: '#09090B',
    backgroundElement: '#131318',
    backgroundSelected: '#1A1A22',
    tint: '#FFFFFF',
    icon: '#A1A1AA',
    tabIconDefault: '#71717A',
    tabIconSelected: '#FFFFFF',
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
