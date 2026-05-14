<template>
  <view class="home-container" :class="isDark ? 'theme-dark' : 'theme-light'" :style="pageStyle">
    <view class="home-bg-glow home-bg-glow-left"></view>
    <view class="home-bg-glow home-bg-glow-right"></view>

    <view class="hero-card">
      <view class="hero-header">
        <view class="hero-user">
          <view class="hero-avatar-wrap">
            <view class="avatar">
              <text class="avatar-text">{{ userInitial }}</text>
            </view>
            <view class="hero-presence" :class="locationSharing ? 'online' : 'offline'"></view>
          </view>
          <view class="hero-user-copy">
            <text class="hero-user-name">{{ userName }}</text>
            <text class="hero-user-meta">上次更新 {{ topBarUpdateText }}</text>
          </view>
        </view>

        <view class="hero-brand">
          <text class="hero-brand-title">Lookus</text>
          <text class="hero-brand-subtitle">实时共享彼此的位置和状态</text>
        </view>

        <view class="hero-heart">
          <text class="hero-heart-icon">&hearts;</text>
        </view>
      </view>

      <view class="hero-chip-row">
        <view class="hero-chip">
          <view class="hero-chip-icon hero-chip-icon-status"></view>
          <view class="hero-chip-copy">
            <text class="hero-chip-label">对方状态</text>
            <text class="hero-chip-value">{{ partnerStatusText }}</text>
          </view>
        </view>
        <view class="hero-chip">
          <view class="hero-chip-icon hero-chip-icon-distance"></view>
          <view class="hero-chip-copy">
            <text class="hero-chip-label">你们距离</text>
            <text class="hero-chip-value">{{ distanceText }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="map-card">
      <view class="section-head section-head-map">
        <view class="section-title-wrap">
          <text class="section-title section-title-single">位置概览</text>
        </view>
        <view class="map-tools">
          <view class="action-buttons">
            <button class="action-btn action-btn-secondary" @click="refreshLocation">
              <text class="action-btn-title">刷新位置</text>
            </button>
          </view>
        </view>
      </view>

      <map
        id="map"
        class="map-component"
        :style="mapStyle"
        :latitude="mapCenter.latitude"
        :longitude="mapCenter.longitude"
        :scale="mapScale"
        :markers="markers"
        :include-points="includePoints"
        :key="mapKey"
      ></map>

      <view class="map-footer">
        <view class="map-pill map-pill-wide">
          <text class="map-pill-label">当前位置</text>
          <text class="map-pill-value">{{ currentAddress }}</text>
        </view>
      </view>
    </view>

    <view class="stats-grid">
      <view class="stat-card">
        <view class="stat-head">
          <text class="stat-label">我的电量</text>
          <view class="battery-meter" :class="myBatteryTone">
            <view class="battery-meter-fill" :style="{ width: `${Math.max(10, batteryLevel)}%` }"></view>
          </view>
        </view>
        <text class="stat-value" :class="myBatteryTone">{{ batteryLevel }}%</text>
      </view>
      <view class="stat-card">
        <view class="stat-head">
          <text class="stat-label">对方电量</text>
          <view class="battery-meter" :class="partnerBatteryTone">
            <view
              class="battery-meter-fill"
              :style="{ width: `${Math.max(10, partnerBatteryLevel ?? 10)}%` }"
            ></view>
          </view>
        </view>
        <text class="stat-value" :class="partnerBatteryTone">{{ partnerBatteryText }}</text>
      </view>
    </view>

    <floating-tab-bar current="/pages/home/home" />

  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user.js'
import { useThemeStore, buildThemeCssVars } from '@/store/theme.js'
import { supabase } from '@/utils/supabase.js'
import FloatingTabBar from '@/components/floating-tab-bar.vue'

const userStore = useUserStore()
const themeStore = useThemeStore()
const HOME_MARKER_ICONS = {
  sage: {
    me: '../../static/history-marker-stay-sage.svg',
    partner: '../../static/history-marker-dot-sage-4.svg'
  },
  mist: {
    me: '../../static/history-marker-stay-mist.svg',
    partner: '../../static/history-marker-dot-mist-4.svg'
  },
  sand: {
    me: '../../static/history-marker-stay-sand.svg',
    partner: '../../static/history-marker-dot-sand-4.svg'
  },
  blush: {
    me: '../../static/history-marker-stay-blush.svg',
    partner: '../../static/history-marker-dot-blush-4.svg'
  }
}

const statusBarHeight = ref(20)

// 响应式数据
const myLocation = ref(null)
const partnerLocation = ref(null)
const locationSharing = ref(true)
const batteryLevel = ref(85)
const partnerBatteryLevel = ref(null)
const lastUpdateTime = ref('刚刚')
const partnerOnline = ref(false)

// 地图相关
const mapCenter = ref({ latitude: 39.9042, longitude: 116.4074 })
const mapScale = ref(13)
const markers = ref([])
const mapKey = ref(0)

// 计算包含点，用于地图自动调整视角
const includePoints = computed(() => {
  const points = []
  if (myLocation.value) {
    points.push({
      latitude: myLocation.value.latitude,
      longitude: myLocation.value.longitude
    })
  }
  if (partnerLocation.value) {
    points.push({
      latitude: partnerLocation.value.latitude,
      longitude: partnerLocation.value.longitude
    })
  }
  return points
})

// 用户信息计算属性
const userName = computed(() => userStore.user?.nickname || '未知用户')
const userInitial = computed(() => userName.value.charAt(0))
const partner = computed(() => userStore.partner)
const isDark = computed(() => themeStore.isDark)
const themeVars = computed(() => buildThemeCssVars(themeStore.themeColors))
const currentHomeMarkerIcons = computed(() => HOME_MARKER_ICONS[themeStore.currentPalette] || HOME_MARKER_ICONS.sage)
const pageStyle = computed(() => ({
  ...themeVars.value,
  paddingTop: `calc(${statusBarHeight.value}px + 26rpx)`
}))
const mapStyle = computed(() => ({
  width: '100%',
  height: '680rpx'
}))
const partnerName = computed(() => partner.value?.nickname || '对方')
const topBarUpdateText = computed(() => lastUpdateTime.value === '刚刚' ? '刚刚' : lastUpdateTime.value)
const partnerStatusText = computed(() => partnerOnline.value ? `${partnerName.value}在线` : `${partnerName.value}离线`)
const partnerBatteryText = computed(() => partnerBatteryLevel.value !== null ? `${partnerBatteryLevel.value}%` : '未知')
const myBatteryTone = computed(() => resolveBatteryTone(batteryLevel.value))
const partnerBatteryTone = computed(() => resolveBatteryTone(partnerBatteryLevel.value))
const currentAddress = computed(() => myLocation.value?.address || '定位后会显示当前位置')
const distanceText = computed(() => {
  if (!myLocation.value || !partnerLocation.value) return '等待同步'
  const distance = getDistance(
    myLocation.value.latitude,
    myLocation.value.longitude,
    partnerLocation.value.latitude,
    partnerLocation.value.longitude
  )
  return distance >= 10 ? `${distance.toFixed(0)} km` : `${distance.toFixed(1)} km`
})

// 定时器
let uploadTimer = null
let fetchPartnerTimer = null

onMounted(async () => {
  console.log('首页加载，当前用户:', userStore.user)

  const app = getApp()
  statusBarHeight.value = app.globalData?.statusBarHeight || 20
  themeStore.applyThemeToDom()

  initMap()

  // 初始化用户信息
  if (!userStore.partner) {
    await userStore.fetchPartner()
  }

  // 启动位置共享
  if (locationSharing.value) {
    startLocationUpload()
  }

  // 启动获取对方位置
  startFetchPartnerLocation()

})

onShow(() => {
  themeStore.applyThemeToDom()
  uni.hideTabBar({
    animation: false
  })
})

onUnmounted(() => {
  stopLocationUpload()
  stopFetchPartnerLocation()
})

watch(
  [() => themeStore.currentPalette, () => themeStore.isDark, userName, partnerName],
  () => {
    if (!myLocation.value && !partnerLocation.value) return
    updateMarkers()
  }
)

// 启动获取对方位置
function startFetchPartnerLocation() {
  fetchPartnerLocation()
  fetchPartnerTimer = setInterval(() => {
    fetchPartnerLocation()
  }, 60000) // 每60秒获取一次对方位置
}

// 停止获取对方位置
function stopFetchPartnerLocation() {
  if (fetchPartnerTimer) {
    clearInterval(fetchPartnerTimer)
    fetchPartnerTimer = null
  }
}

// 获取对方位置
async function fetchPartnerLocation() {
  if (!partner.value) return

  try {
    // 获取对方位置
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('user_id', partner.value.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error

    // 获取对方设备状态（电量）
    const { data: statusData } = await supabase
      .from('device_status')
      .select('battery_level, is_online')
      .eq('user_id', partner.value.id)
      .maybeSingle()

    if (data) {
      partnerLocation.value = {
        latitude: data.latitude,
        longitude: data.longitude,
        updated_at: data.updated_at
      }
      partnerBatteryLevel.value = statusData?.battery_level || null
      partnerOnline.value = statusData?.is_online || false
      updateMarkers()
      updateMapCenter()
      console.log('获取到对方位置:', partnerLocation.value, '电池:', partnerBatteryLevel.value, '在线:', partnerOnline.value)
    }
  } catch (error) {
    console.error('获取对方位置失败:', error)
    partnerOnline.value = false
  }
}

// 开始位置上传
function startLocationUpload() {
  uploadMyLocation()
  uploadTimer = setInterval(() => {
    if (locationSharing.value) {
      uploadMyLocation()
    }
  }, 60000) // 每60秒上传一次
}

// 停止位置上传
function stopLocationUpload() {
  if (uploadTimer) {
    clearInterval(uploadTimer)
    uploadTimer = null
  }
}

// 获取电池信息
function getBatteryLevel() {
  return new Promise((resolve) => {
    uni.getBatteryInfo({
      success: (res) => {
        console.log('电池信息:', res)
        resolve(res.level || 100)
      },
      fail: () => {
        console.log('获取电池信息失败，使用默认值')
        resolve(100)
      }
    })
  })
}

// 上传我的位置
async function uploadMyLocation() {
  try {
    // 获取当前位置
    const location = await getCurrentLocation()
    console.log('当前位置是什么:', location)
    if (!location) return

    myLocation.value = location

    // 获取电池信息
    batteryLevel.value = await getBatteryLevel()
    console.log('当前电池电量:', batteryLevel.value)

    // 上传到数据库
    const { error } = await supabase
      .from('locations')
      .insert({
        user_id: userStore.user.id,
        latitude: location.latitude,
        longitude: location.longitude,
        address: location.address
      })

    // 同时更新设备状态（电量）
    await supabase
      .from('device_status')
      .upsert({
        user_id: userStore.user.id,
        battery_level: batteryLevel.value,
        is_online: true,
        last_seen_at: new Date().toISOString()
      }, { onConflict: 'user_id' })

    if (error) {
      console.error('上传位置失败:', error)
    } else {
      console.log('位置已上传:', location.latitude, location.longitude, location.address)
      lastUpdateTime.value = '刚刚'

      updateMarkers()
      updateMapCenter()
    }
  } catch (error) {
    console.error('获取或上传位置失败:', error)
  }
}

// 初始化地图
function initMap() {
  console.log('初始化原生地图')
  updateMapCenter()
}

// 更新地图中心点
function updateMapCenter() {
  if (myLocation.value && partnerLocation.value) {
    // 计算两人位置的中心点
    const lat = (myLocation.value.latitude + partnerLocation.value.latitude) / 2
    const lng = (myLocation.value.longitude + partnerLocation.value.longitude) / 2
    mapCenter.value = { latitude: lat, longitude: lng }

    // 计算两点之间的距离（km）
    const distance = getDistance(
      myLocation.value.latitude, myLocation.value.longitude,
      partnerLocation.value.latitude, partnerLocation.value.longitude
    )
    console.log('两人距离:', distance.toFixed(2), 'km')
  } else if (myLocation.value) {
    mapCenter.value = {
      latitude: myLocation.value.latitude,
      longitude: myLocation.value.longitude
    }
    mapScale.value = 15
  }
}

// 计算两点之间的距离（单位：km）
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // 地球半径（km）
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// 更新所有标记
function updateMarkers() {
  const newMarkers = []

  // 添加我的位置标记
  if (myLocation.value) {
    newMarkers.push({
      id: 1,
      latitude: myLocation.value.latitude,
      longitude: myLocation.value.longitude,
      iconPath: currentHomeMarkerIcons.value.me,
      width: 28,
      height: 28,
      callout: buildHomeMarkerCallout({
        content: '我的位置',
        bgColor: themeStore.themeColors.primaryContainer,
        color: themeStore.themeColors.onPrimaryContainer
      })
    })
  }

  // 添加对方位置标记
  if (partnerLocation.value) {
    newMarkers.push({
      id: 2,
      latitude: partnerLocation.value.latitude,
      longitude: partnerLocation.value.longitude,
      iconPath: currentHomeMarkerIcons.value.partner,
      width: 22,
      height: 22,
      callout: buildHomeMarkerCallout({
        content: partner.value?.nickname || '对方',
        bgColor: themeStore.themeColors.secondaryContainer,
        color: themeStore.themeColors.onSecondaryContainer
      })
    })
  }

  markers.value = newMarkers
  console.log('更新标记:', newMarkers)
}

function buildHomeMarkerCallout({ content, bgColor, color }) {
  return {
    content,
    color,
    display: 'ALWAYS',
    fontSize: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: themeStore.themeColors.outlineVariant,
    padding: 8,
    bgColor
  }
}

function buildLocationAddress(res) {
  console.log('res',res);
  if (!res) return ''

  if (typeof res.address === 'string' && res.address.trim()) {
    return res.address.trim()
  }

  const addressInfo = res.address && typeof res.address === 'object' ? res.address : null
  const addressParts = [
    addressInfo?.province || res.province || '',
    addressInfo?.city || res.city || '',
    addressInfo?.district || res.district || '',
    addressInfo?.poiName || res.poiName || ''
  ].filter(Boolean)

  if (addressParts.length > 0) {
    return addressParts.join('')
  }

  if (typeof res.errMsg === 'string' && res.errMsg.includes('ok')) {
    return '已获取当前位置'
  }

  return '未知位置'
}

// 获取当前位置
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    uni.getLocation({
      type: 'gcj02',
      geocode: true,
      success: (res) => {
        console.log('获取真实位置成功:', res)

        if (!isValidCoordinate(res.latitude, res.longitude)) {
          console.warn('定位返回了无效坐标，跳过上传:', res.latitude, res.longitude)
          uni.showToast({
            title: '定位结果异常，已跳过上传',
            icon: 'none'
          })
          resolve(null)
          return
        }

        const address = buildLocationAddress(res)
        resolve({
          latitude: res.latitude,
          longitude: res.longitude,
          address
        })
      },
      fail: (err) => {
        console.error('获取位置失败，详细错误:', JSON.stringify(err))
        uni.showToast({
          title: '获取位置失败，使用默认位置',
          icon: 'none'
        })
        resolve({
          latitude: 39.9042,
          longitude: 116.4074,
          address: '北京市'
        })
      }
    })
  })
}

