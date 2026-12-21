/**
 * VetCare Design System — JS/TS Token Reference
 * Espelho semântico dos tokens CSS definidos em src/styles/tokens.css
 */
export const themeColors = {
  brand: '#15965B',
  brandPrimary: '#0F7A49',
  brandHover: '#0C643C',
  brandSubtle: '#EFFBF5',
  success: '#0F7A49',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#2563EB',
  canvas: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#1E293B',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#E2E8F0',
  // Aliases retrocompatíveis
  primary: '#0F7A49',
  background: '#F8FAFC',
  card: '#FFFFFF',
} as const;

export const appLayoutTokens = {
  sidebarWidth: 60,
  sidebarExpanded: 216,
  headerHeight: 56,
} as const;

export const webLayoutTokens = {
  containerMax: 1200,
  containerWide: 1320,
  headerHeight: 72,
} as const;
