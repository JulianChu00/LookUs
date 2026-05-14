<template>
  <view v-if="!hidden" class="floating-tabbar" :class="themeClass" :style="shellStyle">
    <view
      v-for="item in tabs"
      :key="item.path"
      class="tab-cell"
      @click="switchTo(item.path)"
    >
      <view class="tab-core" :class="{ 'tab-core-active': isActive(item.path) }">
        <view class="tab-icon" :class="[iconClass(item.icon), { 'tab-icon-active': isActive(item.path) }]">
          <template v-if="item.icon === 'home'">
            <view class="icon-home-roof"></view>
            <view class="icon-home-body"></view>
            <view class="icon-home-door"></view>
          </template>

          <template v-else-if="item.icon === 'history'">
            <view class="icon-clock-ring"></view>
            <view class="icon-clock-hand icon-clock-hand-hour"></view>
            <view class="icon-clock-hand icon-clock-hand-minute"></view>
            <view class="icon-clock-center"></view>
          </template>

          <template v-else-if="item.icon === 'chat'">
            <view class="icon-chat-bubble"></view>
            <view class="icon-chat-tail"></view>
            <view class="icon-chat-line icon-chat-line-top"></view>
            <view class="icon-chat-line icon-chat-line-bottom"></view>
          </template>

          <template v-else-if="item.icon === 'album'">
            <view class="icon-album-frame"></view>
            <view class="icon-album-sun"></view>
            <view class="icon-album-slope icon-album-slope-left"></view>
            <view class="icon-album-slope icon-album-slope-right"></view>
          </template>

          <template v-else-if="item.icon === 'settings'">
            <view class="icon-slider-track icon-slider-track-top"></view>
            <view class="icon-slider-track icon-slider-track-middle"></view>
            <view class="icon-slider-track icon-slider-track-bottom"></view>
            <view class="icon-slider-knob icon-slider-knob-top"></view>
            <view class="icon-slider-knob icon-slider-knob-middle"></view>
            <view class="icon-slider-knob icon-slider-knob-bottom"></view>
          </template>
        </view>
        <view v-if="isActive(item.path)" class="tab-active-dot"></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useThemeStore } from '@/store/theme.js'

const props = defineProps({
  current: {
    type: String,
    default: ''
  },
  hidden: {
    type: Boolean,
    default: false
  }
})

const themeStore = useThemeStore()
const safeAreaBottom = ref(0)
const tabs = [
  { path: '/pages/home/home', icon: 'home' },
  { path: '/pages/history/history', icon: 'history' },
  { path: '/pages/chat/chat', icon: 'chat' },
  { path: '/pages/album/album', icon: 'album' },
  { path: '/pages/settings/settings', icon: 'settings' }
]

const themeClass = computed(() => themeStore.isDark ? 'floating-tabbar-dark' : 'floating-tabbar-light')

