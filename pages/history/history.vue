<template>
  <view class="history-page" :class="isDark ? 'theme-dark' : 'theme-light'" :style="pageStyle">
    <view class="status-bar-mask" :style="statusBarMaskStyle"></view>
    <!-- <view class="history-bg history-bg-left"></view>
    <view class="history-bg history-bg-right"></view>

    <view class="hero-card">
      <view class="hero-copy">
        <text class="hero-title">{{ partnerName }}的历史位置</text>
        <text class="hero-subtitle">支持快捷时间段和自定义时间范围，跨度越长会自动稀疏取点，但停留较久的位置会优先保留。</text>
      </view>
      <button class="refresh-btn" @click="refreshHistory">
        <text class="refresh-btn-text">刷新</text>
      </button>
    </view> -->

    <view class="filter-card">
      <view class="section-head section-head-filter">
        <text class="section-title">时间范围</text>
        <text class="filter-tip">支持快捷时间段和自定义时间范围，跨度越长会自动稀疏取点，但停留较久的位置会优先保留。</text>
      </view>

      <text class="section-meta filter-summary">{{ filterSummary }}</text>

      <view class="preset-row">
        <view
          v-for="item in presetOptions"
          :key="item.value"
          class="preset-chip"
          :class="{ active: selectedRange === item.value }"
          @click="changeRange(item.value)"
        >
          <text class="preset-chip-text">{{ item.label }}</text>
        </view>
      </view>

      <view v-if="selectedRange === 'custom'" class="custom-range-panel">
        <view class="picker-grid">
          <picker mode="date" :value="customStartDate" @change="customStartDate = $event.detail.value">
            <view class="picker-card">
              <text class="picker-label">开始日期</text>
              <text class="picker-value">{{ customStartDate }}</text>
            </view>
          </picker>
          <picker mode="time" :value="customStartTime" @change="customStartTime = $event.detail.value">
            <view class="picker-card">
              <text class="picker-label">开始时间</text>
              <text class="picker-value">{{ customStartTime }}</text>
            </view>
          </picker>
          <picker mode="date" :value="customEndDate" @change="customEndDate = $event.detail.value">
            <view class="picker-card">
              <text class="picker-label">结束日期</text>
              <text class="picker-value">{{ customEndDate }}</text>
            </view>
          </picker>
          <picker mode="time" :value="customEndTime" @change="customEndTime = $event.detail.value">
            <view class="picker-card">
              <text class="picker-label">结束时间</text>
              <text class="picker-value">{{ customEndTime }}</text>
            </view>
          </picker>
        </view>

        <view class="button-shell">
          <button class="apply-btn" @click="applyCustomRange">
            <text class="apply-btn-text">应用自定义时间</text>
          </button>
        </view>
      </view>
    </view>

    <view class="map-card">
      <view class="section-head section-head-map">
        <text class="section-title">轨迹地图</text>
        <view class="button-shell button-shell-inline">
          <button class="refresh-btn refresh-btn-inline" @click="refreshHistory">
            <text class="refresh-btn-text">刷新位置</text>
          </button>
        </view>
      </view>

      <text class="map-summary">{{ historySummary }}</text>

      <map
        id="history-map"
        class="map-component"
        :style="mapStyle"
        :latitude="safeMapCenter.latitude"
        :longitude="safeMapCenter.longitude"
        :scale="mapScale"
        :markers="markers"
        :polyline="polylines"
        :include-points="includePoints"
        :key="mapKey"
      ></map>

      <view class="legend-row" v-if="historyPoints.length > 1">
        <view class="legend-item">
          <view class="legend-dot legend-dot-start"></view>
          <text class="legend-text">最早位置</text>
        </view>
        <view class="legend-item">
          <view class="legend-line"></view>
          <text class="legend-text">时间推进</text>
        </view>
        <view class="legend-item">
          <view class="legend-dot legend-dot-end"></view>
          <text class="legend-text">最新位置</text>
        </view>
      </view>
    </view>

    <view class="timeline-card">
      <view class="section-head">
        <text class="section-title">时间线</text>
        <text class="section-meta">{{ historyPoints.length }} 条记录，停留点 {{ stayPointCount }} 个</text>
      </view>

      <view v-if="loading" class="empty-state">
        <text class="empty-text">正在加载历史位置...</text>
      </view>

      <view v-else-if="historyPoints.length === 0" class="empty-state">
        <text class="empty-text">暂时还没有对方的历史位置记录</text>
      </view>

      <scroll-view v-else class="timeline-list" scroll-y>
        <view
          class="timeline-item"
          v-for="(item, index) in timelinePoints"
          :key="item.id || `${item.updated_at}-${index}`"
        >
          <view class="timeline-index" :style="{ backgroundColor: markerColor(item.timelineColorIndex, historyPoints.length) }">
            <text class="timeline-index-text">{{ index + 1 }}</text>
          </view>
          <view class="timeline-body">
            <view class="timeline-head">
              <text class="timeline-time">{{ formatDateTime(item.updated_at) }}</text>
              <text class="timeline-badge">{{ timelineBadge(item.timelineColorIndex, historyPoints.length) }}</text>
            </view>
            <text class="timeline-address">{{ simplifyAddress(item.address) || '未知地址' }}</text>
            <text v-if="item.isStayPoint" class="timeline-stay">在这里停留了约 {{ formatStayDuration(item.stayDurationMs) }}</text>
            <text class="timeline-coords">{{ item.latitude.toFixed(6) }}, {{ item.longitude.toFixed(6) }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <floating-tab-bar current="/pages/history/history" />
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/store/user.js'
import { useThemeStore, buildThemeCssVars } from '@/store/theme.js'
import { supabase } from '@/utils/supabase.js'
import FloatingTabBar from '@/components/floating-tab-bar.vue'

const userStore = useUserStore()
const themeStore = useThemeStore()
const USE_MOCK_HISTORY = false
const HISTORY_MARKER_ICONS = {
  sage: {
    point: [
      '../../static/history-marker-dot-sage-1.svg',
      '../../static/history-marker-dot-sage-2.svg',
      '../../static/history-marker-dot-sage-3.svg',
      '../../static/history-marker-dot-sage-4.svg'
    ],
    stay: '../../static/history-marker-stay-sage.svg'
  },
  mist: {
    point: [
      '../../static/history-marker-dot-mist-1.svg',
      '../../static/history-marker-dot-mist-2.svg',
      '../../static/history-marker-dot-mist-3.svg',
      '../../static/history-marker-dot-mist-4.svg'
    ],
    stay: '../../static/history-marker-stay-mist.svg'
  },
  sand: {
    point: [
      '../../static/history-marker-dot-sand-1.svg',
      '../../static/history-marker-dot-sand-2.svg',
      '../../static/history-marker-dot-sand-3.svg',
      '../../static/history-marker-dot-sand-4.svg'
    ],
    stay: '../../static/history-marker-stay-sand.svg'
  },
  blush: {
    point: [
      '../../static/history-marker-dot-blush-1.svg',
      '../../static/history-marker-dot-blush-2.svg',
      '../../static/history-marker-dot-blush-3.svg',
      '../../static/history-marker-dot-blush-4.svg'
    ],
    stay: '../../static/history-marker-stay-blush.svg'
  }
}

const statusBarHeight = ref(20)
const loading = ref(false)
const rawHistoryPoints = ref([])
const historyPoints = ref([])
const markers = ref([])
const polylines = ref([])
const includePoints = ref([])
const mapCenter = ref({ latitude: 39.9042, longitude: 116.4074 })
const mapScale = ref(12)
const mapKey = ref(0)
const selectedRange = ref('24h')
const presetOptions = [
  { label: '6小时', value: '6h' },
  { label: '24小时', value: '24h' },
  { label: '3天', value: '3d' },
  { label: '7天', value: '7d' },
  { label: '自定义', value: 'custom' }
]
const customStartDate = ref('')
const customStartTime = ref('08:00')
const customEndDate = ref('')
const customEndTime = ref('22:00')

const isDark = computed(() => themeStore.isDark)
const themeVars = computed(() => buildThemeCssVars(themeStore.themeColors))
const pageStyle = computed(() => ({
  ...themeVars.value,
  paddingTop: `calc(${statusBarHeight.value}px + 30rpx)`
}))
const statusBarMaskStyle = computed(() => ({
  height: `${statusBarHeight.value}px`,
  backgroundColor: themeStore.themeColors.background
}))
const mapStyle = computed(() => ({
  width: '100%',
  height: '720rpx'
}))
const safeMapCenter = computed(() => mapCenter.value || { latitude: 39.9042, longitude: 116.4074 })
const partnerName = computed(() => userStore.partner?.nickname || '对方')
const stayPointCount = computed(() => historyPoints.value.filter(item => item.isStayPoint).length)
const timelinePoints = computed(() => historyPoints.value
  .map((item, index) => ({
    ...item,
    timelineColorIndex: index
  }))
  .slice()
  .reverse())
const filterSummary = computed(() => {
  if (selectedRange.value !== 'custom') {
    const current = presetOptions.find(item => item.value === selectedRange.value)
    return current?.label || '时间范围'
  }
  return `${customStartDate.value} ${customStartTime.value} - ${customEndDate.value} ${customEndTime.value}`
})
const historySummary = computed(() => {
  if (historyPoints.value.length === 0) return '暂无轨迹'
  if (historyPoints.value.length === 1) return `仅 1 个位置点，${formatDateTime(historyPoints.value[0].updated_at)}`
  return `${formatDateTime(historyPoints.value[0].updated_at)} - ${formatDateTime(historyPoints.value[historyPoints.value.length - 1].updated_at)}`
})

onShow(async () => {
  const app = getApp()
  statusBarHeight.value = app.globalData?.statusBarHeight || 20
  themeStore.applyThemeToDom()
  uni.hideTabBar({
    animation: false
  })

  if (!userStore.partner) {
    await userStore.fetchPartner()
  }

  initDefaultCustomRange()
  await loadHistory()
})

async function refreshHistory() {
  await loadHistory(true)
}

async function loadHistory(showToast = false) {
  loading.value = true

  try {
    if (USE_MOCK_HISTORY) {
      rawHistoryPoints.value = createMockHistoryPoints()
    } else {
      if (!userStore.partner?.id) {
        rawHistoryPoints.value = []
        historyPoints.value = []
        rebuildMapData()
        return
      }

      const queryConfig = getHistoryQueryConfig()
      const { data, error } = await fetchHistoryLocations({
        userId: userStore.partner.id,
        startIso: queryConfig.startIso,
        limit: queryConfig.limit
      })

      if (error) throw error

      rawHistoryPoints.value = (data || [])
        .map(item => ({
          ...item,
          latitude: Number(item.latitude),
          longitude: Number(item.longitude)
        }))
        .filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
        .reverse()
    }

    historyPoints.value = buildDisplayHistory(rawHistoryPoints.value)
    rebuildMapData()

    if (showToast) {
      uni.showToast({
        title: '历史位置已刷新',
        icon: 'success'
      })
    }
  } catch (error) {
    console.error('加载历史位置失败:', error)
    rawHistoryPoints.value = []
    historyPoints.value = []
    rebuildMapData()
    uni.showToast({
      title: '加载历史位置失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

async function fetchHistoryLocations({ userId, startIso, limit }) {
  const pageSize = 1000
  let page = 0
  let allRows = []

  while (allRows.length < limit) {
    const remaining = limit - allRows.length
    const currentPageSize = Math.min(pageSize, remaining)
    const from = page * pageSize
    const to = from + currentPageSize - 1

    const { data, error } = await supabase
      .from('locations')
      .select('id, latitude, longitude, address, updated_at')
      .eq('user_id', userId)
      .gte('updated_at', startIso)
      .order('updated_at', { ascending: false })
      .range(from, to)
    console.log('data',data);

    if (error) {
      return { data: null, error }
    }

    const rows = Array.isArray(data) ? data : []
    allRows = allRows.concat(rows)

    if (rows.length < currentPageSize) {
      break
    }

    page += 1
  }

  return { data: allRows, error: null }
}

function getHistoryQueryConfig() {
  const now = Date.now()
  let durationMs = 24 * 60 * 60 * 1000
  let startMs = now - durationMs
  let endMs = now

  if (selectedRange.value === 'custom') {
    const customStartMs = new Date(`${customStartDate.value}T${customStartTime.value}:00`).getTime()
    const customEndMs = new Date(`${customEndDate.value}T${customEndTime.value}:00`).getTime()
    startMs = Number.isFinite(customStartMs) ? customStartMs : startMs
    endMs = Number.isFinite(customEndMs) ? customEndMs : endMs
    durationMs = Math.max(endMs - startMs, 60 * 60 * 1000)
  } else {
    const presetDurationMap = {
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '3d': 3 * 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000
    }
    durationMs = presetDurationMap[selectedRange.value] || presetDurationMap['24h']
    startMs = now - durationMs
  }

  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    durationMs,
    limit: getQueryLimit(durationMs)
  }
}

function getQueryLimit(durationMs) {
  const minuteCount = Math.ceil(durationMs / (60 * 1000))
  return Math.min(Math.max(minuteCount + 240, 1000), 15000)
}

function createMockHistoryPoints() {
  const points = []
  const baseTime = Date.now() - 4 * 24 * 60 * 60 * 1000
  const route = [
    { latitude: 31.7336, longitude: 116.5232, address: '六安市金安区人民路', durationHours: 3, stepMinutes: 20, wander: 0.0022 },
    { latitude: 31.7628, longitude: 116.6175, address: '六安市裕安区解放南路', durationHours: 2.5, stepMinutes: 15, wander: 0.0018 },
    { latitude: 31.8112, longitude: 116.8094, address: '六安市舒城县城关镇', durationHours: 6, stepMinutes: 20, wander: 0.0025 },
    { latitude: 31.8615, longitude: 117.0218, address: '合肥市肥西县上派镇', durationHours: 4, stepMinutes: 18, wander: 0.0022 },
    { latitude: 31.8924, longitude: 117.1563, address: '合肥市蜀山区望江西路', durationHours: 10, stepMinutes: 25, wander: 0.0016 },
    { latitude: 31.8619, longitude: 117.2857, address: '合肥市包河区徽州大道', durationHours: 14, stepMinutes: 25, wander: 0.0017 },
    { latitude: 31.9098, longitude: 117.2272, address: '合肥市庐阳区淮河路', durationHours: 5, stepMinutes: 18, wander: 0.0018 }
  ]

  let currentTime = baseTime
  let id = 1

  route.forEach((stop, index) => {
    const pointCount = Math.max(3, Math.round((stop.durationHours * 60) / stop.stepMinutes))

    for (let step = 0; step < pointCount; step += 1) {
      const offsetSeed = (index + 1) * (step + 2)
      points.push({
        id: `mock-${id}`,
        latitude: stop.latitude + Math.sin(offsetSeed) * stop.wander,
        longitude: stop.longitude + Math.cos(offsetSeed) * stop.wander,
        address: stop.address,
        updated_at: new Date(currentTime).toISOString()
      })
      currentTime += stop.stepMinutes * 60 * 1000
      id += 1
    }

    if (index < route.length - 1) {
      const next = route[index + 1]
      for (let travelStep = 1; travelStep <= 4; travelStep += 1) {
        const ratio = travelStep / 5
        points.push({
          id: `mock-${id}`,
          latitude: stop.latitude + (next.latitude - stop.latitude) * ratio,
          longitude: stop.longitude + (next.longitude - stop.longitude) * ratio,
          address: `途中·${stop.address}前往${next.address}`,
          updated_at: new Date(currentTime).toISOString()
        })
        currentTime += 35 * 60 * 1000
        id += 1
      }
    }
  })

  return points
}

function initDefaultCustomRange() {
  const now = new Date()
  const start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  customStartDate.value = formatPickerDate(start)
  customStartTime.value = formatPickerTime(start)
  customEndDate.value = formatPickerDate(now)
  customEndTime.value = formatPickerTime(now)
}

async function changeRange(range) {
  selectedRange.value = range
  if (range !== 'custom') {
    if (USE_MOCK_HISTORY) {
      historyPoints.value = buildDisplayHistory(rawHistoryPoints.value)
      rebuildMapData()
    } else {
      await loadHistory()
    }
  }
}

function applyCustomRange() {
  const startMs = new Date(`${customStartDate.value}T${customStartTime.value}:00`).getTime()
  const endMs = new Date(`${customEndDate.value}T${customEndTime.value}:00`).getTime()

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
    uni.showToast({
      title: '请选择有效的时间范围',
      icon: 'none'
    })
    return
  }

  selectedRange.value = 'custom'
  if (USE_MOCK_HISTORY) {
    historyPoints.value = buildDisplayHistory(rawHistoryPoints.value)
    rebuildMapData()
  } else {
    loadHistory()
  }
}

function buildDisplayHistory(points) {
  if (!points || points.length === 0) return []

  const validPoints = points.filter(item => Number.isFinite(new Date(item.updated_at).getTime()))
  if (validPoints.length === 0) return []

  const range = resolveRangeBounds(validPoints)
  const inRangePoints = validPoints.filter(item => {
    const time = new Date(item.updated_at).getTime()
    return time >= range.startMs && time <= range.endMs
  })

  if (inRangePoints.length <= 2) {
    return inRangePoints
  }

  return samplePointsWithStayPriority(inRangePoints, range.durationMs)
}

function resolveRangeBounds(points) {
  const timestamps = points
    .map(item => new Date(item.updated_at).getTime())
    .filter(time => Number.isFinite(time))

  if (timestamps.length === 0) {
    const now = Date.now()
    return {
      startMs: now - 24 * 60 * 60 * 1000,
      endMs: now,
      durationMs: 24 * 60 * 60 * 1000
    }
  }

  const earliestTime = Math.min(...timestamps)
  const latestTime = Math.max(...timestamps)

  if (selectedRange.value === 'custom') {
    const startMs = new Date(`${customStartDate.value}T${customStartTime.value}:00`).getTime()
    const endMs = new Date(`${customEndDate.value}T${customEndTime.value}:00`).getTime()
    return {
      startMs,
      endMs,
      durationMs: Math.max(endMs - startMs, 0)
    }
  }

  const presetDurationMap = {
    '6h': 6 * 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '3d': 3 * 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000
  }
  const durationMs = presetDurationMap[selectedRange.value] || presetDurationMap['24h']
  return {
    startMs: Math.max(earliestTime, latestTime - durationMs),
    endMs: latestTime,
    durationMs
  }
}

function samplePointsWithStayPriority(points, durationMs) {
  const intervalMs = getSamplingInterval(durationMs)
  const keepIndexes = new Set([0, points.length - 1])
  const stayIndexes = detectStayPointIndexes(points)

  stayIndexes.forEach((_, index) => keepIndexes.add(index))

  let lastKeptTime = new Date(points[0].updated_at).getTime()
  for (let index = 1; index < points.length - 1; index += 1) {
    if (keepIndexes.has(index)) {
      lastKeptTime = new Date(points[index].updated_at).getTime()
      continue
    }

    const currentTime = new Date(points[index].updated_at).getTime()
    if (currentTime - lastKeptTime >= intervalMs) {
      keepIndexes.add(index)
      lastKeptTime = currentTime
    }
  }

  return points
    .map((item, index) => ({
      ...item,
      _index: index
    }))
    .filter(item => keepIndexes.has(item._index))
    .map(item => {
      const stayInfo = stayIndexes.get(item._index)
      return {
        ...item,
        isStayPoint: Boolean(stayInfo),
        stayDurationMs: stayInfo?.stayDurationMs || 0
      }
    })
}

function detectStayPointIndexes(points) {
  const stayMap = new Map()
  const distanceThresholdKm = 0.8
  const stayThresholdMs = 60 * 60 * 1000

  let clusterStart = 0
  for (let index = 1; index <= points.length; index += 1) {
    const prev = points[index - 1]
    const current = points[index]
    const shouldBreak = !current || getDistanceKm(prev, current) > distanceThresholdKm || prev.address !== current.address

    if (shouldBreak) {
      const startTime = new Date(points[clusterStart].updated_at).getTime()
      const endTime = new Date(points[index - 1].updated_at).getTime()
      const duration = endTime - startTime

      if (duration >= stayThresholdMs && index - clusterStart >= 3) {
        const middleIndex = Math.floor((clusterStart + index - 1) / 2)
        stayMap.set(middleIndex, { stayDurationMs: duration })
      }
      clusterStart = index
    }
  }

  return stayMap
}

function getSamplingInterval(durationMs) {
  if (durationMs <= 6 * 60 * 60 * 1000) return 10 * 60 * 1000
  if (durationMs <= 24 * 60 * 60 * 1000) return 20 * 60 * 1000
  if (durationMs <= 3 * 24 * 60 * 60 * 1000) return 60 * 60 * 1000
  if (durationMs <= 7 * 24 * 60 * 60 * 1000) return 2 * 60 * 60 * 1000
  return 4 * 60 * 60 * 1000
}

function getDistanceKm(pointA, pointB) {
  if (!pointA || !pointB) return Infinity
  const toRad = value => value * Math.PI / 180
  const earthRadiusKm = 6371
  const dLat = toRad(pointB.latitude - pointA.latitude)
  const dLng = toRad(pointB.longitude - pointA.longitude)
  const lat1 = toRad(pointA.latitude)
  const lat2 = toRad(pointB.latitude)
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return earthRadiusKm * c
}

function rebuildMapData() {
  markers.value = buildMarkers(historyPoints.value)
  polylines.value = buildGradientPolylines(historyPoints.value)
  includePoints.value = historyPoints.value.map(item => ({
    latitude: item.latitude,
    longitude: item.longitude
  }))
  updateMapViewport()
  mapKey.value += 1
}

function buildMarkers(points) {
  return points.map((item, index) => ({
    id: index + 1,
    latitude: item.latitude,
    longitude: item.longitude,
    width: item.isStayPoint ? 26 : (index === points.length - 1 ? 24 : 20),
    height: item.isStayPoint ? 26 : (index === points.length - 1 ? 24 : 20),
    iconPath: markerIconPath(item, index, points.length),
    callout: {
      content: item.isStayPoint
        ? `停留 ${formatStayDuration(item.stayDurationMs)}`
        : `${index + 1} ${formatShortTime(item.updated_at)}`,
      color: item.isStayPoint ? themeStore.themeColors.onPrimaryContainer : markerCalloutTextColor(index, points.length),
      display: item.isStayPoint ? 'ALWAYS' : 'BYCLICK',
      fontSize: 12,
      borderRadius: item.isStayPoint ? 12 : 8,
      borderWidth: item.isStayPoint ? 1 : 0,
      borderColor: item.isStayPoint ? themeStore.themeColors.outlineVariant : 'transparent',
      padding: item.isStayPoint ? 8 : 6,
      bgColor: item.isStayPoint ? themeStore.themeColors.primaryContainer : markerColor(index, points.length)
    }
  }))
}

function markerCalloutTextColor(index, total) {
  const [red, green, blue, alpha] = hexToRgba(markerColor(index, total))
  const blendedRed = Math.round((red * alpha) + (255 * (1 - alpha)))
  const blendedGreen = Math.round((green * alpha) + (255 * (1 - alpha)))
  const blendedBlue = Math.round((blue * alpha) + (255 * (1 - alpha)))
  const brightness = (blendedRed * 299 + blendedGreen * 587 + blendedBlue * 114) / 1000

  return brightness >= 170 ? themeStore.themeColors.primary : '#FFFFFF'
}

function buildGradientPolylines(points) {
  if (points.length < 2) return []

  const lines = []
  const stepsPerSegment = 8
  const totalSegments = (points.length - 1) * stepsPerSegment

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index]
    const end = points[index + 1]

    for (let step = 0; step < stepsPerSegment; step += 1) {
      const globalSegmentIndex = index * stepsPerSegment + step
      const { startRatio, endRatio } = getPolylineSegmentRatios(
        step,
        stepsPerSegment,
        globalSegmentIndex,
        totalSegments
      )

      lines.push({
        points: [
          interpolatePoint(start, end, startRatio),
          interpolatePoint(start, end, endRatio)
        ],
        color: markerColor(globalSegmentIndex, totalSegments, 0.94),
        width: 8,
        dottedLine: false,
        arrowLine: false
      })
    }
  }
  return lines
}

function getPolylineSegmentRatios(step, stepsPerSegment, globalSegmentIndex, totalSegments) {
  const rawStartRatio = step / stepsPerSegment
  const rawEndRatio = (step + 1) / stepsPerSegment
  const joinTrimRatio = 0.003
  const startRatio = globalSegmentIndex === 0 ? rawStartRatio : rawStartRatio + joinTrimRatio
  const endRatio = globalSegmentIndex === totalSegments - 1 ? rawEndRatio : rawEndRatio - joinTrimRatio

  if (endRatio <= startRatio) {
    return {
      startRatio: rawStartRatio,
      endRatio: rawEndRatio
    }
  }

  return { startRatio, endRatio }
}

function interpolatePoint(start, end, ratio) {
  return {
    latitude: start.latitude + (end.latitude - start.latitude) * ratio,
    longitude: start.longitude + (end.longitude - start.longitude) * ratio
  }
}

function markerIconPath(item, index, total) {
  const currentPaletteIcons = HISTORY_MARKER_ICONS[themeStore.currentPalette] || HISTORY_MARKER_ICONS.sage
  if (item.isStayPoint) return currentPaletteIcons.stay
  if (total <= 1) return currentPaletteIcons.point[currentPaletteIcons.point.length - 1]

  const ratio = index / (total - 1)
  const iconIndex = Math.min(
    currentPaletteIcons.point.length - 1,
    Math.floor(ratio * currentPaletteIcons.point.length)
  )
  return currentPaletteIcons.point[iconIndex]
}

function updateMapViewport() {
  const points = historyPoints.value

  if (points.length === 0) {
    mapCenter.value = { latitude: 39.9042, longitude: 116.4074 }
    mapScale.value = 12
    return
  }

  if (points.length === 1) {
    mapCenter.value = {
      latitude: points[0].latitude,
      longitude: points[0].longitude
    }
    mapScale.value = 15
    return
  }

  const latitudes = points.map(item => item.latitude)
  const longitudes = points.map(item => item.longitude)
  const minLat = Math.min(...latitudes)
  const maxLat = Math.max(...latitudes)
  const minLng = Math.min(...longitudes)
  const maxLng = Math.max(...longitudes)
  const span = Math.max(maxLat - minLat, maxLng - minLng)

  mapCenter.value = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2
  }

  if (span < 0.003) {
    mapScale.value = 17
  } else if (span < 0.01) {
    mapScale.value = 15
  } else if (span < 0.05) {
    mapScale.value = 13
  } else if (span < 0.2) {
    mapScale.value = 11
  } else {
    mapScale.value = 9
  }
}

