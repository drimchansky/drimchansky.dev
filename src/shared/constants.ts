export const CUSTOM_COVER_ROUTES = ['resume', 'posts']

/** The account on X, without the `@`. */
export const X_ACCOUNT = 'drimchansky'

export const THEME_STORAGE_KEY = 'color-theme'

export const colorThemeValues = ['light', 'auto', 'dark'] as const
export type ColorTheme = (typeof colorThemeValues)[number]
