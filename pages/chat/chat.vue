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
              <view
                class="bubble"
                :class="[
                  message.isMine ? 'bubble-mine' : 'bubble-other',
                  (message.type === 'image' || message.type === 'photo') ? 'bubble-photo' : ''
                ]"
              >
                <text v-if="message.type === 'text'" class="bubble-text">{{ message.content }}</text>
                <image
                  v-else-if="message.type === 'image' || message.type === 'photo'"
                  :src="message.url || message.content"
                  class="bubble-image"
                  mode="widthFix"
                />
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
          v-if="messageText.trim()"
          class="send-btn"
          :class="{ 'send-btn-disabled': sending }"
          @touchstart.prevent="sendMessage"
          @click="sendMessage"
          :disabled="sending"
        >
          发送
        </button>
        <button
          v-else
          class="send-btn"
          @touchstart.prevent="chooseImage"
          @click="chooseImage"
          :disabled="sending"
        >
          <image src="/static/Capture.svg" class="capture-icon" />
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
      photoChannel: null,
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
    onBackPress() {
      // 当用户手势返回或点击返回键时，跳转到首页
      uni.switchTab({
        url: '/pages/home/home'
      })
      // 返回true表示已处理返回事件，阻止默认行为
      return true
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
        // 加载文字消息
        const { data: messagesData, error: messagesError } = await supabase
          .from('messages')
          .select('*')
          .order('created_at', { ascending: true })

        if (messagesError) throw messagesError

        // 加载照片消息
        const { data: photosData, error: photosError } = await supabase
          .from('photos')
          .select('*')
          .order('created_at', { ascending: true })

        if (photosError) throw photosError

        // 转换照片数据为消息格式
        const photoMessages = (photosData || []).map(photo => ({
          ...photo,
          type: 'photo',
          sender_id: photo.uploader_id,
          content: null // 照片消息没有文本内容
        }))

        // 合并消息并按时间排序
        const allMessages = [...(messagesData || []), ...photoMessages]
        allMessages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

        const partnerId = this.partner?.id
        this.messages = allMessages.filter(item => {
          if (!partnerId) return item.sender_id === this.currentUser.id
          return item.sender_id === this.currentUser.id || item.sender_id === partnerId
        })

        this.$nextTick(() => {
          this.scrollToBottom()
        })
      } catch (error) {
        console.error('加载消息失败:', error)
        this.messages = []
      }
    },
    setupMessageListener() {
      // 清理之前的监听
      this.cleanupMessageListener()

      // 建立WebSocket连接，监听消息表
      this.messageChannel = supabase.channel('chat', 'messages')
      this.messageChannel.on('INSERT', (payload) => {
        if (payload && payload.content) {
          const message = payload
          const partnerId = this.partner?.id

          // 过滤只保留当前用户或伙伴的消息
          if (message.sender_id === this.currentUser.id || message.sender_id === partnerId) {
            const exists = this.messages.some(msg => msg.id === message.id)
            if (!exists) {
              this.messages.push(message)
              this.$nextTick(() => {
                this.scrollToBottom()
              })
            }
          }
        }
      }).subscribe()

      // 建立WebSocket连接，监听照片表
      this.photoChannel = supabase.channel('photos', 'photos')
      this.photoChannel.on('INSERT', (payload) => {
        if (payload && payload.url) {
          // 转换照片数据为消息格式
          const photoMessage = {
            ...payload,
            type: 'photo',
            sender_id: payload.uploader_id,
            created_at: payload.created_at || new Date().toISOString()
          }
          const partnerId = this.partner?.id

          // 过滤只保留当前用户或伙伴的消息
          if (photoMessage.sender_id === this.currentUser.id || photoMessage.sender_id === partnerId) {
            const exists = this.messages.some(msg => msg.id === photoMessage.id)
            if (!exists) {
              this.messages.push(photoMessage)
              this.$nextTick(() => {
                this.scrollToBottom()
              })
            }
          }
        }
      }).subscribe()
    },


    cleanupMessageListener() {
      // 清理模拟的WebSocket通道
      if (this.messageChannel) {
        supabase.removeChannel(this.messageChannel)
        this.messageChannel = null
      }

      // 清理照片通道
      if (this.photoChannel) {
        supabase.removeChannel(this.photoChannel)
        this.photoChannel = null
      }

      // 清理轮询定时器
      if (this.pollInterval) {
        clearInterval(this.pollInterval)
        this.pollInterval = null
      }
    },
    async sendMessage() {
      const content = this.messageText.trim()
      if (!content || this.sending || !this.currentUser || !this.partner?.id) return

      this.sending = true

      try {
        // 1. 获取对方的推送 CID (从 device_status 表中查)
        const { data: device, error: deviceError } = await supabase
          .from('device_status')
          .select('push_client_id')
          .eq('user_id', this.partner.id)
          .single()

        // 记录拿到的 CID，如果拿不到，推送将无法触达，但消息仍可发送
        const receiverCid = device?.push_client_id || null

        // 2. 插入消息，带上 receiver_cid 触发 Webhook
        const payload = {
          sender_id: this.currentUser.id,
          content,
          type: 'text',
          receiver_cid: receiverCid // 关键：将 CID 存入该字段
        }

        const { data, error } = await supabase
          .from('messages')
          .insert(payload)
          .select()
          .single()

        if (error) throw error

        this.messageText = ''

        // 不再直接添加消息到本地数组，等待WebSocket接收后再添加
        // 这样可以避免消息重复


        if (!receiverCid) {
          console.warn('提醒：对方未绑定设备或未开启推送，消息已发送但无法推送通知')
        }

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
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['original', 'compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePaths = res.tempFilePaths
          if (tempFilePaths && tempFilePaths.length > 0) {
            this.uploadPhoto(tempFilePaths[0])
          }
        },
        fail: (error) => {
          console.error('选择图片失败:', error)
        }
      })
    },
    async uploadPhoto(localPath) {
      if (this.sending || !this.currentUser || !this.partner?.id) return

      this.sending = true

      try {
        // 1. 获取对方的推送 CID (从 device_status 表中查)
        const { data: device, error: deviceError } = await supabase
          .from('device_status')
          .select('push_client_id')
          .eq('user_id', this.partner.id)
          .single()

        // 记录拿到的 CID，如果拿不到，推送将无法触达，但消息仍可发送
        const receiverCid = device?.push_client_id || null

        // 2. 生成一个唯一文件名
        const fileName = `${Date.now()}.jpg`

        // 3. 上传到 Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('photos')
          .upload(fileName, localPath)

        if (uploadError) {
          console.error('上传失败', uploadError)
          throw uploadError
        }

        // 4. 获取下载链接
        const { data: { publicUrl } } = supabase.storage
          .from('photos')
          .getPublicUrl(fileName)
        console.log('publicUrl', publicUrl)

        // 5. 存入 photos 数据库表
        const { error: dbError } = await supabase
          .from('photos')
          .insert({
            url: publicUrl,
            uploader_id: this.currentUser.id,
            receiver_id: this.partner.id,
            receiver_cid: receiverCid // 触发通知功能
          })

        if (!dbError) {
          uni.showToast({ title: '照片发送成功' })
          
          // 不再直接添加照片消息到本地数组，等待WebSocket接收后再添加
          // 这样可以避免消息重复
        }

        if (!receiverCid) {
          console.warn('提醒：对方未绑定设备或未开启推送，照片已发送但无法推送通知')
        }

      } catch (error) {
        console.error('上传照片失败:', error)
        uni.showToast({
          title: '上传失败，请稍后再试',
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

/* 图片气泡：去掉内边距和尾巴 */
.bubble-photo {
  padding: 0 !important;
  overflow: hidden;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

.bubble-photo::after {
  display: none !important;
}

.bubble-image {
  width: 360rpx;
  height: auto;
  border-radius: 16rpx;
  display: block;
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

.capture-icon {
  width: 32rpx;
  height: 32rpx;
  vertical-align:sub;
}
</style>