function markerColor(index, total, alpha = 1) {
  if (total <= 1) return toHexColor(...hexToRgb(themeStore.themeColors.primary), alpha)

  const ratio = index / (total - 1)
  const emphasisRatio = Math.pow(ratio, 0.82)
  const dynamicAlpha = 0.36 + (0.64 * emphasisRatio)
  const [startR, startG, startB] = hexToRgb(themeStore.themeColors.primaryContainer)
  const [endR, endG, endB] = hexToRgb(themeStore.themeColors.primary)
  const start = { r: startR, g: startG, b: startB }
  const end = { r: endR, g: endG, b: endB }
  const r = Math.round(start.r + (end.r - start.r) * emphasisRatio)
  const g = Math.round(start.g + (end.g - start.g) * emphasisRatio)
  const b = Math.round(start.b + (end.b - start.b) * emphasisRatio)
  return toHexColor(r, g, b, Math.min(1, alpha * dynamicAlpha))
}

function hexToRgb(hex) {
  const normalized = `${hex || ''}`.replace('#', '')
  if (!/^[\dA-Fa-f]{6}$/.test(normalized)) return [127, 127, 127]
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16)
  ]
}

function hexToRgba(hex) {
  const normalized = `${hex || ''}`.replace('#', '')
  if (/^[\dA-Fa-f]{8}$/.test(normalized)) {
    return [
      parseInt(normalized.slice(0, 2), 16),
      parseInt(normalized.slice(2, 4), 16),
      parseInt(normalized.slice(4, 6), 16),
      parseInt(normalized.slice(6, 8), 16) / 255
    ]
  }

  const [red, green, blue] = hexToRgb(hex)
  return [red, green, blue, 1]
}