function hexToRgba(hex, alpha) {
  const normalized = hex.replace('#', '')
  const fullHex = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized
  const colorValue = parseInt(fullHex, 16)
  const red = (colorValue >> 16) & 255
  const green = (colorValue >> 8) & 255
  const blue = colorValue & 255

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

const shellStyle = computed(() => {
  const colors = themeStore.themeColors
  const isDark = themeStore.isDark

  return {
    paddingBottom: `${Math.max(safeAreaBottom.value, 10)}px`,
    '--tab-shell-bg': hexToRgba(colors.surface, isDark ? 0.92 : 0.96),
    '--tab-shell-border': hexToRgba(isDark ? colors.outline : colors.outlineVariant, isDark ? 0.52 : 0.82),
    '--tab-shell-shadow': `0 18rpx 48rpx ${hexToRgba(colors.shadow, isDark ? 0.3 : 0.12)}, inset 0 1rpx 0 ${hexToRgba(isDark ? colors.onSurface : '#ffffff', isDark ? 0.08 : 0.72)}`,
    '--tab-icon-color': hexToRgba(colors.onSurfaceVariant, isDark ? 0.92 : 0.88),
    '--tab-active-bg': hexToRgba(colors.primaryContainer, isDark ? 0.8 : 0.96),
    '--tab-active-shadow': `inset 0 1rpx 0 ${hexToRgba(isDark ? colors.onSurface : '#ffffff', isDark ? 0.08 : 0.82)}, 0 10rpx 22rpx ${hexToRgba(colors.shadow, isDark ? 0.24 : 0.1)}`,
    '--tab-icon-active': isDark ? colors.onPrimaryContainer : colors.primary,
    '--tab-dot-color': colors.primary
  }
})

onMounted(() => {
  const systemInfo = uni.getSystemInfoSync()
  safeAreaBottom.value = systemInfo.safeAreaInsets?.bottom || 0
  uni.hideTabBar({
    animation: false
  })
})

function isActive(path) {
  return props.current === path
}

function iconClass(icon) {
  return `tab-icon-${icon}`
}

function switchTo(path) {
  if (props.current === path) return

  uni.switchTab({
    url: path
  })
}
</script>

<style>
.floating-tabbar {
  position: fixed;
  left: 22rpx;
  right: 22rpx;
  bottom: 18rpx;
  z-index: 260;
  display: flex;
  align-items: center;
  gap: 4rpx;
  padding-left: 14rpx;
  padding-right: 14rpx;
  padding-top: 14rpx;
  border-radius: 999rpx;
  background: var(--tab-shell-bg);
  border: 1rpx solid var(--tab-shell-border);
  box-shadow: var(--tab-shell-shadow);
  -webkit-backdrop-filter: blur(32px) saturate(160%);
  backdrop-filter: blur(32px) saturate(160%);
}

.tab-cell {
  flex: 1;
  display: flex;
  justify-content: center;
}

.tab-core {
  width: 88rpx;
  height: 78rpx;
  border-radius: 999rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: all 0.22s ease;
}

.tab-core-active {
  width: 98rpx;
  background: var(--tab-active-bg);
  box-shadow: var(--tab-active-shadow);
}

.tab-icon {
  position: relative;
  width: 44rpx;
  height: 44rpx;
  color: var(--tab-icon-color);
  transition: color 0.22s ease, transform 0.22s ease;
}

.tab-icon-active {
  color: var(--tab-icon-active);
  transform: translateY(-2rpx) scale(1.04);
}

.tab-active-dot {
  width: 10rpx;
  height: 10rpx;
  margin-top: 6rpx;
  border-radius: 50%;
  background: var(--tab-dot-color);
}

.tab-icon-home,
.tab-icon-history,
.tab-icon-chat,
.tab-icon-album,
.tab-icon-settings {
  position: relative;
}

.icon-home-roof {
  position: absolute;
  left: 10rpx;
  top: 6rpx;
  width: 22rpx;
  height: 22rpx;
  border-top: 4rpx solid currentColor;
  border-left: 4rpx solid currentColor;
  border-radius: 6rpx 0 0 0;
  transform: rotate(45deg);
}

.icon-home-body {
  position: absolute;
  left: 8rpx;
  bottom: 4rpx;
  width: 26rpx;
  height: 18rpx;
  border: 4rpx solid currentColor;
  border-top: none;
  border-radius: 0 0 8rpx 8rpx;
}

.icon-home-door {
  position: absolute;
  left: 18rpx;
  bottom: 4rpx;
  width: 6rpx;
  height: 11rpx;
  background: currentColor;
  border-radius: 5rpx 5rpx 0 0;
}

.icon-clock-ring {
  position: absolute;
  inset: 4rpx;
  border: 4rpx solid currentColor;
  border-radius: 50%;
}

.icon-clock-hand {
  position: absolute;
  left: 50%;
  bottom: 50%;
  width: 4rpx;
  background: currentColor;
  border-radius: 999rpx;
  transform-origin: center bottom;
}

.icon-clock-hand-hour {
  height: 12rpx;
  margin-left: -2rpx;
}

.icon-clock-hand-minute {
  height: 15rpx;
  margin-left: -2rpx;
  transform: rotate(48deg);
}

.icon-clock-center {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 6rpx;
  height: 6rpx;
  margin-left: -3rpx;
  margin-top: -3rpx;
  border-radius: 50%;
  background: currentColor;
}

.icon-chat-bubble {
  position: absolute;
  left: 5rpx;
  right: 7rpx;
  top: 7rpx;
  bottom: 11rpx;
  border: 4rpx solid currentColor;
  border-radius: 14rpx;
}

.icon-chat-tail {
  position: absolute;
  left: 12rpx;
  bottom: 6rpx;
  width: 12rpx;
  height: 12rpx;
  border-left: 4rpx solid currentColor;
  border-bottom: 4rpx solid currentColor;
  border-bottom-left-radius: 6rpx;
  transform: skewX(-12deg) rotate(-12deg);
}

.icon-chat-line {
  position: absolute;
  left: 14rpx;
  height: 4rpx;
  background: currentColor;
  border-radius: 999rpx;
}

.icon-chat-line-top {
  top: 15rpx;
  width: 16rpx;
}

.icon-chat-line-bottom {
  top: 23rpx;
  width: 11rpx;
}

.icon-album-frame {
  position: absolute;
  inset: 5rpx;
  border: 4rpx solid currentColor;
  border-radius: 10rpx;
}

.icon-album-sun {
  position: absolute;
  top: 12rpx;
  right: 11rpx;
  width: 7rpx;
  height: 7rpx;
  border-radius: 50%;
  background: currentColor;
}

.icon-album-slope {
  position: absolute;
  height: 4rpx;
  background: currentColor;
  border-radius: 999rpx;
  transform-origin: left center;
}

.icon-album-slope-left {
  left: 12rpx;
  bottom: 14rpx;
  width: 12rpx;
  transform: rotate(-28deg);
}

.icon-album-slope-right {
  left: 20rpx;
  bottom: 13rpx;
  width: 14rpx;
  transform: rotate(26deg);
}

.icon-slider-track {
  position: absolute;
  left: 8rpx;
  right: 8rpx;
  height: 4rpx;
  border-radius: 999rpx;
  background: currentColor;
}

.icon-slider-track-top {
  top: 10rpx;
}

.icon-slider-track-middle {
  top: 20rpx;
}

.icon-slider-track-bottom {
  top: 30rpx;
}

.icon-slider-knob {
  position: absolute;
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: currentColor;
  margin-top: -3rpx;
}

.icon-slider-knob-top {
  top: 10rpx;
  left: 24rpx;
}

.icon-slider-knob-middle {
  top: 20rpx;
  left: 12rpx;
}

.icon-slider-knob-bottom {
  top: 30rpx;
  left: 28rpx;
}
</style>
