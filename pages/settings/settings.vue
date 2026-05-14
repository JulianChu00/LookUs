<template>
  <view class="settings-container" :style="pageStyle">
    <view class="settings-header">
      <text class="title">设置</text>
    </view>

    <view class="user-info" @click="handleUserInfo">
      <view class="user-avatar">
        <text class="avatar-text">我</text>
      </view>
      <view class="user-details">
        <text class="user-name">用户昵称</text>
        <text class="user-phone">138****8888</text>
      </view>
      <text class="arrow">›</text>
    </view>

    <view class="settings-section">
      <text class="section-title">外观</text>
      <view class="setting-item">
        <view class="item-left">
          <view class="setting-glyph glyph-moon"></view>
          <text class="item-label">深色模式</text>
        </view>
        <switch
          class="theme-switch"
          :checked="isDark"
          @change="toggleTheme"
          color="var(--color-primary-container)"
        />
      </view>
      <view class="theme-palette-card">
        <view class="theme-palette-head">
          <text class="theme-palette-title">主题色</text>
          <text class="theme-palette-meta">{{ currentPaletteMeta.label }}</text>
        </view>
        <text class="theme-palette-caption">Material You 风格的低饱和配色</text>
        <view class="theme-palette-grid">
          <view
            v-for="item in themePaletteOptions"
            :key="item.id"
            class="theme-palette-option"
            :class="{ active: currentPalette === item.id }"
            @click="selectPalette(item.id)"
          >
            <view class="theme-palette-swatch" :style="{ backgroundColor: item.preview }"></view>
            <text class="theme-palette-label">{{ item.label }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="settings-section">
      <text class="section-title">位置设置</text>
      <view class="setting-item" @click="handleLocationShare">
        <view class="item-left">
          <view class="setting-glyph glyph-pin"></view>
          <text class="item-label">位置共享</text>
        </view>
        <switch class="item-switch" :checked="locationShare" @change="toggleLocationShare" color="var(--color-primary-container)" />
      </view>
      <view class="setting-item" @click="handleLocationHistory">
        <view class="item-left">
          <view class="setting-glyph glyph-history"></view>
          <text class="item-label">历史位置</text>
        </view>
        <text class="arrow">›</text>
      </view>
      <view class="setting-item" @click="handleLocationReminder">
        <view class="item-left">
          <view class="setting-glyph glyph-bell"></view>
          <text class="item-label">位置提醒</text>
        </view>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="settings-section">
      <text class="section-title">通知设置</text>
      <view class="setting-item">
        <view class="item-left">
          <view class="setting-glyph glyph-chat"></view>
          <text class="item-label">消息通知</text>
        </view>
        <switch class="item-switch" :checked="messageNotify" @change="toggleMessageNotify" color="var(--color-primary-container)" />
      </view>
      <view class="setting-item">
        <view class="item-left">
          <view class="setting-glyph glyph-radar"></view>
          <text class="item-label">系统通知</text>
        </view>
        <switch class="item-switch" :checked="systemNotify" @change="toggleSystemNotify" color="var(--color-primary-container)" />
      </view>
    </view>

    <view class="settings-section">
      <text class="section-title">隐私设置</text>
      <view class="setting-item">
        <view class="item-left">
          <view class="setting-glyph glyph-stealth"></view>
          <text class="item-label">隐身模式</text>
        </view>
        <switch class="item-switch" :checked="stealthMode" @change="toggleStealthMode" color="var(--color-primary-container)" />
      </view>
      <view class="setting-item">
        <view class="item-left">
          <view class="setting-glyph glyph-group"></view>
          <text class="item-label">好友可见</text>
        </view>
        <switch class="item-switch" :checked="friendVisible" @change="toggleFriendVisible" color="var(--color-primary-container)" />
      </view>
    </view>

    <view class="settings-section">
      <text class="section-title">其他</text>
      <view class="setting-item" @click="handleAbout">
        <view class="item-left">
          <view class="setting-glyph glyph-info"></view>
          <text class="item-label">关于</text>
        </view>
        <text class="arrow">›</text>
      </view>
      <view class="setting-item" @click="handleHelp">
        <view class="item-left">
          <view class="setting-glyph glyph-help"></view>
          <text class="item-label">帮助与反馈</text>
        </view>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="logout-shell">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>

    <floating-tab-bar current="/pages/settings/settings" />
  </view>

</template>

<script>
import { useThemeStore, buildThemeCssVars } from '@/store/theme.js'
import {
  getNotificationPreferences,
  setMessageNotifyEnabled,
  setSystemNotifyEnabled
} from '@/utils/message-notify.js'
import FloatingTabBar from '@/components/floating-tab-bar.vue'

export default {
  components: {
    FloatingTabBar
  },
  data() {
    return {
      statusBarHeight: 20,
      locationShare: true,
      messageNotify: true,
      systemNotify: true,
      stealthMode: false,
      friendVisible: true
    }
  },
  computed: {
    isDark() {
      const themeStore = useThemeStore()
      return themeStore.isDark
    },
    currentPalette() {
      return useThemeStore().currentPalette
    },
    currentPaletteMeta() {
      return useThemeStore().currentPaletteMeta
    },
    themePaletteOptions() {
      return useThemeStore().paletteOptions
    },
    pageStyle() {
      const themeStore = useThemeStore()
      return {
        ...buildThemeCssVars(themeStore.themeColors),
        paddingTop: `${this.statusBarHeight}px`
      }
    }
  },
  onShow() {
    const app = getApp()
    this.statusBarHeight = app.globalData?.statusBarHeight || 20
    const themeStore = useThemeStore()
    themeStore.applyThemeToDom()
    uni.hideTabBar({
      animation: false
    })
    const preferences = getNotificationPreferences()
    this.messageNotify = preferences.messageNotify
    this.systemNotify = preferences.systemNotify
  },
  methods: {
    toggleTheme(e) {
      const themeStore = useThemeStore()
      themeStore.toggleTheme()
    },
    selectPalette(paletteId) {
      const themeStore = useThemeStore()
      themeStore.setPalette(paletteId)
    },
    handleUserInfo() {
      uni.showToast({
        title: '编辑资料功能待开发',
        icon: 'none'
      })
    },
    handleLocationShare() {
      this.locationShare = !this.locationShare
      uni.showToast({
        title: this.locationShare ? '位置共享已开启' : '位置共享已关闭',
        icon: 'none'
      })
    },
    handleLocationHistory() {
      uni.switchTab({
        url: '/pages/history/history'
      })
    },
    handleLocationReminder() {
      uni.showToast({
        title: '位置提醒功能待开发',
        icon: 'none'
      })
    },
    toggleLocationShare(e) {
      this.locationShare = e.detail.value
    },
    toggleMessageNotify(e) {
      this.messageNotify = e.detail.value
      setMessageNotifyEnabled(this.messageNotify)
    },
    toggleSystemNotify(e) {
      this.systemNotify = e.detail.value
      setSystemNotifyEnabled(this.systemNotify)
    },
    toggleStealthMode(e) {
      this.stealthMode = e.detail.value
    },
    toggleFriendVisible(e) {
      this.friendVisible = e.detail.value
    },
    handleAbout() {
      uni.showModal({
        title: '关于 Lookus',
        content: 'Lookus v1.0.0\n实时位置分享应用',
        showCancel: false
      })
    },
    handleHelp() {
      uni.showToast({
        title: '帮助与反馈功能待开发',
        icon: 'none'
      })
    },
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            uni.showToast({
              title: '退出登录功能待开发',
              icon: 'none'
            })
          }
        }
      })
    }
  }
}
</script>