function toHexColor(r, g, b, alpha = 1) {
  const toHex = value => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0').toUpperCase()
  const alphaValue = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
  return `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(alphaValue)}`
}

function timelineBadge(index, total) {
  if (historyPoints.value[index]?.isStayPoint) return '停留点'
  if (index === 0) return '起点'
  if (index === total - 1) return '最新'
  return '途经'
}

function formatDateTime(value) {
  const date = new Date(value)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  return `${month}-${day} ${hour}:${minute}`
}

function formatShortTime(value) {
  const date = new Date(value)
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  return `${hour}:${minute}`
}

function formatPickerDate(value) {
  const date = new Date(value)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatPickerTime(value) {
  const date = new Date(value)
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  return `${hour}:${minute}`
}

function formatStayDuration(durationMs) {
  const totalMinutes = Math.round(durationMs / (60 * 1000))
  if (totalMinutes < 60) return `${totalMinutes} 分钟`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes === 0 ? `${hours} 小时` : `${hours} 小时 ${minutes} 分钟`
}

function simplifyAddress(address) {
  const raw = `${address || ''}`.trim()
  if (!raw) return ''

  const simplified = raw
    .replace(/^中国/, '')
    .replace(/^(?:[^省]+省)?(?:[^市]+市)?(?:[^区县]+[区县])?(?:[^镇乡街道]+(?:镇|乡|街道))?/, '')
    .trim()

  return simplified || raw
}
</script>

<style>
.history-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  padding: 30rpx;
  padding-bottom: calc(240rpx + env(safe-area-inset-bottom));
  background-color: var(--color-background);
}

