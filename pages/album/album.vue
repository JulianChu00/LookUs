<template>
  <view class="album-container" :style="pageStyle">
    <view class="album-header">
      <text class="title">相册</text>
      <view class="header-actions"></view>
    </view>

    <view class="album-tabs">
      <view
        class="tab-item"
        :class="{ active: currentTab === 'my' }"
        @click="currentTab = 'my'"
      >
        我的
      </view>
      <view
        class="tab-item"
        :class="{ active: currentTab === 'shared' }"
        @click="currentTab = 'shared'"
      >
        共享
      </view>
    </view>

    <scroll-view class="photo-grid" scroll-y>
      <view class="grid" v-if="currentTab === 'my'">
        <view class="photo-item" v-for="(item, index) in myPhotos" :key="index">
          <view class="photo-placeholder">
            <text class="photo-icon"></text>
          </view>
          <view class="photo-info">
            <text class="photo-name">{{ item.name }}</text>
            <text class="photo-date">{{ item.date }}</text>
          </view>
        </view>
      </view>

      <view class="grid" v-else>
        <view class="photo-item" v-for="(item, index) in sharedPhotos" :key="index">
          <view class="photo-placeholder">
            <text class="photo-icon"></text>
          </view>
          <view class="photo-info">
            <text class="photo-name">{{ item.name }}</text>
            <text class="photo-date">{{ item.date }}</text>
          </view>
        </view>
      </view>

      <view class="empty-state" v-if="(currentTab === 'my' && myPhotos.length === 0) || (currentTab === 'shared' && sharedPhotos.length === 0)">
        <view class="empty-illustration">
          <view class="empty-frame"></view>
          <view class="empty-sun"></view>
          <view class="empty-mountain empty-mountain-back"></view>
          <view class="empty-mountain empty-mountain-front"></view>
        </view>
        <text class="empty-text">暂无照片</text>
        <text class="empty-subtext">等下一张值得收藏的瞬间出现</text>
      </view>
    </scroll-view>

    <view class="album-actions">
      <view class="action-btn">
        <text class="btn-icon"></text>
        <text>拍照</text>
      </view>
      <view class="action-btn">
        <text class="btn-icon"></text>
        <text>从相册选择</text>
      </view>
    </view>

    <floating-tab-bar current="/pages/album/album" />
  </view>

</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useThemeStore, buildThemeCssVars } from '@/store/theme.js'
import FloatingTabBar from '@/components/floating-tab-bar.vue'

const themeStore = useThemeStore()
const statusBarHeight = ref(20)
const currentTab = ref('my')
const myPhotos = ref([])
const sharedPhotos = ref([])
const pageStyle = computed(() => ({
  ...buildThemeCssVars(themeStore.themeColors),
  paddingTop: `${statusBarHeight.value}px`
}))

onShow(() => {
  const app = getApp()
  statusBarHeight.value = app.globalData?.statusBarHeight || 20
  themeStore.applyThemeToDom()
  uni.hideTabBar({
    animation: false
  })
})

function handlePhotoClick(item) {
  uni.showToast({
    title: '查看照片功能待开发',
    icon: 'none'
  })
}
</script>

<style>
.album-container {
  min-height: 100vh;
  background-color: var(--color-background);
  padding-bottom: calc(250rpx + env(safe-area-inset-bottom));
}

.album-header {
  padding: 30rpx;
  background-color: transparent;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 42rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.header-actions {
  display: flex;
  gap: 20rpx;
}

.action-icon {
  font-size: 40rpx;
}

.album-tabs {
  display: flex;
  margin: 0 30rpx;
  padding: 8rpx;
  border-radius: 28rpx;
  background: var(--color-surface);
  border: 1rpx solid var(--color-outline-variant);
  box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.14), 0 10rpx 24rpx rgba(15, 29, 34, 0.04);
}

.tab-item {
  flex: 1;
  padding: 22rpx 24rpx 28rpx;
  font-size: 28rpx;
  color: var(--color-on-surface-variant);
  position: relative;
  text-align: center;
  border-radius: 22rpx;
  font-weight: 500;
  transition: all 0.22s ease;
}

.tab-item.active {
  color: var(--color-on-primary-container);
  font-weight: 700;
  background: var(--color-primary-container);
  border: 1rpx solid var(--color-outline-variant);
  box-shadow: 0 12rpx 22rpx rgba(15, 29, 34, 0.08);
}