<style>
.settings-container {
  min-height: 100vh;
  background-color: var(--color-background);
  padding-bottom: calc(250rpx + env(safe-area-inset-bottom));
}

.settings-header {
  padding: 30rpx;
  background-color: transparent;
}

.title {
  font-size: 42rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.user-info {
  display: flex;
  align-items: center;
  padding: 40rpx 30rpx;
  background-color: var(--color-surface);
  margin: 30rpx;
  border-radius: 28rpx;
  border: 1rpx solid var(--color-outline-variant);
  box-shadow: 0 10rpx 24rpx rgba(17, 17, 17, 0.04);
}

.user-avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: var(--color-primary-container);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 25rpx;
  border: 1rpx solid var(--color-outline-variant);
}

.avatar-text {
  font-size: 48rpx;
  color: var(--color-primary);
  font-weight: bold;
}

.user-details {
  flex: 1;
}

.user-name {
  font-size: 34rpx;
  color: var(--color-on-surface);
  font-weight: bold;
  display: block;
}

.user-phone {
  font-size: 26rpx;
  color: var(--color-on-surface-variant);
  margin-top: 10rpx;
  display: block;
}

.arrow {
  font-size: 40rpx;
  color: var(--color-outline);
}

.settings-section {
  margin: 30rpx;
}