.status-bar-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  z-index: 20;
  pointer-events: none;
}

.theme-dark {
  --history-gradient: var(--color-background);
  --history-panel: var(--color-surface);
  --history-panel-strong: var(--color-surface);
  --history-shadow: rgba(0, 0, 0, 0.12);
  --history-glow-a: transparent;
  --history-glow-b: transparent;
  --history-outline: var(--color-outline-variant);
}

.theme-light {
  --history-gradient: var(--color-background);
  --history-panel: var(--color-surface);
  --history-panel-strong: var(--color-surface);
  --history-shadow: rgba(17, 17, 17, 0.05);
  --history-glow-a: transparent;
  --history-glow-b: transparent;
  --history-outline: var(--color-outline-variant);
}

.history-page::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--history-gradient);
  z-index: 0;
}

.history-bg {
  display: none;
}

.history-bg-left {
  top: 120rpx;
  left: -80rpx;
  width: 250rpx;
  height: 250rpx;
  background: var(--history-glow-a);
}

.history-bg-right {
  top: 500rpx;
  right: -60rpx;
  width: 300rpx;
  height: 300rpx;
  background: var(--history-glow-b);
}

.hero-card,
.filter-card,
.map-card,
.timeline-card {
  position: relative;
  z-index: 1;
  margin-bottom: 24rpx;
  padding: 28rpx;
  border-radius: 34rpx;
  background: var(--history-panel);
  border: 1rpx solid var(--history-outline);
  box-shadow: 0 12rpx 30rpx var(--history-shadow);
}

