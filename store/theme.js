import { defineStore } from 'pinia'

const THEME_MODE_KEY = 'lookus_theme'
const THEME_PALETTE_KEY = 'lookus_theme_palette'

function toCssVarName(key) {
  return `--color-${key.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`)}`
}

function syncStatusBar(themeName, colors) {
  const frontColor = themeName === 'dark' ? '#ffffff' : '#000000'

  try {
    if (typeof uni.setNavigationBarColor === 'function') {
      uni.setNavigationBarColor({
        frontColor,
        backgroundColor: colors.surface,
        animation: {
          duration: 0,
          timingFunc: 'linear'
        }
      })
    }
  } catch (e) {
    console.warn('设置导航栏颜色失败:', e.message)
  }

  // #ifdef APP-PLUS
  try {
    if (typeof plus !== 'undefined' && plus.navigator) {
      plus.navigator.setStatusBarStyle(themeName === 'dark' ? 'light' : 'dark')
      if (typeof plus.navigator.setStatusBarBackground === 'function') {
        plus.navigator.setStatusBarBackground(colors.surface)
      }
    }
  } catch (e) {
    console.warn('设置状态栏样式失败:', e.message)
  }
  // #endif
}

function applyThemeToElement(el, themeName, colors, cssVars) {
  if (!el || typeof el !== 'object') return

  if (typeof el.setAttribute === 'function') {
    el.setAttribute('data-theme', themeName)
  }

  const style = el.style
  if (!style || typeof style !== 'object') return

  if (typeof style.setProperty === 'function') {
    Object.keys(cssVars).forEach(key => {
      if (key.startsWith('--')) {
        style.setProperty(key, cssVars[key])
      }
    })
    style.setProperty('background-color', colors.background)
    style.setProperty('color', colors.onSurface)
    return
  }

  style.backgroundColor = colors.background
  style.color = colors.onSurface
}

export function buildThemeCssVars(colors) {
  const vars = {}
  Object.keys(colors).forEach(key => {
    vars[toCssVarName(key)] = colors[key]
  })
  vars.backgroundColor = colors.background
  vars.color = colors.onSurface
  return vars
}

function createThemeScheme(colors) {
  return {
    colors
  }
}

const lightNeutralColors = {
  error: '#C75B5B',
  errorContainer: '#FCE7E7',
  onError: '#FFFFFF',
  onErrorContainer: '#7D2C2C',
  background: '#F8F8F8',
  onBackground: '#1F1F1F',
  surface: '#FFFFFF',
  onSurface: '#1F1F1F',
  surfaceVariant: '#F2F2F2',
  onSurfaceVariant: '#999999',
  outline: '#D6D6D6',
  outlineVariant: '#EEEEEE',
  shadow: '#111111',
  scrim: '#000000',
  inverseSurface: '#2A2A2A',
  inverseOnSurface: '#FFFFFF'
}

const darkNeutralColors = {
  error: '#FFB4AB',
  errorContainer: '#5B2020',
  onError: '#602D2D',
  onErrorContainer: '#FCE7E7',
  background: '#111214',
  onBackground: '#F5F5F5',
  surface: '#1A1C1F',
  onSurface: '#F5F5F5',
  surfaceVariant: '#24272B',
  onSurfaceVariant: '#A1A1AA',
  outline: '#3C4047',
  outlineVariant: '#2F3338',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#FFFFFF',
  inverseOnSurface: '#1F1F1F'
}

function createPalette(config) {
  return {
    light: createThemeScheme({
      ...lightNeutralColors,
      primary: config.lightPrimary,
      primaryContainer: config.lightPrimaryContainer,
      onPrimary: '#FFFFFF',
      onPrimaryContainer: config.lightOnPrimaryContainer,
      secondary: config.lightSecondary,
      secondaryContainer: config.lightSecondaryContainer,
      onSecondary: '#FFFFFF',
      onSecondaryContainer: config.lightOnSecondaryContainer,
      tertiary: config.lightTertiary,
      tertiaryContainer: config.lightTertiaryContainer,
      onTertiary: '#FFFFFF',
      onTertiaryContainer: config.lightOnTertiaryContainer,
      inversePrimary: config.darkPrimary
    }),
    dark: createThemeScheme({
      ...darkNeutralColors,
      primary: config.darkPrimary,
      primaryContainer: config.darkPrimaryContainer,
      onPrimary: config.darkOnPrimary,
      onPrimaryContainer: config.darkOnPrimaryContainer,
      secondary: config.darkSecondary,
      secondaryContainer: config.darkSecondaryContainer,
      onSecondary: config.darkOnSecondary,
      onSecondaryContainer: config.darkOnSecondaryContainer,
      tertiary: config.darkTertiary,
      tertiaryContainer: config.darkTertiaryContainer,
      onTertiary: config.darkOnTertiary,
      onTertiaryContainer: config.darkOnTertiaryContainer,
      inversePrimary: config.lightPrimary
    })
  }
}

const paletteOptions = [
  { id: 'sage', label: '雾苔', preview: '#5E7763' },
  { id: 'mist', label: '雾蓝', preview: '#627A97' },
  { id: 'sand', label: '暖砂', preview: '#8B705A' },
  { id: 'blush', label: '藕粉', preview: '#8C6E7A' }
]

const themePalettes = {
  sage: createPalette({
    lightPrimary: '#5E7763',
    lightPrimaryContainer: '#E7F0E8',
    lightOnPrimaryContainer: '#324735',
    lightSecondary: '#708575',
    lightSecondaryContainer: '#EEF5EF',
    lightOnSecondaryContainer: '#3A4A3C',
    lightTertiary: '#8C9C91',
    lightTertiaryContainer: '#F0F5F1',
    lightOnTertiaryContainer: '#465148',
    darkPrimary: '#D5E3D6',
    darkPrimaryContainer: '#304034',
    darkOnPrimary: '#243027',
    darkOnPrimaryContainer: '#E7F0E8',
    darkSecondary: '#D9E2DA',
    darkSecondaryContainer: '#364038',
    darkOnSecondary: '#253026',
    darkOnSecondaryContainer: '#EEF5EF',
    darkTertiary: '#D3DDD5',
    darkTertiaryContainer: '#3B453D',
    darkOnTertiary: '#283128',
    darkOnTertiaryContainer: '#F0F5F1'
  }),
  mist: createPalette({
    lightPrimary: '#627A97',
    lightPrimaryContainer: '#E8EFF7',
    lightOnPrimaryContainer: '#314863',
    lightSecondary: '#7588A1',
    lightSecondaryContainer: '#EEF3F8',
    lightOnSecondaryContainer: '#3C5065',
    lightTertiary: '#8F9EB1',
    lightTertiaryContainer: '#F2F5F8',
    lightOnTertiaryContainer: '#495969',
    darkPrimary: '#D6E1ED',
    darkPrimaryContainer: '#313E4E',
    darkOnPrimary: '#263341',
    darkOnPrimaryContainer: '#E8EFF7',
    darkSecondary: '#DAE3EA',
    darkSecondaryContainer: '#37424F',
    darkOnSecondary: '#283340',
    darkOnSecondaryContainer: '#EEF3F8',
    darkTertiary: '#DCE3E9',
    darkTertiaryContainer: '#3A444C',
    darkOnTertiary: '#29333A',
    darkOnTertiaryContainer: '#F2F5F8'
  }),
  sand: createPalette({
    lightPrimary: '#8B705A',
    lightPrimaryContainer: '#F5ECE6',
    lightOnPrimaryContainer: '#5B4331',
    lightSecondary: '#9E816D',
    lightSecondaryContainer: '#F8F0EA',
    lightOnSecondaryContainer: '#674C3A',
    lightTertiary: '#B19986',
    lightTertiaryContainer: '#FAF3EE',
    lightOnTertiaryContainer: '#6F594A',
    darkPrimary: '#E8D8CB',
    darkPrimaryContainer: '#4A3B31',
    darkOnPrimary: '#3A2C24',
    darkOnPrimaryContainer: '#F5ECE6',
    darkSecondary: '#ECDDD2',
    darkSecondaryContainer: '#534239',
    darkOnSecondary: '#3D2F27',
    darkOnSecondaryContainer: '#F8F0EA',
    darkTertiary: '#EEE1D8',
    darkTertiaryContainer: '#5A483E',
    darkOnTertiary: '#42342C',
    darkOnTertiaryContainer: '#FAF3EE'
  }),
  blush: createPalette({
    lightPrimary: '#8C6E7A',
    lightPrimaryContainer: '#F6ECEF',
    lightOnPrimaryContainer: '#5A414B',
    lightSecondary: '#A1848F',
    lightSecondaryContainer: '#F9EFF2',
    lightOnSecondaryContainer: '#6A4D58',
    lightTertiary: '#B89EA9',
    lightTertiaryContainer: '#FBF3F5',
    lightOnTertiaryContainer: '#735965',
    darkPrimary: '#E8D8DE',
    darkPrimaryContainer: '#4A3940',
    darkOnPrimary: '#392B31',
    darkOnPrimaryContainer: '#F6ECEF',
    darkSecondary: '#ECDEE3',
    darkSecondaryContainer: '#534047',
    darkOnSecondary: '#3D2E34',
    darkOnSecondaryContainer: '#F9EFF2',
    darkTertiary: '#F0E3E7',
    darkTertiaryContainer: '#5A464E',
    darkOnTertiary: '#433238',
    darkOnTertiaryContainer: '#FBF3F5'
  })
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    currentTheme: 'light',
    currentPalette: 'sage',
    paletteOptions,
    themePalettes
  }),

  getters: {
    themeColors: (state) => state.themePalettes[state.currentPalette][state.currentTheme].colors,
    isDark: (state) => state.currentTheme === 'dark',
    currentPaletteMeta: (state) => state.paletteOptions.find(item => item.id === state.currentPalette) || state.paletteOptions[0]
  },

  actions: {
    init() {
      const savedTheme = uni.getStorageSync(THEME_MODE_KEY)
      const savedPalette = uni.getStorageSync(THEME_PALETTE_KEY)

      this.currentTheme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'light'
      this.currentPalette = this.themePalettes[savedPalette] ? savedPalette : 'sage'
      this.applyThemeToDom()
    },

    toggleTheme() {
      this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark'
      this.applyThemeToDom()
    },

    setTheme(themeName) {
      if (themeName === 'light' || themeName === 'dark') {
        this.currentTheme = themeName
        this.applyThemeToDom()
      }
    },

    setPalette(paletteId) {
      if (this.themePalettes[paletteId]) {
        this.currentPalette = paletteId
        this.applyThemeToDom()
      }
    },

    applyThemeToDom() {
      const colors = this.themeColors
      const themeName = this.currentTheme
      const cssVars = buildThemeCssVars(colors)

      uni.setStorageSync(THEME_MODE_KEY, themeName)
      uni.setStorageSync(THEME_PALETTE_KEY, this.currentPalette)

      try {
        if (typeof document !== 'undefined') {
          const root = document.documentElement
          root.setAttribute('data-theme', themeName)
          root.setAttribute('data-palette', this.currentPalette)
          Object.keys(cssVars).forEach(key => {
            if (key.startsWith('--')) {
              root.style.setProperty(key, cssVars[key])
            }
          })
          document.body?.setAttribute('data-theme', themeName)
          document.body?.setAttribute('data-palette', this.currentPalette)
          document.body?.style.setProperty('background-color', colors.background)
          document.body?.style.setProperty('color', colors.onSurface)
        }
      } catch (e) {
        console.warn('直接设置document样式失败:', e.message)
      }

      try {
        const pages = getCurrentPages()
        if (pages && pages.length > 0) {
          pages.forEach(page => {
            if (page && page.$vm) {
              page.$vm.$data._theme = themeName
              applyThemeToElement(page.$el, themeName, colors, cssVars)
            }
          })
        }
      } catch (e) {
        console.warn('通过页面栈设置样式失败:', e.message)
      }

      try {
        if (typeof document !== 'undefined') {
          const pageElements = document.querySelectorAll('page')
          pageElements.forEach(pageEl => {
            applyThemeToElement(pageEl, themeName, colors, cssVars)
          })
        }
      } catch (e) {
        console.warn('设置page元素样式失败:', e.message)
      }

      uni.$emit('themeChange', {
        theme: themeName,
        palette: this.currentPalette,
        colors
      })

      try {
        if (typeof uni.setTabBarStyle === 'function') {
          uni.setTabBarStyle({
            color: colors.onSurfaceVariant,
            selectedColor: colors.primary,
            backgroundColor: colors.surface,
            borderStyle: themeName === 'dark' ? 'white' : 'black'
          })
        }
      } catch (e) {
        console.warn('设置 tabBar 样式失败:', e.message)
      }

      syncStatusBar(themeName, colors)

      setTimeout(() => {
        if (typeof document !== 'undefined') {
          const pageElements = document.querySelectorAll('page')
          if (pageElements.length > 0) {
            pageElements.forEach(pageEl => {
              applyThemeToElement(pageEl, themeName, colors, cssVars)
            })
          }
        }
      }, 50)

      if (typeof document !== 'undefined') {
        document.documentElement.offsetHeight
      }
    }
  }
})
