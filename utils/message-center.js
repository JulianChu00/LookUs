import { supabase } from '@/utils/supabase.js'
import { notifyIncomingMessage } from '@/utils/message-notify.js'

const POLL_INTERVAL_MS = 3000

function getStorageKey(userId) {
  return `lookus_last_message_poll_time_${userId || 'unknown'}`
}

function readLastPollTime(userId) {
  try {
    return uni.getStorageSync(getStorageKey(userId)) || ''
  } catch (error) {
    console.error('读取消息轮询时间失败:', error)
    return ''
  }
}

function writeLastPollTime(userId, value) {
  if (!userId || !value) return

  try {
    uni.setStorageSync(getStorageKey(userId), value)
  } catch (error) {
    console.error('保存消息轮询时间失败:', error)
  }
}

function toNextTimestamp(value) {
  const date = new Date(value || Date.now())
  date.setMilliseconds(date.getMilliseconds() + 1)
  return date.toISOString()
}

function getLatestRelatedMessageTime(messages, currentUserId, partnerId) {
  const relatedMessages = (messages || []).filter((item) => {
    if (!item || !item.created_at) return false
    if (!partnerId) return item.sender_id === currentUserId
    return item.sender_id === currentUserId || item.sender_id === partnerId
  })

  if (relatedMessages.length === 0) return ''
  return relatedMessages[0].created_at
}

class MessageCenter {
  constructor() {
    this.pollTimer = null
    this.isPolling = false
    this.currentUserId = ''
    this.partnerId = ''
    this.partnerName = '对方'
  }

  async start({ currentUser, partner } = {}) {
    const currentUserId = currentUser?.id

    if (!currentUserId) return

    this.currentUserId = currentUserId
    this.partnerId = partner?.id || ''
    this.partnerName = partner?.nickname || '对方'

    if (!readLastPollTime(this.currentUserId)) {
      await this.initializeLastPollTime()
    }

    if (this.pollTimer) return

    this.pollTimer = setInterval(() => {
      this.poll().catch((error) => {
        console.error('全局消息轮询失败:', error)
      })
    }, POLL_INTERVAL_MS)

    this.poll().catch((error) => {
      console.error('全局消息轮询失败:', error)
    })
  }

  stop() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  }

  async initializeLastPollTime() {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      const latestTime = getLatestRelatedMessageTime(data, this.currentUserId, this.partnerId)
      writeLastPollTime(this.currentUserId, latestTime ? toNextTimestamp(latestTime) : new Date().toISOString())
    } catch (error) {
      console.error('初始化消息轮询时间失败:', error)
      writeLastPollTime(this.currentUserId, new Date().toISOString())
    }
  }

  async poll() {
    if (this.isPolling || !this.currentUserId) return

    this.isPolling = true

    try {
      let lastPollTime = readLastPollTime(this.currentUserId)

      if (!lastPollTime) {
        await this.initializeLastPollTime()
        lastPollTime = readLastPollTime(this.currentUserId)
      }

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .gt('created_at', lastPollTime)
        .order('created_at', { ascending: true })

      if (error) throw error

      const incomingMessages = (data || []).filter((item) => {
        if (!item || !item.created_at) return false
        if (item.sender_id === this.currentUserId) return false
        if (!this.partnerId) return true
        return item.sender_id === this.partnerId
      })

      const latestMessage = (data || [])[data.length - 1]
      if (latestMessage?.created_at) {
        writeLastPollTime(this.currentUserId, toNextTimestamp(latestMessage.created_at))
      }

      if (incomingMessages.length > 0) {
        const latestIncomingMessage = incomingMessages[incomingMessages.length - 1]
        notifyIncomingMessage({
          senderName: this.partnerName,
          content: latestIncomingMessage.content,
          useSystemNotification: true
        })
      }
    } finally {
      this.isPolling = false
    }
  }
}

export const messageCenter = new MessageCenter()