.hero-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  background: var(--history-panel-strong);
}

.hero-copy {
  flex: 1;
  min-width: 0;
}

.hero-title {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.hero-subtitle {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: var(--color-on-surface-variant);
}

.button-shell {
  display: flex;
  width: 100%;
  padding: 8rpx;
  border-radius: 28rpx;
  background: transparent;
  border: none;
  box-shadow: none;
}

.button-shell-inline {
  width: auto;
  margin-left: auto;
}

.refresh-btn {
  flex: 1;
  height: 62rpx;
  padding: 0 28rpx;
  margin: 0;
  border: 1rpx solid var(--history-outline);
  border-radius: 22rpx;
  background: var(--color-primary-container);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.refresh-btn-inline {
  flex: 0 0 auto;
  min-width: 234rpx;
}

.refresh-btn-text {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--color-primary);
}

.preset-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12rpx;
}

.preset-chip {
  padding: 14rpx 0;
  border-radius: 999rpx;
  background: var(--color-surface-variant);
  border: 1rpx solid var(--history-outline);
}

.preset-chip.active {
  background: var(--color-primary-container);
  border-color: var(--history-outline);
  box-shadow: none;
}

.preset-chip.active .preset-chip-text {
  color: var(--color-primary);
  font-weight: 700;
}

