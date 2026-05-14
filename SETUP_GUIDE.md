# Lookus 阶段三详细设置指南

## 第一部分：获取用户B的UUID

### 步骤1：登录Supabase控制台
1. 打开浏览器，访问 https://app.supabase.com/
2. 输入您的账号密码登录（如果没有账号，需要先注册）
3. 登录后，您会看到项目列表

### 步骤2：找到您的项目
1. 在项目列表中，找到名为 `hsreckexdocllbqzndur` 的项目（或类似名称）
2. 点击进入该项目

### 步骤3：查看users表获取UUID
1. 在左侧菜单中，点击 **Table Editor**
2. 在Table Editor页面，从下拉菜单中选择 **users** 表
3. 您会看到类似这样的表格：

| id (UUID)                           | nickname | role | created_at |
|-------------------------------------|----------|------|------------|
| bcf41a47-68b4-4fd6-bf6d-28651deeed06 | 用户A    | A    | 2026-...   |
| xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx | 用户B    | B    | 2026-...   |

4. **复制用户B的id值**（第二行的UUID），记录下来

## 第二部分：启用实时订阅

### 步骤4：进入Replication设置
1. 在左侧菜单中，点击 **Database**
2. 在Database子菜单中，点击 **Replication**

### 步骤5：启用四个表的实时功能
在Replication页面，您会看到一个表格，类似：

| Schema | Table         | Replication | Status |
|--------|---------------|-------------|--------|
| public | locations     | FULL        | ⚪     |
| public | messages      | FULL        | ⚪     |
| public | interactions  | FULL        | ⚪     |
| public | photos        | FULL        | ⚪     |

1. **启用locations表**：
   - 找到 `public.locations` 这一行
   - 点击最右侧的 **开关按钮**（灰色圆圈）
   - 按钮会变成蓝色，表示已开启

2. **启用messages表**：
   - 找到 `public.messages` 这一行
   - 同样点击开关按钮，变成蓝色

3. **启用interactions表**：
   - 找到 `public.interactions` 这一行
   - 点击开关按钮，变成蓝色

4. **启用photos表**：
   - 找到 `public.photos` 这一行
   - 点击开关按钮，变成蓝色

启用后应该显示：
```
public.locations      🔵 ON
public.messages       🔵 ON
public.interactions   🔵 ON
public.photos         🔵 ON
```

## 第三部分：创建用户B版本应用

### 步骤6：创建用户B版本目录
1. 打开终端（Terminal）
2. 执行以下命令：
```bash
cd /Users/julian_zhu/Desktop/Uniapp
cp -r Lookus Lookus-userB
cd Lookus-userB
```

### 步骤7：修改用户配置
1. 用VSCode或其他编辑器打开 `Lookus-userB/store/user.js` 文件
2. 找到第6-16行的 `USER_CONFIG` 部分
3. **修改为以下内容**（使用您复制的用户B UUID）：
```javascript
const USER_CONFIG = {
  // 用户B版本配置
  user_id: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', // 粘贴用户B的UUID
  nickname: '用户B',
  role: 'B',
}
```
4. 保存文件

### 步骤8：修改欢迎页面显示（可选）
1. 打开 `Lookus-userB/pages/login/login.vue` 文件
2. 找到第8行左右：
```javascript
const appVersion = ref('用户A') // 默认显示用户A版本，编译时修改
```
3. 修改为：
```javascript
const appVersion = ref('用户B') // 用户B版本
```
4. 保存文件

## 第四部分：测试应用

### 步骤9：测试用户A版本
1. 打开新终端窗口
2. 执行：
```bash
cd /Users/julian_zhu/Desktop/Uniapp/Lookus
npm run dev:app-plus
```
3. 应用会在浏览器或模拟器中打开
4. 应该看到：
   - 欢迎页面显示"用户A"
   - 2秒后自动跳转到首页
   - 首页显示"用户A"信息

### 步骤10：测试用户B版本
1. 再打开一个新终端窗口
2. 执行：
```bash
cd /Users/julian_zhu/Desktop/Uniapp/Lookus-userB
npm run dev:app-plus
```
3. 应用会在另一个浏览器窗口或模拟器中打开
4. 应该看到：
   - 欢迎页面显示"用户B"
   - 2秒后自动跳转到首页
   - 首页显示"用户B"信息

### 步骤11：测试位置共享
1. 在两个应用中点击"开始共享"按钮
2. 查看控制台（按F12）是否有位置上传成功的日志
3. 在Supabase控制台的Table Editor中查看locations表，应该能看到两条记录

## 第五部分：验证实时功能

### 步骤12：验证实时位置更新
1. 确保两个应用都开启位置共享
2. 移动到一个新的位置
3. 观察对方应用是否收到位置更新通知
4. 在Supabase的Table Editor中查看locations表是否有新记录

### 步骤13：检查错误
1. 如果功能不正常，检查浏览器控制台（按F12 → Console）
2. 常见错误：
   - 网络错误：检查网络连接
   - 权限错误：检查位置权限
   - 数据库错误：检查Supabase连接

## 常见问题解答

### Q1：找不到Supabase项目怎么办？
- 确认登录的账号是否正确
- 检查项目URL是否为 `hsreckexdocllbqzndur.supabase.co`
- 如果找不到，可能是项目被删除或账号错误

### Q2：Replication页面没有看到表怎么办？
- 确认已运行SQL脚本创建表
- 在Table Editor中确认表已存在
- 可能需要刷新页面

### Q3：实时订阅开关是灰色无法点击怎么办？
- 检查网络连接
- 刷新页面重试
- 确认您有项目管理员权限

### Q4：应用报错"无法获取对方信息"怎么办？
- 检查两个用户的UUID是否正确
- 检查users表是否有两条记录
- 检查网络连接

### Q5：位置上传失败怎么办？
- 检查设备位置权限
- 检查 `manifest.json` 中已配置位置权限
- 检查网络连接

## 完成检查清单

✅ **必须完成的项目**：
- [ ] 获取用户B的UUID
- [ ] 在Replication页面启用四个表的实时功能
- [ ] 创建用户B版本应用目录
- [ ] 修改用户B版本的user.js配置文件

✅ **可选测试项目**：
- [ ] 测试用户A版本运行
- [ ] 测试用户B版本运行
- [ ] 测试位置共享功能
- [ ] 验证实时位置更新

## 技术支持

如果遇到问题：
1. 截图错误信息
2. 记录具体操作步骤
3. 检查网络连接
4. 重启应用重试

## 下一步：打包APK

完成测试后，可以打包两个APK：
1. **用户A版本**：在 `Lookus` 目录使用HBuilderX云打包
2. **用户B版本**：在 `Lookus-userB` 目录使用HBuilderX云打包

打包后安装到对应手机测试。