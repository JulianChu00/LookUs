# LookusMe

私人情侣专属应用，支持实时位置共享、聊天、相册分享功能。

## 功能特性

- **实时位置共享** - 查看对方的实时位置
- **历史轨迹** - 查看对方的历史移动轨迹
- **即时聊天** - 支持文字和图片消息
- **共享相册** - 两人共同的私密相册
- **个性化设置** - 修改昵称和头像

## 技术栈

| 技术 | 说明 |
|------|------|
| uni-app | 跨平台移动应用框架 (Vue3 + Vite) |
| Supabase | 后端服务 (数据库 / 认证 / 实时通信 / 文件存储) |
| Pinia | 状态管理 |
| Leaflet | 地图展示 |

## 项目结构

```
LookusMe/
├── pages/
│   ├── login/          # 登录页
│   ├── home/           # 首页（实时位置地图）
│   ├── history/        # 历史位置轨迹
│   ├── chat/           # 聊天页面
│   ├── album/          # 相册页面
│   └── settings/       # 设置页面
├── components/         # 公共组件
├── store/              # Pinia 状态管理
├── utils/              # 工具函数
├── static/             # 静态资源
├── App.vue             # 应用入口
├── main.js             # 入口文件
├── pages.json          # 页面路由配置
└── manifest.json       # App 配置
```

## 页面预览

| 页面 | 说明 |
|------|------|
| 登录页 | 密码登录，固定两个用户账号 |
| 首页 | 展示对方实时位置地图 |
| 历史位置 | 查看对方的历史移动轨迹 |
| 聊天 | 文字消息 + 图片消息 |
| 相册 | 共享照片瀑布流展示 |
| 设置 | 昵称/头像修改、登出 |

## 开发指南

### 环境要求

- Node.js 16+
- HBuilderX (用于 App 打包)

### 安装依赖

```bash
npm install
```

### 运行项目

```bash
# 运行到浏览器
npm run dev:h5

# 运行到微信小程序
npm run dev:mp-weixin

# 运行到支付宝小程序
npm run dev:mp-alipay
```

### App 打包

使用 HBuilderX 进行云打包：

1. 用 HBuilderX 打开项目
2. 点击 `发行` -> `云打包`
3. 选择 Android 平台
4. 打包完成后下载 APK

## 配置说明

### Supabase 配置

在 `utils/supabase.js` 中配置你的 Supabase 项目信息：

```javascript
const supabaseUrl = 'https://your-project.supabase.co'
const supabaseKey = 'your-anon-public-key'
```

### 数据库表

- `users` - 用户信息
- `locations` - 实时位置
- `location_history` - 历史位置轨迹
- `messages` - 聊天消息
- `photos` - 相册照片

## 主题色

| 颜色 | 值 |
|------|-----|
| 主背景 | #1a1a2e |
| 次级背景 | #16213e |
| 强调色 | #ff6b9d |
| 文字 | #ffffff |

## 注意事项

1. 这是一个私人应用，仅供两个固定用户使用
2. 位置权限需要在 manifest.json 中声明
3. 聊天图片和相册照片存储在 Supabase Storage 中

## 许可证

仅供个人使用，禁止商业传播。
