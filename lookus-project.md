# Lookus App 完整开发流程

> 私人情侣App，仅供两人使用。技术栈：uni-app (Vue3 + Vite) + Supabase

---

## 项目信息

- **项目名称**：Lookus
- **使用人群**：固定两个用户（user_a / user_b），无注册流程
- **开发平台**：macOS (Apple Silicon)
- **开发工具**：VSCode + HBuilderX（仅打包用）
- **前端框架**：uni-app Vue3 + Vite
- **后端服务**：Supabase（数据库 / 认证 / 实时通信 / 文件存储）
- **目标平台**：Android APK

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 移动端框架 | uni-app (Vue3 + Vite) |
| 后端 / 数据库 | Supabase |
| 实时通信 | Supabase Realtime |
| 文件存储 | Supabase Storage |
| 地图 | 腾讯地图 SDK |
| 推送通知 | UniPush 2.0 |
| UI组件库 | uView UI 3.0 |
| 打包工具 | HBuilderX 云打包 |

---

## 页面结构

```
Lookus App
├── pages/login/login.vue        # 登录页（密码登录，固定两个账号）
├── pages/home/home.vue          # 首页（对方实时位置地图）
├── pages/chat/chat.vue          # 聊天页（文字 + 图片）
├── pages/album/album.vue        # 相册页（共享照片）
└── pages/settings/settings.vue  # 设置页（昵称 / 头像 / 登出）
```

---

## 数据库表结构（Supabase）

### users 用户表
```sql
id          uuid        PRIMARY KEY DEFAULT uuid_generate_v4()
nickname    varchar     NOT NULL
avatar_url  varchar
password    varchar     NOT NULL
role        varchar     NOT NULL  -- 值固定为 'A' 或 'B'
created_at  timestamp   DEFAULT now()
```

### locations 位置表
```sql
id          uuid        PRIMARY KEY DEFAULT uuid_generate_v4()
user_id     uuid        REFERENCES users(id)
latitude    float       NOT NULL
longitude   float       NOT NULL
updated_at  timestamp   DEFAULT now()
```

### messages 消息表
```sql
id          uuid        PRIMARY KEY DEFAULT uuid_generate_v4()
sender_id   uuid        REFERENCES users(id)
content     text        NOT NULL
type        varchar     NOT NULL  -- 'text' 或 'image'
created_at  timestamp   DEFAULT now()
```

### interactions 互动表
```sql
id          uuid        PRIMARY KEY DEFAULT uuid_generate_v4()
from_user   uuid        REFERENCES users(id)
type        varchar     NOT NULL  -- 'poke' 或 'heartbeat'
created_at  timestamp   DEFAULT now()
```

### photos 相册表
```sql
id          uuid        PRIMARY KEY DEFAULT uuid_generate_v4()
uploader_id uuid        REFERENCES users(id)
url         varchar     NOT NULL
created_at  timestamp   DEFAULT now()
```

---

## 项目目录结构

```
lookus/
├── pages/
│   ├── login/
│   │   └── login.vue
│   ├── home/
│   │   └── home.vue
│   ├── chat/
│   │   └── chat.vue
│   ├── album/
│   │   └── album.vue
│   └── settings/
│       └── settings.vue
├── utils/
│   ├── supabase.js       # Supabase 初始化
│   └── auth.js           # 登录 / 登出逻辑
├── store/
│   └── user.js           # 全局用户状态（Pinia）
├── static/               # 静态资源
├── App.vue
├── main.js
├── pages.json            # 路由 + tabBar 配置
├── manifest.json         # App 配置
└── uni.scss              # 全局样式变量
```

---

## 主题色

```scss
$bg-primary: #1a1a2e;      // 主背景
$bg-secondary: #16213e;    // 次级背景（tabBar等）
$accent-pink: #ff6b9d;     // 粉色强调色
$text-primary: #ffffff;    // 主文字
$text-muted: #888888;      // 次级文字
```

---

## pages.json 配置