.section-title {
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
  font-weight: 600;
  letter-spacing: 0.2rpx;
  display: block;
  margin-bottom: 16rpx;
  padding-left: 16rpx;
}

.setting-item {
  display: flex;
  align-items: center;
  padding: 28rpx 24rpx;
  background-color: var(--color-surface);
  border-radius: 20rpx;
  border: 1rpx solid var(--color-outline-variant);
  margin-bottom: 12rpx;
  box-shadow: 0 8rpx 20rpx rgba(17, 17, 17, 0.03);
  transition: background-color 0.2s, transform 0.2s;
}

.setting-item:active {
  background-color: var(--color-surface-variant);
  transform: scale(0.995);
}

.theme-palette-card {
  padding: 26rpx 24rpx;
  background: var(--color-surface);
  border-radius: 20rpx;
  border: 1rpx solid var(--color-outline-variant);
  box-shadow: 0 8rpx 20rpx rgba(17, 17, 17, 0.03);
}

.theme-palette-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.theme-palette-title {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-on-surface);
}

.theme-palette-meta {
  font-size: 24rpx;
  color: var(--color-primary);
  font-weight: 600;
}

.theme-palette-caption {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
}

.theme-palette-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 20rpx;
}

.theme-palette-option {
  padding: 16rpx 10rpx 14rpx;
  border-radius: 18rpx;
  border: 1rpx solid var(--color-outline-variant);
  background: var(--color-surface-variant);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
}

.theme-palette-option.active {
  border-color: var(--color-outline-variant);
  background: var(--color-primary-container);
  box-shadow: none;
}

.theme-palette-swatch {
  width: 54rpx;
  height: 54rpx;
  border-radius: 18rpx;
  box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.2);
}

.theme-palette-label {
  font-size: 22rpx;
  color: var(--color-on-surface);
  font-weight: 600;
}

.item-left {
  display: flex;
  align-items: center;
  flex: 1;
}

.item-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
}

.setting-glyph {
  position: relative;
  width: 40rpx;
  height: 40rpx;
  margin-right: 18rpx;
  border-radius: 14rpx;
  border: 1rpx solid var(--color-outline-variant);
  background: var(--color-surface-variant);
  flex-shrink: 0;
}

.setting-glyph::before,
.setting-glyph::after {
  content: '';
  position: absolute;
}

.glyph-moon::before {
  left: 10rpx;
  top: 8rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  box-shadow: 6rpx 0 0 0 var(--color-primary);
}

.glyph-pin::before {
  left: 12rpx;
  top: 7rpx;
  width: 12rpx;
  height: 18rpx;
  border-radius: 12rpx 12rpx 12rpx 0;
  border: 3rpx solid var(--color-primary);
  transform: rotate(45deg);
}

