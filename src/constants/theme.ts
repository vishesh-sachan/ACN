/**
 * ACN Teenage Engineering / Hardware Synth Design System Tokens
 * Industrial, matte, retro-futuristic telemetry instrument palette.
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

  // Signature Teenage Engineering Accent: Safety Orange & Electric Cyan
  accentOrange: string;
  accentOrangeBg: string;
  accentOrangeBorder: string;

  accentCyan: string;
  accentCyanBg: string;
  accentCyanBorder: string;

  accentLime: string;
  accentLimeBg: string;
  accentLimeBorder: string;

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
  // Anodized Matte Charcoal Chassis
  background: '#0B0C10',
  backgroundSubtle: '#101117',
  surface: '#15161E',
  surfaceSubdued: '#1C1D27',
  surfaceActive: '#262835',
  surfaceHover: '#222330',

  border: 'rgba(255, 255, 255, 0.09)',
  borderSubtle: 'rgba(255, 255, 255, 0.05)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  borderHighlight: 'rgba(255, 255, 255, 0.30)',

  textPrimary: '#F4F5F8',
  textSecondary: '#A2A5B5',
  textMuted: '#6B6F82',
  textDisabled: '#464958',

  primary: '#F4F5F8',
  primaryForeground: '#0B0C10',

  // Signature Accents
  accentOrange: '#FF5500',
  accentOrangeBg: 'rgba(255, 85, 0, 0.14)',
  accentOrangeBorder: 'rgba(255, 85, 0, 0.32)',

  accentCyan: '#00F0FF',
  accentCyanBg: 'rgba(0, 240, 255, 0.12)',
  accentCyanBorder: 'rgba(0, 240, 255, 0.30)',

  accentLime: '#CCFF00',
  accentLimeBg: 'rgba(204, 255, 0, 0.12)',
  accentLimeBorder: 'rgba(204, 255, 0, 0.28)',

  status: {
    success: '#00F0FF',
    successBg: 'rgba(0, 240, 255, 0.12)',
    successBorder: 'rgba(0, 240, 255, 0.28)',

    warning: '#FF8800',
    warningBg: 'rgba(255, 136, 0, 0.12)',
    warningBorder: 'rgba(255, 136, 0, 0.28)',

    danger: '#FF3344',
    dangerBg: 'rgba(255, 51, 68, 0.12)',
    dangerBorder: 'rgba(255, 51, 68, 0.28)',

    info: '#00E5FF',
    infoBg: 'rgba(0, 229, 255, 0.12)',
    infoBorder: 'rgba(0, 229, 255, 0.28)',

    neutral: '#6B6F82',
    neutralBg: 'rgba(107, 111, 130, 0.12)',
    neutralBorder: 'rgba(107, 111, 130, 0.25)',
  },

  sim: {
    // CH 01: Electric Cyan
    sim1: '#00F0FF',
    sim1Bg: 'rgba(0, 240, 255, 0.14)',
    sim1Border: 'rgba(0, 240, 255, 0.35)',

    // CH 02: Vivid Safety Orange
    sim2: '#FF5500',
    sim2Bg: 'rgba(255, 85, 0, 0.14)',
    sim2Border: 'rgba(255, 85, 0, 0.35)',
  },
};

export const lightThemeTokens: ThemeTokens = {
  // Industrial Bone Gray / Cream Chassis
  background: '#EAECEF',
  backgroundSubtle: '#E2E5E9',
  surface: '#FFFFFF',
  surfaceSubdued: '#F2F4F7',
  surfaceActive: '#DDE0E6',
  surfaceHover: '#E6E9EE',

  border: 'rgba(0, 0, 0, 0.12)',
  borderSubtle: 'rgba(0, 0, 0, 0.06)',
  borderStrong: 'rgba(0, 0, 0, 0.22)',
  borderHighlight: 'rgba(0, 0, 0, 0.35)',

  textPrimary: '#111216',
  textSecondary: '#4E5262',
  textMuted: '#7A7E90',
  textDisabled: '#A4A8B8',

  primary: '#111216',
  primaryForeground: '#FFFFFF',

  // Signature Accents
  accentOrange: '#FF4500',
  accentOrangeBg: 'rgba(255, 69, 0, 0.12)',
  accentOrangeBorder: 'rgba(255, 69, 0, 0.28)',

  accentCyan: '#0099AA',
  accentCyanBg: 'rgba(0, 153, 170, 0.12)',
  accentCyanBorder: 'rgba(0, 153, 170, 0.28)',

  accentLime: '#779900',
  accentLimeBg: 'rgba(119, 153, 0, 0.12)',
  accentLimeBorder: 'rgba(119, 153, 0, 0.28)',

  status: {
    success: '#0099AA',
    successBg: 'rgba(0, 153, 170, 0.10)',
    successBorder: 'rgba(0, 153, 170, 0.25)',

    warning: '#D96600',
    warningBg: 'rgba(217, 102, 0, 0.10)',
    warningBorder: 'rgba(217, 102, 0, 0.25)',

    danger: '#D91E30',
    dangerBg: 'rgba(217, 30, 48, 0.10)',
    dangerBorder: 'rgba(217, 30, 48, 0.25)',

    info: '#008899',
    infoBg: 'rgba(0, 136, 153, 0.10)',
    infoBorder: 'rgba(0, 136, 153, 0.25)',

    neutral: '#4E5262',
    neutralBg: 'rgba(78, 82, 98, 0.10)',
    neutralBorder: 'rgba(78, 82, 98, 0.22)',
  },

  sim: {
    sim1: '#0099AA',
    sim1Bg: 'rgba(0, 153, 170, 0.12)',
    sim1Border: 'rgba(0, 153, 170, 0.30)',

    sim2: '#FF4500',
    sim2Bg: 'rgba(255, 69, 0, 0.12)',
    sim2Border: 'rgba(255, 69, 0, 0.30)',
  },
};

export const BrandTheme = {
  colors: darkThemeTokens,
  radius: {
    xs: 3,
    sm: 5,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },
  typography: {
    headingTracking: 0.5,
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
    text: '#111216',
    textSecondary: '#4E5262',
    background: '#EAECEF',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#DDE0E6',
    tint: '#111216',
    icon: '#7A7E90',
    tabIconDefault: '#A4A8B8',
    tabIconSelected: '#111216',
  },
  dark: {
    text: '#F4F5F8',
    textSecondary: '#A2A5B5',
    background: '#0B0C10',
    backgroundElement: '#15161E',
    backgroundSelected: '#1C1D27',
    tint: '#00F0FF',
    icon: '#A2A5B5',
    tabIconDefault: '#6B6F82',
    tabIconSelected: '#00F0FF',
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