function isValidCoordinate(latitude, longitude) {
  const lat = Number(latitude)
  const lng = Number(longitude)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return false
  }

  if (lat === 0 && lng === 0) {
    return false
  }

  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

// 刷新位置
async function refreshLocation() {
  uni.showLoading({ title: '刷新中...' })
  console.log('开始刷新位置...')

  // 先获取对方位置（确保地图能正确缩放）
  await fetchPartnerLocation()

  // 再上传自己的位置
  await uploadMyLocation()

  // 再次更新地图（确保中心点和缩放正确）
  updateMarkers()
  updateMapCenter()
  mapKey.value++ // 强制刷新地图

  console.log('刷新完成，我的位置:', myLocation.value, '对方位置:', partnerLocation.value)

  uni.hideLoading()
  uni.showToast({
    title: '位置已刷新',
    icon: 'success'
  })
}

function resolveBatteryTone(level) {
  if (level === null || level === undefined || Number.isNaN(Number(level))) return 'battery-tone-neutral'
  if (Number(level) <= 20) return 'battery-tone-low'
  if (Number(level) <= 45) return 'battery-tone-mid'
  return 'battery-tone-high'
}
</script>

<style>
.home-container {
  position: relative;
  overflow: hidden;
  height: 100vh;
  min-height: 100vh;
  box-sizing: border-box;
  background-color: var(--color-background);
  padding: 30rpx;
  padding-bottom: calc(240rpx + env(safe-area-inset-bottom));
}

