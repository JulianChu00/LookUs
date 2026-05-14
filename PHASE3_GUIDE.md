# 阶段三：Supabase 数据库建表 + 权限配置

本指南将引导您完成 Lookus 应用的 Supabase 数据库设置。

## 前提条件

1. 已拥有 Supabase 项目（已在 `utils/supabase.js` 中配置）
2. 已登录 Supabase 控制台（https://app.supabase.com/）

## 步骤

### 1. 运行数据库建表 SQL 脚本

1. 在 Supabase 控制台中，进入 **SQL Editor**。
2. 点击 **New query**。
3. 复制 `supabase_auth_schema.sql` 文件中的全部内容。
4. 粘贴到 SQL 编辑器中，点击 **Run** 执行。

脚本将创建以下表：
- `profiles`：用户资料（关联 Supabase Auth）
- `locations`：位置记录
- `messages`：消息记录
- `interactions`：互动记录
- `photos`：相册记录

同时会启用行级安全（RLS）并创建策略。

### 2. 启用实时订阅（Replication）

1. 在 Supabase 控制台中，进入 **Database** → **Replication**。
2. 为以下表启用实时订阅（切换开关）：
   - `locations`
   - `messages`
   - `interactions`
   - `photos`
3. 确保 **Replication** 设置为 **FULL**（脚本已设置）。

### 3. 创建两个固定用户

1. 在 Supabase 控制台中，进入 **Authentication** → **Users**。
2. 点击 **Add User** 创建第一个用户：
   - **Email**：`user_a@lookus.com`（或任意邮箱）
   - **Password**：设置一个密码（如 `passwordA`）
   - **User Metadata**（自定义元数据）：
     ```json
     {
       "role": "A",
       "nickname": "用户A"
     }
     ```
3. 点击 **Add User** 创建第二个用户：
   - **Email**：`user_b@lookus.com`
   - **Password**：设置一个密码（如 `passwordB`）
   - **User Metadata**：
     ```json
     {
       "role": "B",
       "nickname": "用户B"
     }
     ```

创建用户后，触发器会自动在 `profiles` 表中创建对应的资料记录。

### 4. 测试数据库连接

1. 在 Supabase 控制台中，进入 **Table Editor**。
2. 确认 `profiles` 表中有两条记录，分别对应两个用户。
3. 可以尝试插入一条位置记录进行测试。

### 5. 前端代码更新

接下来需要更新前端代码以使用 Supabase Auth：

#### 5.1 安装依赖（如果未安装）

```bash
npm install pinia @pinia/npm-plugin
```

#### 5.2 创建用户状态管理

创建 `store/user.js` 文件（见下文）。

#### 5.3 更新认证工具

创建 `utils/auth.js` 文件（见下文）。

#### 5.4 更新 main.js 配置 Pinia

更新 `main.js` 文件（见下文）。

### 6. 文件内容

以下是需要创建或更新的文件内容：

#### `store/user.js`

```javascript
import { defineStore } from 'pinia'
import { supabase } from '@/utils/supabase'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,      // 当前登录用户信息（来自 Supabase Auth）
    partner: null,   // 对方用户信息
    profile: null    // 当前用户的 profile 资料
  }),
  actions: {
    // 设置当前用户
    setUser(user) {
      this.user = user
    },
    // 设置对方用户
    setPartner(partner) {
      this.partner = partner
    },
    // 设置当前用户资料
    setProfile(profile) {
      this.profile = profile
    },
    // 清空用户状态
    clear() {
      this.user = null
      this.partner = null
      this.profile = null
    },
    // 登录方法
    async login(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      if (error) throw error
      this.setUser(data.user)
      await this.fetchProfile()
      await this.fetchPartner()
      return data.user
    },
    // 获取当前用户 profile
    async fetchProfile() {
      if (!this.user) return
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', this.user.id)
        .single()
      if (error) throw error
      this.setProfile(data)
    },
    // 获取对方用户信息
    async fetchPartner() {
      if (!this.profile) return
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('role', this.profile.role)
        .single()
      if (error) throw error
      this.setPartner(data)
    },
    // 退出登录
    async logout() {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      this.clear()
    }
  }
})
```

#### `utils/auth.js`

```javascript
import { supabase } from './supabase'
import { useUserStore } from '@/store/user'

// 初始化认证状态
export async function initAuth() {
  const userStore = useUserStore()

  // 检查当前会话
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    userStore.setUser(data.session.user)
    await userStore.fetchProfile()
    await userStore.fetchPartner()
  }

  // 监听认证状态变化
  supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_IN' && session) {
      userStore.setUser(session.user)
      await userStore.fetchProfile()
      await userStore.fetchPartner()
    } else if (event === 'SIGNED_OUT') {
      userStore.clear()
    }
  })
}

// 登录函数
export async function login(email, password) {
  const userStore = useUserStore()
  return await userStore.login(email, password)
}

// 退出函数
export async function logout() {
  const userStore = useUserStore()
  return await userStore.logout()
}
```

#### `main.js` 更新

```javascript
import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App'

export function createApp() {
  const app = createSSRApp(App)
  const pinia = createPinia()
  app.use(pinia)

  return {
    app,
    pinia
  }
}
```

#### `pages/login/login.vue` 更新

需要将密码登录改为 Supabase Auth 登录。请参考以下逻辑：

```vue
<template>
  <!-- 登录表单，包含邮箱和密码输入 -->
</template>

<script setup>
import { ref } from 'vue'
import { useUserStore } from '@/store/user'
import { login } from '@/utils/auth'

const email = ref('')
const password = ref('')
const loading = ref(false)

async function handleLogin() {
  try {
    loading.value = true
    await login(email.value, password.value)
    uni.switchTab({ url: '/pages/home/home' })
  } catch (error) {
    uni.showToast({ title: error.message, icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>
```

### 7. 测试

1. 运行项目：`npm run dev:app-plus`
2. 在登录页使用创建的邮箱和密码登录。
3. 确认可以成功跳转到首页。

## 注意事项

1. Supabase 免费版每月有 500MB 存储限制，两人使用足够。
2. 实时订阅需要在表上启用 Replication。
3. 确保 `manifest.json` 中已配置位置权限。
4. 打包 APK 时需要使用 HBuilderX 云打包。

## 下一步

完成本阶段后，进入阶段四：前端页面开发（5个页面）。

---

如有问题，请参考：
- [Supabase 文档](https://supabase.com/docs)
- [Uni-app 文档](https://uniapp.dcloud.io/)
- [Pinia 文档](https://pinia.vuejs.org/)