.glyph-history::before {
  inset: 9rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 50%;
}

.glyph-history::after {
  left: 19rpx;
  top: 11rpx;
  width: 3rpx;
  height: 12rpx;
  background: var(--color-primary);
  box-shadow: -6rpx 6rpx 0 0 var(--color-primary);
  transform-origin: bottom center;
}

.glyph-bell::before {
  left: 11rpx;
  top: 9rpx;
  width: 14rpx;
  height: 14rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 12rpx 12rpx 8rpx 8rpx;
  border-bottom: none;
}

.glyph-bell::after {
  left: 16rpx;
  bottom: 8rpx;
  width: 8rpx;
  height: 4rpx;
  border-radius: 999rpx;
  background: var(--color-primary);
}

.glyph-chat::before {
  left: 8rpx;
  right: 8rpx;
  top: 9rpx;
  bottom: 11rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 10rpx;
}

.glyph-chat::after {
  left: 12rpx;
  bottom: 9rpx;
  width: 8rpx;
  height: 8rpx;
  border-left: 3rpx solid var(--color-primary);
  border-bottom: 3rpx solid var(--color-primary);
  transform: rotate(-12deg);
}

.glyph-radar::before {
  inset: 8rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 50%;
}

.glyph-radar::after {
  left: 18rpx;
  top: 10rpx;
  width: 3rpx;
  height: 14rpx;
  background: var(--color-primary);
  transform: rotate(40deg);
  transform-origin: bottom center;
}

.glyph-stealth::before {
  left: 8rpx;
  right: 8rpx;
  top: 14rpx;
  height: 10rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 999rpx;
}

.glyph-stealth::after {
  left: 11rpx;
  top: 18rpx;
  width: 18rpx;
  height: 3rpx;
  background: var(--color-primary);
  transform: rotate(-28deg);
}

.glyph-group::before {
  left: 9rpx;
  top: 10rpx;
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 12rpx 0 0 0 var(--color-primary);
}

.glyph-group::after {
  left: 8rpx;
  bottom: 10rpx;
  width: 22rpx;
  height: 8rpx;
  border-radius: 999rpx 999rpx 8rpx 8rpx;
  border: 3rpx solid var(--color-primary);
  border-top: none;
}

.glyph-info::before {
  inset: 8rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 50%;
}

.glyph-info::after {
  left: 18rpx;
  top: 11rpx;
  width: 4rpx;
  height: 14rpx;
  border-radius: 999rpx;
  background: var(--color-primary);
  box-shadow: 0 -8rpx 0 -1rpx var(--color-primary);
}

.glyph-help::before {
  left: 10rpx;
  top: 8rpx;
  width: 16rpx;
  height: 16rpx;
  border: 3rpx solid var(--color-primary);
  border-radius: 50%;
}

.glyph-help::after {
  left: 18rpx;
  top: 13rpx;
  width: 4rpx;
  height: 12rpx;
  border-radius: 999rpx;
  background: var(--color-primary);
  box-shadow: 0 14rpx 0 -1rpx var(--color-primary);
}

.item-label {
  flex: 1;
  font-size: 30rpx;
  color: var(--color-on-surface);
}

.item-switch {
  transform: scale(0.85);
}

.theme-switch {
  transform: scale(0.85);
}

.logout-shell {
  margin: 50rpx 30rpx 0;
  padding: 8rpx;
  border-radius: 28rpx;
  background: transparent;
  border: none;
  box-shadow: none;
}

.logout-btn {
  margin: 0;
  height: 74rpx;
  background-color: var(--color-error-container);
  border-radius: 22rpx;
  color: var(--color-error);
  font-size: 28rpx;
  line-height: 74rpx;
  border: 1rpx solid var(--color-outline-variant);
  overflow: hidden;
}

.logout-btn::after {
  border: none;
}

@media (max-width: 720px) {
  .theme-palette-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
