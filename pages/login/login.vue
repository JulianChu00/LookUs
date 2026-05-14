<template>
  <view class="container">
    <view class="welcome-box">
      <text class="title">Lookus</text>
      <text class="subtitle">专属两人的私密空间</text>

      <view class="user-info">
        <view class="avatar">
          <text class="avatar-text">{{ userInitial }}</text>
        </view>
        <text class="user-name">{{ userName }}</text>
        <text class="user-role">{{ userRole }}</text>
      </view>

      <text class="loading-text">正在进入...</text>

      <text class="hint">
        此版本为 {{ appVersion }} 版本<br/>
        无需登录，直接使用
      </text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user.js'

const userStore = useUserStore()
const userInitial = ref('')
const userName = ref('')
const userRole = ref('')
const appVersion = ref('用户A') // 默认显示用户A版本，编译时修改

onMounted(() => {
  // 从用户存储获取用户信息
  if (userStore.user) {
    userName.value = userStore.user.nickname || '未知用户'
    userRole.value = userStore.user.role === 'A' ? '角色A' : '角色B'
    userInitial.value = userName.value.charAt(0)
  }

  // 根据配置显示版本信息
  appVersion.value = userStore.user.role === 'A' ? '用户A' : '用户B'

  // 延迟跳转到首页
  setTimeout(() => {
    uni.switchTab({ url: '/pages/home/home' })
  }, 2000)
})
</script>

<style scoped>
.container {
  flex: 1;
  background-color: #1a1a2e;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.welcome-box {
  width: 100%;
  max-width: 600rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.title {
  color: #ff6b9d;
  font-size: 48rpx;
  font-weight: bold;
  margin-bottom: 20rpx;
}

.subtitle {
  color: #888;
  font-size: 28rpx;
  margin-bottom: 60rpx;
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 60rpx;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  background-color: #ff6b9d;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20rpx;
}

.avatar-text {
  font-size: 48rpx;
  color: #fff;
  font-weight: bold;
}

.user-name {
  color: #fff;
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 10rpx;
}

.user-role {
  color: #888;
  font-size: 28rpx;
}

.loading-text {
  color: #ff6b9d;
  font-size: 32rpx;
  margin-bottom: 40rpx;
}

.hint {
  color: #666;
  font-size: 24rpx;
  text-align: center;
  line-height: 1.5;
}
</style>