```json
{
  "pages": [
    {
      "path": "pages/login/login",
      "style": {
        "navigationBarTitleText": "",
        "navigationStyle": "custom"
      }
    },
    {
      "path": "pages/home/home",
      "style": {
        "navigationBarTitleText": "Lookus",
        "navigationStyle": "custom"
      }
    },
    {
      "path": "pages/chat/chat",
      "style": {
        "navigationBarTitleText": "聊天",
        "navigationStyle": "custom"
      }
    },
    {
      "path": "pages/album/album",
      "style": {
        "navigationBarTitleText": "相册",
        "navigationStyle": "custom"
      }
    },
    {
      "path": "pages/settings/settings",
      "style": {
        "navigationBarTitleText": "设置",
        "navigationStyle": "custom"
      }
    }
  ],
  "globalStyle": {
    "navigationBarTextStyle": "white",
    "navigationBarBackgroundColor": "#1a1a2e",
    "backgroundColor": "#1a1a2e"
  },
  "tabBar": {
    "color": "#888888",
    "selectedColor": "#ff6b9d",
    "backgroundColor": "#16213e",
    "list": [
      { "pagePath": "pages/home/home", "text": "位置" },
      { "pagePath": "pages/chat/chat", "text": "聊天" },
      { "pagePath": "pages/album/album", "text": "相册" },
      { "pagePath": "pages/settings/settings", "text": "设置" }
    ]
  }
}
```

---

## Supabase 初始化（utils/supabase.js）

```javascript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://你的项目ID.supabase.co'
const supabaseKey = '你的anon public key'

export const supabase = createClient(supabaseUrl, supabaseKey)
```

---

## 用户状态管理（store/user.js）

```javascript
import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,      // 当前登录用户信息
    partner: null,   // 对方用户信息
  }),
  actions: {
    setUser(user) { this.user = user },
    setPartner(partner) { this.partner = partner },
    clear() { this.user = null; this.partner = null }
  }
})
```

---

## 各页面核心功能说明

### login.vue — 登录页
- 输入密码登录
- 查询 users 表匹配 password
- 登录成功后存储用户信息到 Pinia
- 同时查询 partner（role 不同的那个用户）
- 跳转到 home 页

### home.vue — 首页
- 调用 `uni.getLocation()` 获取当前位置
- 每 60 秒上传一次坐标到 locations 表
- 订阅 Supabase Realtime 监听 partner 位置变化
- 使用腾讯地图组件展示 partner 位置

### chat.vue — 聊天页
- 加载 messages 表历史消息
- 订阅 Realtime 实时监听新消息
- 发送文字：插入 type='text' 记录
- 发送图片：先上传到 Supabase Storage，再插入 type='image' 记录

### album.vue — 相册页
- 查询 photos 表所有记录
- 点击 + 按钮：调用 `uni.chooseImage()` → 上传 Storage → 插入 photos 表
- 2列瀑布流展示

### settings.vue — 设置页
- 显示当前用户昵称和头像
- 修改昵称：更新 users 表 nickname 字段
- 修改头像：上传图片到 Storage → 更新 avatar_url
- 登出：清空 Pinia + 跳转登录页

---

## 开发阶段规划

| 阶段 | 内容 | 状态 |
|------|------|------|
| 阶段一 | 产品规划 + 原型设计 | ✅ 完成 |
| 阶段二 | 环境搭建（VSCode + uni-app + Supabase） | ✅ 完成 |
| 阶段三 | Supabase 数据库建表 + 权限配置 | 🔄 进行中（代码就绪） |
| 阶段四 | 前端页面开发（5个页面） | 🔲 待开始 |
| 阶段五 | 联调测试 | 🔲 待开始 |
| 阶段六 | Android APK 打包 | 🔲 待开始 |
| 阶段七 | 分发上线 | 🔲 待开始 |

---

## 注意事项

1. Supabase 免费版有每月 500MB 存储、50MB 数据库限制，两人使用完全够用
2. 位置权限需要在 manifest.json 中声明 Android 权限
3. 打包 APK 需要用 HBuilderX 云打包，不需要本地配置 Android SDK
4. Supabase Realtime 需要在表上手动开启 Replication 才能生效
5. 图片上传建议压缩后再传，节省 Storage 空间