.theme-dark {
  --lookus-page-gradient: var(--color-background);
  --lookus-glass-bg: var(--color-surface);
  --lookus-glass-strong: var(--color-surface);
  --lookus-glow-a: transparent;
  --lookus-glow-b: transparent;
  --lookus-shadow: rgba(0, 0, 0, 0.14);
  --lookus-accent: var(--color-primary);
  --lookus-accent-strong: var(--color-primary);
  --lookus-chip-bg: var(--color-surface-variant);
  --lookus-outline: var(--color-outline-variant);
  --lookus-avatar-ring: var(--color-outline-variant);
}

.theme-light {
  --lookus-page-gradient: var(--color-background);
  --lookus-glass-bg: var(--color-surface);
  --lookus-glass-strong: var(--color-surface);
  --lookus-glow-a: transparent;
  --lookus-glow-b: transparent;
  --lookus-shadow: rgba(17, 17, 17, 0.05);
  --lookus-accent: var(--color-primary);
  --lookus-accent-strong: var(--color-primary);
  --lookus-chip-bg: var(--color-surface-variant);
  --lookus-outline: var(--color-outline-variant);
  --lookus-avatar-ring: var(--color-outline-variant);
}

.home-container::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--lookus-page-gradient);
  z-index: 0;
}

.home-bg-glow {
  display: none;
}

