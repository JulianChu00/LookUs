const MESSAGE_NOTIFY_KEY = 'lookus_message_notify'
const SYSTEM_NOTIFY_KEY = 'lookus_system_notify'
const NOTIFICATION_ICON = '_www/static/notification_icon.png'

function getBooleanStorage(key, defaultValue) {
  try {
    const value = uni.getStorageSync(key)
    return typeof value === 'boolean' ? value : defaultValue
  } catch (error) {
    console.error('读取通知设置失败:', error)
    return defaultValue
  }
}

function setBooleanStorage(key, value) {
  try {
    uni.setStorageSync(key, !!value)
  } catch (error) {
    console.error('保存通知设置失败:', error)
  }
}

function truncateText(text, maxLength) {
  if (!text || text.length <= maxLength) return text
  return `${text.slice(0, maxLength)}...`
}

export function getNotificationPreferences() {
  return {
    messageNotify: getBooleanStorage(MESSAGE_NOTIFY_KEY, true),
    systemNotify: getBooleanStorage(SYSTEM_NOTIFY_KEY, true)
  }
}

export function setMessageNotifyEnabled(enabled) {
  setBooleanStorage(MESSAGE_NOTIFY_KEY, enabled)
}

export function setSystemNotifyEnabled(enabled) {
  setBooleanStorage(SYSTEM_NOTIFY_KEY, enabled)
}

export function notifyIncomingMessage({ senderName, content, useSystemNotification = false } = {}) {
  const { messageNotify, systemNotify } = getNotificationPreferences()

  if (!messageNotify) return

  const safeSenderName = senderName || '对方'
  const safeContent = truncateText(content || '发来一条新消息', 24)

  if (typeof uni.vibrateShort === 'function') {
    uni.vibrateShort({
      fail: () => {}
    })
  }

  if (useSystemNotification && systemNotify) {
    // #ifdef APP-PLUS
    if (typeof plus !== 'undefined' && plus.push && typeof plus.push.createMessage === 'function') {
      plus.push.createMessage(safeContent, JSON.stringify({ type: 'chat-message' }), {
        title: `${safeSenderName} 发来新消息`,
        cover: false,
        icon: NOTIFICATION_ICON
      })
      return
    }
    // #endif
  }

  uni.showToast({
    title: `${safeSenderName}: ${truncateText(safeContent, 12)}`,
    icon: 'none',
    duration: 2000
  })
}