.preset-chip-text {
  display: block;
  font-size: 22rpx;
  color: var(--color-on-surface);
  text-align: center;
}

.custom-range-panel {
  margin-top: 18rpx;
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
}

.picker-card {
  padding: 20rpx;
  border-radius: 22rpx;
  background: var(--color-surface);
  border: 1rpx solid var(--history-outline);
}

.picker-label {
  display: block;
  font-size: 20rpx;
  color: var(--color-on-surface-variant);
}

.picker-value {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: var(--color-on-surface);
  font-weight: 600;
}

.apply-btn {
  width: 100%;
  height: 60rpx;
  margin: 0;
  border: 1rpx solid var(--history-outline);
  border-radius: 22rpx;
  background: var(--color-primary-container);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.apply-btn-text {
  font-size: 24rpx;
  color: var(--color-primary);
  font-weight: 700;
}

.refresh-btn::after,
.apply-btn::after {
  border: none;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 22rpx;
}

.section-head-map {
  flex-direction: row;
  align-items: center;
  margin-right: -8rpx;
}

.section-head-filter {
  flex-direction: row;
  align-items: flex-start;
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.section-meta {
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
}

.filter-tip {
  flex: 1;
  margin-left: 24rpx;
  text-align: right;
  font-size: 20rpx;
  line-height: 1.5;
  color: var(--color-on-surface-variant);
}

.filter-summary {
  display: block;
  margin-top: -8rpx;
  margin-bottom: 18rpx;
}

.map-summary {
  display: block;
  margin-top: -8rpx;
  margin-bottom: 18rpx;
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
}

.map-component {
  width: 100%;
  height: 720rpx;
  border-radius: 28rpx;
  overflow: hidden;
}

.legend-row {
  display: flex;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 18rpx;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 12rpx 16rpx;
  border-radius: 18rpx;
  background: var(--color-surface-variant);
  border: 1rpx solid var(--history-outline);
}

.legend-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
}

.legend-dot-start {
  background: var(--color-primary-container);
}

.legend-dot-end {
  background: var(--color-primary);
}

.legend-line {
  width: 44rpx;
  height: 6rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, var(--color-primary-container), var(--color-primary));
}

