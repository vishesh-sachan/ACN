/**
 * ACN Brandesk Editorial Design Tokens
 * Clean, modern, minimalist dark-first theme system.
 */

export const BrandTheme = {
  colors: {
    // Canvas & Backgrounds
    background: '#09090B',
    backgroundSubtle: '#0C0C0F',
    
    // Surfaces & Containers
    surface: '#131318',
    surfaceSubdued: '#1A1A22',
    surfaceActive: '#242430',
    surfaceHover: '#1E1E28',
    
    // Hairline Borders
    border: 'rgba(255, 255, 255, 0.08)',
    borderSubtle: 'rgba(255, 255, 255, 0.04)',
    borderStrong: 'rgba(255, 255, 255, 0.15)',
    borderHighlight: 'rgba(255, 255, 255, 0.25)',

    // Foreground / Typography
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    textDisabled: '#52525B',

    // Primary Accents
    primary: '#FFFFFF',
    primaryForeground: '#09090B',

    // Semantic Status Tokens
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

    // Badges & Accents
    sim1: '#6366F1',
    sim2: '#EC4899',
  },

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
    backgroundElement: '#F4F4F5',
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