.home-bg-glow-left {
  top: 70rpx;
  left: -80rpx;
  width: 240rpx;
  height: 240rpx;
  background: var(--lookus-glow-a);
}

.home-bg-glow-right {
  top: 360rpx;
  right: -70rpx;
  width: 280rpx;
  height: 280rpx;
  background: var(--lookus-glow-b);
}

.hero-card,
.map-card,
.details-card,
.history-section,
.stat-card,
.action-btn {
  position: relative;
  z-index: 1;
}

.hero-card {
  padding: 20rpx 22rpx;
  margin-bottom: 24rpx;
  border-radius: 30rpx;
  background: var(--lookus-glass-strong);
  border: 1rpx solid var(--lookus-outline);
  box-shadow: 0 14rpx 40rpx var(--lookus-shadow);
  -webkit-backdrop-filter: blur(26rpx);
  backdrop-filter: blur(26rpx);
}

.hero-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.hero-user {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.hero-avatar-wrap {
  position: relative;
  margin-right: 14rpx;
}

.hero-user-copy {
  flex: 1;
  min-width: 0;
}

.hero-user-name {
  display: block;
  font-size: 28rpx;
  line-height: 1.2;
  font-weight: 700;
  color: var(--color-on-surface);
}

.hero-user-meta {
  display: block;
  margin-top: 2rpx;
  font-size: 18rpx;
  color: var(--color-on-surface-variant);
}

.hero-brand {
  min-width: 0;
  text-align: center;
}

.hero-brand-title {
  display: block;
  flex-shrink: 0;
  font-size: 28rpx;
  font-weight: 700;
  letter-spacing: 0.4rpx;
  color: var(--lookus-accent);
}

.hero-brand-subtitle {
  display: block;
  margin-top: 4rpx;
  font-size: 18rpx;
  color: var(--color-on-surface-variant);
}

.hero-heart {
  width: 50rpx;
  height: 50rpx;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1rpx solid var(--lookus-outline);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--lookus-chip-bg);
}

