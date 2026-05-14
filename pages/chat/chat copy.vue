<template>
  <view class="chat-page" :class="themeStore.isDark ? 'chat-dark' : 'chat-light'" :style="pageStyle">
    <view class="chat-header" :style="{ paddingTop: `${statusBarHeight}px` }">
      <view class="header-bar">
        <text class="header-back" @click="goBack">‹</text>
        <text class="header-title">{{ partnerName }}</text>
        <text class="header-menu">⋮</text>
      </view>
    </view>

    <scroll-view
      class="chat-scroll"
      scroll-y
      :scroll-into-view="scrollIntoView"
      :style="scrollStyle"
      :show-scrollbar="false"
    >
      <view class="chat-list">
        <view
          v-for="(group, groupIndex) in groupedMessages"
          :key="`group-${groupIndex}`"
          class="date-group"
        >
          <view class="date-divider">
            <text class="date-divider-text">{{ group.label }}</text>
          </view>

          <view
            v-for="(message, index) in group.items"
            :key="message.id || `${groupIndex}-${index}`"
            class="message-row"
            :class="message.isMine ? 'message-row-mine' : 'message-row-other'"
            :id="message.anchorId"
          >
            <view v-if="!message.isMine" class="avatar avatar-other">
              <text class="avatar-text">{{ partnerInitial }}</text>
            </view>

            <view class="bubble-wrap" :class="message.isMine ? 'bubble-wrap-mine' : 'bubble-wrap-other'">
              <view class="bubble" :class="message.isMine ? 'bubble-mine' : 'bubble-other'">
                <text class="bubble-text">{{ message.content }}</text>
              </view>
            </view>

          </view>
        </view>
      </view>
    </scroll-view>

    <view class="composer-shell" :style="composerShellStyle">
      <view class="composer">
        <input
          class="composer-input"
          type="text"
          v-model="messageText"
          placeholder="写私信..."
          placeholder-class="composer-placeholder"
          confirm-type="send"
          :adjust-position="false"
          @focus="handleFocus"
          @blur="handleBlur"
          @confirm="sendMessage"
        />
        <button
          class="send-btn"
          :class="{ 'send-btn-disabled': sending || !messageText.trim() }"
          @click="sendMessage"
          :disabled="sending || !messageText.trim()"
        >
          发送
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/store/user.js'
import { useThemeStore, buildThemeCssVars } from '@/store/theme.js'
import { supabase } from '@/utils/supabase.js'

