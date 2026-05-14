# 阶段三：Supabase 数据库建表 + 权限配置（简化版）

## 概述

本阶段将设置 Lookus 应用的数据库，采用简化方案：两个固定用户，无需登录注册页面，通过硬编码UID区分两个用户版本。

## 实施步骤

### 第一步：运行数据库脚本

1. **登录 Supabase 控制台**
   - 访问 https://app.supabase.com/
   - 选择您的项目

2. **运行 SQL 脚本**
   - 进入 **SQL Editor** → **New query**
   - 复制 `supabase_simple_schema.sql` 文件内容
   - 粘贴并点击 **Run**

3. **记录生成的用户UUID**
   - 脚本执行后会返回两个用户的UUID，例如：
     ```
     id                                 | nickname | role
     -----------------------------------+----------+------
     xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx | 用户A    | A
     yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy | 用户B    | B
     ```
   - **重要**：记录这两个UUID，稍后需要配置到前端代码中

### 第二步：启用实时订阅

1. 进入 **Database** → **Replication**
2. 为以下表启用实时订阅（切换开关）：
   - `locations`
   - `messages`
   - `interactions`
   - `photos`
3. 确保设置为 **FULL** 复制

### 第三步：配置前端代码（用户A版本）

1. **修改用户配置**
   - 打开 `store/user.js`
   - 找到 `USER_CONFIG` 部分
   - 修改配置为用户A的UUID：
     ```javascript
     const USER_CONFIG = {
       // 用户A版本配置
       user_id: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', // 用户A的UUID
       nickname: '用户A',
       role: 'A',
     }
     ```

2. **更新欢迎页面显示**
   - 打开 `pages/login/login.vue`
   - 确保 `appVersion` 显示正确版本（已设置为"用户A"）

### 第四步：测试用户A版本

1. **运行开发环境**
   ```bash
   npm run dev:app-plus
   ```

2. **测试功能**
   - 应用应直接显示欢迎页面，然后跳转到首页
   - 首页应显示"用户A"信息
   - 位置共享功能应正常工作
   - 检查控制台是否有错误

### 第五步：创建用户B版本

1. **复制项目代码**
   ```bash
   # 创建用户B版本目录
   cp -r Lookus Lookus-userB
   cd Lookus-userB
   ```

2. **修改用户配置**
   - 修改 `store/user.js` 中的 `USER_CONFIG`：
     ```javascript
     const USER_CONFIG = {
       // 用户B版本配置
       user_id: 'yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy', // 用户B的UUID
       nickname: '用户B',
       role: 'B',
     }
     ```

3. **更新欢迎页面**
   - 修改 `pages/login/login.vue` 中的 `appVersion` 为"用户B"

### 第六步：分别打包两个APK

1. **打包用户A版本**
   ```bash
   cd Lookus
   # 使用 HBuilderX 云打包
   # 或使用命令行打包（如果配置了uni-app CLI）
   ```

2. **打包用户B版本**
   ```bash
   cd Lookus-userB
   # 同样方式打包
   ```

3. **安装测试**
   - 将用户A版本APK安装到您的手机
   - 将用户B版本APK安装到对象的手机
   - 测试位置共享、消息发送等功能

## 数据库表结构说明

### users 用户表
- `id`：UUID主键（硬编码到前端）
- `nickname`：昵称
- `avatar_url`：头像URL
- `password`：密码字段（保留，但实际不使用）
- `role`：角色（'A' 或 'B'）
- `created_at`：创建时间

### locations 位置表
- `id`：UUID主键
- `user_id`：用户ID外键
- `latitude`：纬度
- `longitude`：经度
- `updated_at`：更新时间

### messages 消息表
- `id`：UUID主键
- `sender_id`：发送者ID
- `content`：消息内容
- `type`：类型（'text' 或 'image'）
- `created_at`：创建时间

### interactions 互动表
- `id`：UUID主键
- `from_user`：发起用户ID
- `type`：类型（'poke' 或 'heartbeat'）
- `created_at`：创建时间

### photos 相册表
- `id`：UUID主键
- `uploader_id`：上传者ID
- `url`：图片URL
- `created_at`：创建时间

## 前端代码结构

### 用户状态管理 (`store/user.js`)
- 硬编码用户信息（UID、昵称、角色）
- 自动查询对方用户信息
- 提供用户信息给各页面使用

### 首页 (`pages/home/home.vue`)
- 显示用户和对方信息
- 位置共享功能（每60秒上传位置）
- 实时监听对方位置更新
- 显示位置历史记录

### 登录页面 (`pages/login/login.vue`)
- 改为欢迎页面
- 显示当前用户信息
- 2秒后自动跳转到首页

### 其他页面
- `pages/chat/chat.vue`：聊天功能（待完善）
- `pages/album/album.vue`：相册功能（待完善）
- `pages/settings/settings.vue`：设置功能（待完善）

## 实时功能

### 位置实时更新
- 使用 Supabase Realtime 监听 `locations` 表
- 当对方插入新位置时自动更新界面

### 消息实时更新
- 监听 `messages` 表新记录
- 实时显示新消息（待实现）

### 互动实时通知
- 监听 `interactions` 表
- 实时显示互动通知（待实现）

## 权限说明

### 行级安全 (RLS) 策略
- 所有表启用 RLS
- 策略设置为 `FOR ALL USING (true)`（允许所有操作）
- 由于只有两个固定用户使用，安全性要求不高

### 匿名访问
- 使用 Supabase anon key 访问
- 不需要用户认证
- 通过硬编码UID识别用户身份

## 注意事项

1. **安全性考虑**
   - 此方案适合私人应用，不适合公开应用
   - 如果数据库URL和anon key泄露，任何人都能访问数据
   - 考虑定期更换数据库密钥

2. **版本管理**
   - 两个APK版本需要分别维护
   - 功能更新时需要同时更新两个版本

3. **数据库备份**
   - 定期备份 Supabase 数据库
   - 记录用户UUID，防止数据丢失

4. **实时订阅限制**
   - Supabase 免费版有连接数限制
   - 确保应用正确处理连接断开和重连

## 故障排除

### 问题：实时订阅不工作
- 检查是否在 Replication 页面启用了表的实时功能
- 检查网络连接
- 查看控制台错误信息

### 问题：位置上传失败
- 检查设备位置权限
- 检查网络连接
- 查看 Supabase 控制台错误日志

### 问题：无法获取对方信息
- 检查用户UUID是否正确
- 检查数据库是否有两个用户记录
- 检查网络连接

## 下一步（阶段四）

完成本阶段后，进入阶段四：前端页面开发
1. 完善聊天页面（消息发送、接收、实时更新）
2. 完善相册页面（图片上传、显示、删除）
3. 完善设置页面（用户信息修改）
4. 集成腾讯地图组件
5. 添加互动功能（戳一戳、心跳）

## 联系支持

如有问题，请参考：
- [Supabase 文档](https://supabase.com/docs)
- [Uni-app 文档](https://uniapp.dcloud.io/)
- [项目文档](lookus-project.md)