.hero-heart-icon {
  color: var(--lookus-accent);
  font-size: 28rpx;
  line-height: 1;
}

.hero-presence {
  position: absolute;
  right: 0;
  bottom: 2rpx;
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  border: 3rpx solid var(--lookus-glass-strong);
}

.hero-presence.online {
  background: var(--color-tertiary);
}

.hero-presence.offline {
  background: #DADADA;
}

.avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: var(--color-primary-container);
  border: 1rpx solid var(--lookus-avatar-ring);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-text {
  font-size: 24rpx;
  color: var(--lookus-accent);
  font-weight: bold;
}

.hero-chip-row {
  display: flex;
  gap: 10rpx;
  margin-top: 10rpx;
  flex-wrap: wrap;
}

.hero-chip {
  flex: 1;
  min-width: 180rpx;
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 8rpx 2rpx;
}

.hero-chip-copy {
  min-width: 0;
}

.hero-chip-icon {
  position: relative;
  width: 42rpx;
  height: 42rpx;
  flex-shrink: 0;
  border-radius: 14rpx;
  background: var(--color-primary-container);
  border: 1rpx solid var(--lookus-outline);
}

.hero-chip-icon::before,
.hero-chip-icon::after {
  content: '';
  position: absolute;
}

.hero-chip-icon-status::before {
  left: 12rpx;
  top: 10rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: var(--color-primary);
}

.hero-chip-icon-status::after {
  right: 8rpx;
  bottom: 8rpx;
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background: var(--color-tertiary);
  box-shadow: 0 0 0 4rpx var(--color-tertiary-container);
}