.legend-text {
  font-size: 22rpx;
  color: var(--color-on-surface-variant);
}

.timeline-list {
  max-height: 720rpx;
}

.timeline-item {
  display: flex;
  gap: 18rpx;
  padding: 20rpx;
  border-radius: 24rpx;
  background: var(--color-surface);
  border: 1rpx solid var(--history-outline);
}

.timeline-item + .timeline-item {
  margin-top: 14rpx;
}

.timeline-index {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.timeline-index-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #ffffff;
}

.timeline-body {
  flex: 1;
  min-width: 0;
}

.timeline-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.timeline-time {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--color-on-surface);
}

.timeline-badge {
  flex-shrink: 0;
  font-size: 20rpx;
  color: var(--color-on-surface-variant);
}

.timeline-address {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: var(--color-on-surface);
}

.timeline-stay {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: var(--color-primary);
}

.timeline-coords {
  display: block;
  margin-top: 8rpx;
  font-size: 21rpx;
  color: var(--color-on-surface-variant);
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
  border-radius: 24rpx;
  background: rgba(255, 255, 255, 0.04);
}

.empty-text {
  font-size: 26rpx;
  color: var(--color-on-surface-variant);
}

@media (max-width: 720px) {
  .hero-card {
    flex-direction: column;
    align-items: stretch;
  }

  .refresh-btn:not(.refresh-btn-inline) {
    width: 100%;
  }

  .section-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .filter-tip {
    text-align: left;
  }

  .section-head-filter {
    flex-direction: row;
    align-items: flex-start;
    width: 100%;
  }

  .section-head-map {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  .picker-grid {
    grid-template-columns: 1fr;
  }

  .map-component {
    height: 640rpx;
  }
}
</style>
