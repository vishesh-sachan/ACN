/**
 * ACN Linear / Raycast High-Tech Minimalist Design Tokens
 * Dark mode OLED, titanium surfaces, electric mint (#00F5D4) pulse.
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

  // Signature Linear Accents: Electric Mint & Amethyst
  mint: string;
  mintBg: string;
  mintBorder: string;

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
  // Pitch OLED Canvas & Titanium Slate Surfaces
  background: '#08090C',
  backgroundSubtle: '#0E1015',
  surface: '#12141C',
  surfaceSubdued: '#181B26',
  surfaceActive: '#222636',
  surfaceHover: '#1D212E',

  border: 'rgba(255, 255, 255, 0.08)',
  borderSubtle: 'rgba(255, 255, 255, 0.04)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  borderHighlight: 'rgba(255, 255, 255, 0.28)',

  textPrimary: '#FFFFFF',
  textSecondary: '#949CAE',
  textMuted: '#5E6578',
  textDisabled: '#3D4252',

  primary: '#FFFFFF',
  primaryForeground: '#08090C',

  mint: '#00F5D4',
  mintBg: 'rgba(0, 245, 212, 0.12)',
  mintBorder: 'rgba(0, 245, 212, 0.28)',

  amethyst: '#A78BFA',
  amethystBg: 'rgba(167, 139, 250, 0.12)',
  amethystBorder: 'rgba(167, 139, 250, 0.28)',

  status: {
    success: '#00F5D4',
    successBg: 'rgba(0, 245, 212, 0.12)',
    successBorder: 'rgba(0, 245, 212, 0.28)',

    warning: '#F59E0B',
    warningBg: 'rgba(245, 158, 11, 0.12)',
    warningBorder: 'rgba(245, 158, 11, 0.28)',

    danger: '#F43F5E',
    dangerBg: 'rgba(244, 63, 94, 0.12)',
    dangerBorder: 'rgba(244, 63, 94, 0.28)',

    info: '#38BDF8',
    infoBg: 'rgba(56, 189, 248, 0.12)',
    infoBorder: 'rgba(56, 189, 248, 0.28)',

    neutral: '#5E6578',
    neutralBg: 'rgba(94, 101, 120, 0.12)',
    neutralBorder: 'rgba(94, 101, 120, 0.24)',
  },

  sim: {
    sim1: '#00F5D4',
    sim1Bg: 'rgba(0, 245, 212, 0.12)',
    sim1Border: 'rgba(0, 245, 212, 0.28)',

    sim2: '#A78BFA',
    sim2Bg: 'rgba(167, 139, 250, 0.12)',
    sim2Border: 'rgba(167, 139, 250, 0.28)',
  },
};

export const lightThemeTokens: ThemeTokens = {
  // Titanium Pearl Canvas
  background: '#F8F9FB',
  backgroundSubtle: '#F0F2F6',
  surface: '#FFFFFF',
  surfaceSubdued: '#F1F3F7',
  surfaceActive: '#E2E6EF',
  surfaceHover: '#EAEFF8',

  border: 'rgba(0, 0, 0, 0.08)',
  borderSubtle: 'rgba(0, 0, 0, 0.04)',
  borderStrong: 'rgba(0, 0, 0, 0.16)',
  borderHighlight: 'rgba(0, 0, 0, 0.28)',

  textPrimary: '#0C0D12',
  textSecondary: '#4A5064',
  textMuted: '#7D8498',
  textDisabled: '#A8AFBF',

  primary: '#0C0D12',
  primaryForeground: '#FFFFFF',

  mint: '#059669',
  mintBg: 'rgba(5, 150, 105, 0.10)',
  mintBorder: 'rgba(5, 150, 105, 0.25)',

  amethyst: '#7C3AED',
  amethystBg: 'rgba(124, 58, 237, 0.10)',
  amethystBorder: 'rgba(124, 58, 237, 0.25)',

  status: {
    success: '#059669',
    successBg: 'rgba(5, 150, 105, 0.10)',
    successBorder: 'rgba(5, 150, 105, 0.25)',

    warning: '#D97706',
    warningBg: 'rgba(217, 119, 6, 0.10)',
    warningBorder: 'rgba(217, 119, 6, 0.25)',

    danger: '#E11D48',
    dangerBg: 'rgba(225, 29, 72, 0.10)',
    dangerBorder: 'rgba(225, 29, 72, 0.25)',

    info: '#0284C7',
    infoBg: 'rgba(2, 132, 199, 0.10)',
    infoBorder: 'rgba(2, 132, 199, 0.25)',

    neutral: '#4A5064',
    neutralBg: 'rgba(74, 80, 100, 0.10)',
    neutralBorder: 'rgba(74, 80, 100, 0.20)',
  },

  sim: {
    sim1: '#059669',
    sim1Bg: 'rgba(5, 150, 105, 0.10)',
    sim1Border: 'rgba(5, 150, 105, 0.25)',

    sim2: '#7C3AED',
    sim2Bg: 'rgba(124, 58, 237, 0.10)',
    sim2Border: 'rgba(124, 58, 237, 0.25)',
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
    text: '#0C0D12',
    textSecondary: '#4A5064',
    background: '#F8F9FB',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E2E6EF',
    tint: '#059669',
    icon: '#7D8498',
    tabIconDefault: '#A8AFBF',
    tabIconSelected: '#059669',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#949CAE',
    background: '#08090C',
    backgroundElement: '#12141C',
    backgroundSelected: '#181B26',
    tint: '#00F5D4',
    icon: '#949CAE',
    tabIconDefault: '#5E6578',
    tabIconSelected: '#00F5D4',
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