export default {
  data() {
    return {
      statusBarHeight: 20,
      safeAreaBottom: 0,
      messageText: '',
      messages: [],
      sending: false,
      scrollIntoView: '',
      inputBarHeight: 108,
      messageChannel: null,
      pollInterval: null,
      lastPollTime: null,
      keyboardHeight: 0,
      keyboardHeightChangeCallback: null
    }
  },
  computed: {
    themeStore() {
      return useThemeStore()
    },
    userStore() {
      return useUserStore()
    },
    currentUser() {
      return this.userStore.user || {}
    },
    partner() {
      return this.userStore.partner || {}
    },
    partnerName() {
      return this.partner.nickname || '对方'
    },
    partnerInitial() {
      return this.partnerName.charAt(0)
    },
    pageStyle() {
      return {
        ...buildThemeCssVars(this.themeStore.themeColors)
      }
    },
    headerHeightPx() {
      return this.statusBarHeight + uni.upx2px(88)
    },
    composerHeightPx() {
      // 包括composer-shell的1rpx边框高度
      return uni.upx2px(this.inputBarHeight + 1) + this.safeAreaBottom
    },
    customTabBarOffsetPx() {
      if (this.keyboardHeight > 0) return 0
      // return uni.upx2px(164) + this.safeAreaBottom
      return 0
    },
    scrollStyle() {
      const adjustedKeyboardHeight = this.keyboardHeight > 0 ? Math.max(0, this.keyboardHeight - this.safeAreaBottom) : 0
      return {
        top: `${this.headerHeightPx}px`,
        bottom: `${this.composerHeightPx + adjustedKeyboardHeight + this.customTabBarOffsetPx}px`
      }
    },
    composerShellStyle() {
      const adjustedBottom = this.keyboardHeight > 0 ? Math.max(0, this.keyboardHeight - this.safeAreaBottom) : 0
      return {
        bottom: `${adjustedBottom + this.customTabBarOffsetPx}px`
      }
    },
    normalizedMessages() {
      return this.messages.map((item, index) => ({
        ...item,
        isMine: item.sender_id === this.currentUser.id,
        anchorId: `msg-${index}`
      }))
    },
    groupedMessages() {
      const groups = []

      this.normalizedMessages.forEach(message => {
        const label = this.formatDateLabel(message.created_at)
        const lastGroup = groups[groups.length - 1]

        if (!lastGroup || lastGroup.label !== label) {
          groups.push({
            label,
            items: [message]
          })
        } else {
          lastGroup.items.push(message)
        }
      })

      return groups
    }
  },
  async onShow() {
    const app = getApp()
    this.statusBarHeight = app.globalData?.statusBarHeight || 20
    const systemInfo = uni.getSystemInfoSync()
    this.safeAreaBottom = systemInfo.safeAreaInsets?.bottom || 0
    this.themeStore.applyThemeToDom()
    uni.hideTabBar({
      animation: false
    })

    if (!this.userStore.partner) {
      await this.userStore.fetchPartner()
    }

    await this.loadMessages()
    this.setupMessageListener()

    // 监听键盘高度变化
    this.keyboardHeightChangeCallback = (res) => {
      this.handleKeyboardHeightChange(res.height)
    }
    uni.onKeyboardHeightChange(this.keyboardHeightChangeCallback)
  },
  onHide() {
    this.cleanupMessageListener()

    // 移除键盘高度监听
    if (this.keyboardHeightChangeCallback) {
      // 尝试移除监听，某些平台可能不支持off方法
      if (typeof uni.offKeyboardHeightChange === 'function') {
        uni.offKeyboardHeightChange(this.keyboardHeightChangeCallback)
      }
      this.keyboardHeightChangeCallback = null
    }

    // 重置键盘高度
    this.keyboardHeight = 0
  },
  onUnload() {
    this.cleanupMessageListener()

    // 移除键盘高度监听
    if (this.keyboardHeightChangeCallback) {
      // 尝试移除监听，某些平台可能不支持off方法
      if (typeof uni.offKeyboardHeightChange === 'function') {
        uni.offKeyboardHeightChange(this.keyboardHeightChangeCallback)
      }
      this.keyboardHeightChangeCallback = null
    }

    // 重置键盘高度
    this.keyboardHeight = 0
  },
  methods: {
    goBack() {
      uni.switchTab({
        url: '/pages/home/home'
      })
    },
    handleFocus() {
      // 确保安全区域值已获取
      if (this.safeAreaBottom === undefined || this.safeAreaBottom === null) {
        const systemInfo = uni.getSystemInfoSync()
        this.safeAreaBottom = systemInfo.safeAreaInsets?.bottom || 0
      }

      this.$nextTick(() => {
        this.scrollToBottom()
      })
    },
    handleBlur() {
      // 输入框失去焦点时，重置键盘高度为0
      this.keyboardHeight = 0
    },
    handleKeyboardHeightChange(height) {
      console.log('键盘高度变化:', height, '当前安全区域:', this.safeAreaBottom)

      // 确保安全区域值已获取（某些设备上可能需要在键盘弹出时重新获取）
      if (height > 0 && (this.safeAreaBottom === undefined || this.safeAreaBottom === null || this.safeAreaBottom === 0)) {
        const systemInfo = uni.getSystemInfoSync()
        this.safeAreaBottom = systemInfo.safeAreaInsets?.bottom || 0
        console.log('重新获取安全区域:', this.safeAreaBottom)
      }

      this.keyboardHeight = 0
      // 键盘高度变化时，确保滚动到底部显示最新消息
      // 添加小延迟确保界面已完全调整
      setTimeout(() => {
        this.$nextTick(() => {
        this.scrollToBottom()
        })
      }, 50)
    },
    async loadMessages() {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .order('created_at', { ascending: true })
          .limit(200)

        if (error) throw error

        const partnerId = this.partner?.id
        this.messages = (data || []).filter(item => {
          if (!partnerId) return item.sender_id === this.currentUser.id
          return item.sender_id === this.currentUser.id || item.sender_id === partnerId
        })

        // 设置最后轮询时间为最新消息的时间戳加1毫秒，避免漏掉相同时间戳的消息
        if (this.messages.length > 0) {
          const lastMessage = this.messages[this.messages.length - 1]
          const lastTime = new Date(lastMessage.created_at)
          lastTime.setMilliseconds(lastTime.getMilliseconds() + 1)
          this.lastPollTime = lastTime.toISOString()
        } else {
          this.lastPollTime = new Date().toISOString()
        }

        this.$nextTick(() => {
          this.scrollToBottom()
        })
      } catch (error) {
        console.error('加载消息失败:', error)
        this.messages = []
        this.lastPollTime = new Date().toISOString()
      }
    },
    setupMessageListener() {
      // 清理之前的监听
      this.cleanupMessageListener()

      // 设置轮询定时器，每3秒检查一次新消息
      this.pollInterval = setInterval(() => {
        this.pollForNewMessages()
      }, 3000)

      // 立即检查一次新消息
      this.pollForNewMessages()
    },
    async pollForNewMessages() {
      if (!this.lastPollTime) {
        // 如果没有最后轮询时间，使用当前时间减1分钟
        const oneMinuteAgo = new Date(Date.now() - 60000).toISOString()
        this.lastPollTime = oneMinuteAgo
      }

      try {
        const partnerId = this.partner?.id

        // 查询 lastPollTime 之后的消息（使用gt避免重复获取相同时间戳的消息）
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .gt('created_at', this.lastPollTime)
          .order('created_at', { ascending: true })

        if (error) throw error

        // 过滤只保留当前用户或伙伴的消息
        const newMessages = (data || []).filter(item => {
          if (!partnerId) return item.sender_id === this.currentUser.id
          return item.sender_id === this.currentUser.id || item.sender_id === partnerId
        })

        if (newMessages.length > 0) {
          // 添加新消息到列表中，避免重复
          newMessages.forEach(message => {
            const exists = this.messages.some(msg => msg.id === message.id)
            if (!exists) {
              this.messages.push(message)
            }
          })

          // 更新最后轮询时间为最新消息的时间戳加1毫秒，避免漏掉相同时间戳的消息
          const latestMessage = newMessages[newMessages.length - 1]
          const latestTime = new Date(latestMessage.created_at)
          latestTime.setMilliseconds(latestTime.getMilliseconds() + 1)
          this.lastPollTime = latestTime.toISOString()

          this.$nextTick(() => {
            this.scrollToBottom()
          })
        }
      } catch (error) {
        console.error('轮询新消息失败:', error)
      }
    },

    cleanupMessageListener() {
      // 清理模拟的WebSocket通道
      if (this.messageChannel) {
        supabase.removeChannel(this.messageChannel)
        this.messageChannel = null
      }

      // 清理轮询定时器
      if (this.pollInterval) {
        clearInterval(this.pollInterval)
        this.pollInterval = null
      }
    },
    async sendMessage() {
      const content = this.messageText.trim()
      if (!content || this.sending) return

      this.sending = true

      try {
        const payload = {
          sender_id: this.currentUser.id,
          content,
          type: 'text'
        }

        const { data, error } = await supabase
          .from('messages')
          .insert(payload)

        if (error) throw error

        const inserted = Array.isArray(data) ? data[0] : data
        const newMessage = inserted || {
          ...payload,
          id: `local-${Date.now()}`,
          created_at: new Date().toISOString()
        }
        this.messages.push(newMessage)
        this.messageText = ''

        // 更新最后轮询时间为新消息的时间戳加1毫秒
        const newTime = new Date(newMessage.created_at)
        newTime.setMilliseconds(newTime.getMilliseconds() + 1)
        this.lastPollTime = newTime.toISOString()

        this.$nextTick(() => {
          this.scrollToBottom()
        })
      } catch (error) {
        console.error('发送消息失败:', error)
        uni.showToast({
          title: '发送失败，请稍后再试',
          icon: 'none'
        })
      } finally {
        this.sending = false
      }
    },
    scrollToBottom() {
      const last = this.normalizedMessages[this.normalizedMessages.length - 1]
      if (!last) return

      this.scrollIntoView = ''
      this.$nextTick(() => {
        this.scrollIntoView = last.anchorId
      })
    },
    formatDateLabel(value) {
      if (!value) return '今天'
      const date = new Date(value)
      const year = date.getFullYear()
      const month = `${date.getMonth() + 1}`.padStart(2, '0')
      const day = `${date.getDate()}`.padStart(2, '0')
      const hour = `${date.getHours()}`.padStart(2, '0')
      const minute = `${date.getMinutes()}`.padStart(2, '0')
      return `${year}年${month}月${day}日 ${hour}:${minute}`
    }
  }
}
</script>