.hero-chip-icon-distance::before {
  left: 13rpx;
  top: 8rpx;
  width: 12rpx;
  height: 18rpx;
  border-radius: 12rpx 12rpx 12rpx 0;
  border: 3rpx solid var(--color-primary);
  transform: rotate(45deg);
}

.hero-chip-icon-distance::after {
  left: 17rpx;
  top: 15rpx;
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background: var(--color-primary);
}

.hero-chip-label {
  display: block;
  font-size: 18rpx;
  color: var(--color-on-surface-variant);
  text-transform: uppercase;
  letter-spacing: 1rpx;
}

.hero-chip-value {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: var(--color-on-surface);
  font-weight: 700;
}

.map-card,
.details-card,
.history-section {
  margin-bottom: 26rpx;
  padding: 28rpx;
  border-radius: 34rpx;
  background: var(--lookus-glass-bg);
  border: 1rpx solid var(--lookus-outline);
  box-shadow: 0 12rpx 32rpx var(--lookus-shadow);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 22rpx;
}

.section-title-wrap {
  flex: 1;
  min-width: 0;
}

.section-head-map {
  align-items: center;
}

.map-tools {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.section-title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.section-title-single {
  white-space: nowrap;
}

.map-component {
  width: 100%;
  height: 680rpx;
  border-radius: 28rpx;
  overflow: hidden;
}

.map-footer {
  display: flex;
  gap: 16rpx;
  margin-top: 18rpx;
}

.map-pill {
  flex: 1;
  min-width: 0;
  padding: 18rpx 20rpx;
  border-radius: 22rpx;
  background: var(--lookus-chip-bg);
  border: 1rpx solid var(--lookus-outline);
}

.map-pill-wide {
  flex: 1.5;
}

.map-pill-label {
  display: block;
  font-size: 20rpx;
  color: var(--color-on-surface-variant);
}

.map-pill-value {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: var(--color-on-surface);
  line-height: 1.4;
}

.stats-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-bottom: 26rpx;
}

.stat-card {
  padding: 22rpx;
  border-radius: 28rpx;
  background: var(--lookus-glass-bg);
  border: 1rpx solid var(--lookus-outline);
  box-shadow: 0 12rpx 32rpx var(--lookus-shadow);
}

.stat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}

.stat-label {
  display: block;
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
}

.battery-meter {
  position: relative;
  width: 76rpx;
  height: 22rpx;
  border-radius: 999rpx;
  border: 1rpx solid var(--lookus-outline);
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  flex-shrink: 0;
}

.battery-meter-fill {
  height: 100%;
  border-radius: inherit;
  background: currentColor;
}

.stat-value {
  display: block;
  margin-top: 10rpx;
  font-size: 30rpx;
  line-height: 1.2;
  color: var(--color-on-surface);
  font-weight: 700;
}

.battery-tone-high {
  color: var(--color-primary);
}

.battery-tone-mid {
  color: var(--color-tertiary);
}

.battery-tone-low {
  color: #d96b63;
}

.battery-tone-neutral {
  color: var(--color-on-surface-variant);
}

.action-buttons {
  display: flex;
  gap: 12rpx;
  padding: 8rpx;
  border-radius: 28rpx;
  background: transparent;
  border: none;
  box-shadow: none;
}

.action-btn {
  flex: 0 0 auto;
  min-height: 64rpx;
  padding: 0 26rpx;
  margin: 0;
  border-radius: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid var(--lookus-outline);
  line-height: 1.3;
  overflow: hidden;
}

.action-btn-secondary {
  background: var(--color-primary-container);
  color: var(--color-primary);
  box-shadow: 0 10rpx 20rpx rgba(15, 29, 34, 0.06);
}

.action-btn-title {
  display: block;
  font-size: 24rpx;
  font-weight: 700;
  color: currentColor;
}

.action-btn::after {
  border: none;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  gap: 24rpx;
  padding: 18rpx 0;
}

.detail-row:not(:last-child) {
  border-bottom: 1rpx solid var(--color-outline-variant);
}

.detail-label {
  flex-shrink: 0;
  font-size: 24rpx;
  color: var(--color-on-surface-variant);
}

.detail-value {
  text-align: right;
  font-size: 24rpx;
  line-height: 1.5;
  color: var(--color-on-surface);
}

@media (max-width: 720px) {
  .map-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-brand {
    flex: 1;
    text-align: center;
  }

  .map-tools {
    width: auto;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
  }

  .map-component {
    height: 620rpx;
  }
}
</style>
