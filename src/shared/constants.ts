export const CUSTOM_COVER_ROUTES = ['resume', 'notes']

export const THEME_STORAGE_KEY = 'color-theme'

export const colorThemeValues = ['light', 'auto', 'dark'] as const
export type ColorTheme = (typeof colorThemeValues)[number]

export const THEME_SYNC_EVENT = 'theme-control:sync'

/** Below the `sm` breakpoint the header row gives way to the menu. */
export const PHONE_QUERY = '(width < 768px)'

export const MENU_READY_EVENT = 'mobile-menu:ready'