.tab-item.active::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 10rpx;
  width: 12rpx;
  height: 12rpx;
  margin-left: -6rpx;
  border-radius: 50%;
  background: var(--color-primary);
}

.photo-grid {
  padding: 20rpx;
  height: calc(100vh - 350rpx);
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10rpx;
}

.photo-item {
  aspect-ratio: 1;
  background-color: var(--color-surface);
  border-radius: 22rpx;
  border: 1rpx solid var(--color-outline-variant);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10rpx 26rpx rgba(15, 29, 34, 0.05);
}

.photo-placeholder {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-surface-variant);
}

.photo-icon {
  position: relative;
  width: 64rpx;
  height: 50rpx;
  border-radius: 14rpx;
  border: 3rpx solid var(--color-outline-variant);
}

.photo-icon::before {
  content: '';
  position: absolute;
  right: 10rpx;
  top: 10rpx;
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: var(--color-primary);
}

.photo-icon::after {
  content: '';
  position: absolute;
  left: 10rpx;
  bottom: 10rpx;
  width: 34rpx;
  height: 20rpx;
  border-left: 3rpx solid var(--color-primary);
  border-bottom: 3rpx solid var(--color-primary);
  transform: skewX(-28deg);
}

.photo-info {
  padding: 10rpx;
}

.photo-name {
  font-size: 22rpx;
  color: var(--color-on-surface);
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.photo-date {
  font-size: 20rpx;
  color: var(--color-outline);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
}

.empty-illustration {
  position: relative;
  width: 168rpx;
  height: 132rpx;
  margin-bottom: 28rpx;
}

.empty-frame {
  position: absolute;
  inset: 0;
  border-radius: 28rpx;
  border: 3rpx solid var(--color-outline-variant);
  background: rgba(255, 255, 255, 0.06);
}

.empty-sun {
  position: absolute;
  right: 26rpx;
  top: 24rpx;
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: var(--color-primary);
}

.empty-mountain {
  position: absolute;
  bottom: 22rpx;
  height: 0;
  border-style: solid;
}

.empty-mountain-back {
  left: 24rpx;
  border-width: 0 30rpx 34rpx 30rpx;
  border-color: transparent transparent var(--color-secondary-container) transparent;
}

.empty-mountain-front {
  left: 66rpx;
  border-width: 0 38rpx 48rpx 38rpx;
  border-color: transparent transparent var(--color-primary) transparent;
}

.empty-text {
  font-size: 32rpx;
  color: var(--color-on-surface);
  font-weight: 700;
}

.empty-subtext {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: var(--color-on-surface-variant);
}

.album-actions {
  position: fixed;
  bottom: calc(168rpx + env(safe-area-inset-bottom));
  left: 30rpx;
  right: 30rpx;
  display: flex;
  gap: 20rpx;
}

.action-btn {
  flex: 1;
  height: 80rpx;
  background: var(--color-surface);
  border-radius: 24rpx;
  border: 1rpx solid var(--color-outline-variant);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: var(--color-on-surface);
  font-size: 28rpx;
  font-weight: 600;
  box-shadow: 0 14rpx 34rpx rgba(0, 0, 0, 0.1);
}

.action-btn:first-child {
  background: var(--color-primary-container);
  color: var(--color-primary);
}

.action-btn:last-child {
  background: var(--color-surface-variant);
  color: var(--color-on-surface);
}

.btn-icon {
  position: relative;
  width: 30rpx;
  height: 30rpx;
  flex-shrink: 0;
}

.btn-icon::before,
.btn-icon::after {
  content: '';
  position: absolute;
}

.action-btn:first-child .btn-icon::before {
  inset: 5rpx;
  border: 3rpx solid currentColor;
  border-radius: 8rpx;
}

.action-btn:first-child .btn-icon::after {
  right: 2rpx;
  top: 2rpx;
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background: currentColor;
}

.action-btn:last-child .btn-icon::before {
  inset: 2rpx;
  border: 3rpx solid currentColor;
  border-radius: 7rpx;
}

.action-btn:last-child .btn-icon::after {
  left: 6rpx;
  bottom: 5rpx;
  width: 14rpx;
  height: 10rpx;
  border-left: 3rpx solid currentColor;
  border-bottom: 3rpx solid currentColor;
  transform: skewX(-26deg);
}
</style>