<style>
.chat-page {
  position: relative;
  height: 100vh;
  background: var(--color-background);
  overflow: hidden;
}

.chat-dark {
  --chat-header-bg: rgba(26, 28, 31, 0.9);
  --chat-divider-bg: transparent;
  --chat-divider-color: #A1A1AA;
}

.chat-light {
  --chat-header-bg: rgba(255, 255, 255, 0.92);
  --chat-divider-bg: transparent;
  --chat-divider-color: #999999;
}

.chat-header {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  z-index: 100;
  background: var(--chat-header-bg);
  border-bottom: 1rpx solid var(--color-outline-variant);
  -webkit-backdrop-filter: blur(28rpx);
  backdrop-filter: blur(28rpx);
}

.header-bar {
  height: 88rpx;
  padding: 0 28rpx;
  display: flex;
  align-items: center;
}

.header-back {
  width: 72rpx;
  font-size: 76rpx;
  line-height: 1;
  color: var(--color-on-surface);
}

.header-title {
  flex: 1;
  margin-left: 16rpx;
  font-size: 34rpx;
  font-weight: 700;
  color: var(--color-on-surface);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.header-menu {
  width: 54rpx;
  text-align: right;
  font-size: 48rpx;
  line-height: 1;
  color: var(--color-on-surface);
}

.chat-scroll {
  position: fixed;
  left: 0;
  right: 0;
  z-index: 1;
  background: var(--color-background);
}

.chat-list {
  padding: 18rpx 24rpx 5rpx;
}

.date-group {
  margin-bottom: 20rpx;
}

.date-divider {
  display: flex;
  justify-content: center;
  margin: 28rpx 0 24rpx;
}

.date-divider-text {
  font-size: 22rpx;
  padding: 0;
  border-radius: 0;
  background: var(--chat-divider-bg);
  color: var(--chat-divider-color);
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 16rpx;
  margin-bottom: 18rpx;
}

.message-row-mine {
  justify-content: flex-end;
  padding-left: 96rpx;
}

.message-row-other {
  justify-content: flex-start;
  padding-right: 96rpx;
}

.avatar {
  width: 72rpx;
  height: 72rpx;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-surface-variant);
  color: var(--color-on-surface);
}

.avatar-other {
  background: var(--color-primary-container);
  color: var(--color-primary);
}

.avatar-text {
  font-size: 28rpx;
  font-weight: 700;
}

.bubble-wrap {
  display: flex;
  max-width: 100%;
}

.bubble-wrap-mine {
  justify-content: flex-end;
  margin-left: auto;
}

.bubble-wrap-other {
  justify-content: flex-start;
}

.bubble {
  position: relative;
  max-width: 520rpx;
  padding: 22rpx 26rpx;
  border-radius: 22rpx;
  box-sizing: border-box;
}

.bubble-mine {
  background: var(--color-primary-container);
  color: var(--color-on-primary-container);
  border-bottom-right-radius: 10rpx;
  border: 1rpx solid var(--color-outline-variant);
  box-shadow: 0 8rpx 20rpx rgba(17, 17, 17, 0.04);
}

.bubble-other {
  background: #F2F2F2;
  color: #1F1F1F;
  border-bottom-left-radius: 10rpx;
  border: 1rpx solid #ECECEC;
}

.bubble-other::after,
.bubble-mine::after {
  content: '';
  position: absolute;
  bottom: 10rpx;
  width: 18rpx;
  height: 18rpx;
  background: inherit;
  transform: rotate(45deg);
}

.bubble-other::after {
  left: -6rpx;
  border-bottom-left-radius: 6rpx;
}

.bubble-mine::after {
  right: -6rpx;
  border-top-right-radius: 6rpx;
}

.bubble-text {
  font-size: 28rpx;
  line-height: 1.55;
  word-break: break-all;
}

.composer-shell {
  position: fixed;
  left: 0;
  right: 0;
  z-index: 120;
  background: var(--color-surface);
  border-top: 1rpx solid var(--color-outline-variant);
  transition: bottom 0.18s ease;
}

.composer {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
}

.composer-icon {
  width: 54rpx;
  text-align: center;
  font-size: 42rpx;
  color: var(--color-on-surface-variant);
}

.composer-input {
  flex: 1;
  min-width: 0;
  height: 72rpx;
  padding: 0 22rpx;
  border-radius: 24rpx;
  background: var(--color-surface);
  color: var(--color-on-surface);
  font-size: 28rpx;
  border: 1rpx solid var(--color-outline-variant);
}

.composer-placeholder {
  color: var(--color-on-surface-variant);
}

.send-btn {
  width: 112rpx;
  height: 72rpx;
  padding: 0;
  border: 1rpx solid var(--color-outline-variant);
  border-radius: 24rpx;
  background: var(--color-primary-container);
  color: var(--color-primary);
  font-size: 28rpx;
  line-height: 72rpx;
}

.send-btn-disabled,
.send-btn[disabled] {
  background: var(--color-surface-variant);
  color: var(--color-on-surface-variant);
  opacity: 1;
}

.send-btn::after {
  border: none;
}
</style>
