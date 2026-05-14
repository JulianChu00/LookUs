-- Lookus App Supabase 数据库建表及权限配置脚本
-- 请在 Supabase 项目的 SQL 编辑器中运行此脚本

-- 1. 创建 users 用户表
CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nickname varchar NOT NULL,
    avatar_url varchar,
    password varchar NOT NULL,
    role varchar NOT NULL CHECK (role IN ('A', 'B')), -- 固定角色 A 或 B
    created_at timestamptz DEFAULT now()
);

-- 2. 创建 locations 位置表
CREATE TABLE IF NOT EXISTS locations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES users(id) ON DELETE CASCADE,
    latitude float NOT NULL,
    longitude float NOT NULL,
    address text,
    updated_at timestamptz DEFAULT now()
);

-- 3. 创建 messages 消息表
CREATE TABLE IF NOT EXISTS messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES users(id) ON DELETE CASCADE,
    content text NOT NULL,
    type varchar NOT NULL CHECK (type IN ('text', 'image')),
    created_at timestamptz DEFAULT now()
);

-- 4. 创建 interactions 互动表
CREATE TABLE IF NOT EXISTS interactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user uuid REFERENCES users(id) ON DELETE CASCADE,
    type varchar NOT NULL CHECK (type IN ('poke', 'heartbeat')),
    created_at timestamptz DEFAULT now()
);

-- 5. 创建 photos 相册表
CREATE TABLE IF NOT EXISTS photos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id uuid REFERENCES users(id) ON DELETE CASCADE,
    url varchar NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- 6. 启用行级安全 (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- 7. 创建 RLS 策略

-- users 表策略：允许用户读取所有用户信息（用于显示对方信息）
CREATE POLICY "允许读取所有用户" ON users
    FOR SELECT USING (true);

-- users 表策略：允许用户更新自己的信息（通过角色匹配）
CREATE POLICY "允许更新自身用户" ON users
    FOR UPDATE USING (auth.uid() = id);

-- locations 表策略：允许用户插入自己的位置
CREATE POLICY "允许插入自身位置" ON locations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- locations 表策略：允许用户读取所有位置（用于查看对方位置）
CREATE POLICY "允许读取所有位置" ON locations
    FOR SELECT USING (true);

-- messages 表策略：允许用户插入自己的消息
CREATE POLICY "允许插入自身消息" ON messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- messages 表策略：允许用户读取所有消息
CREATE POLICY "允许读取所有消息" ON messages
    FOR SELECT USING (true);

-- interactions 表策略：允许用户插入自己的互动
CREATE POLICY "允许插入自身互动" ON interactions
    FOR INSERT WITH CHECK (auth.uid() = from_user);

-- interactions 表策略：允许用户读取所有互动
CREATE POLICY "允许读取所有互动" ON interactions
    FOR SELECT USING (true);

-- photos 表策略：允许用户插入自己的照片
CREATE POLICY "允许插入自身照片" ON photos
    FOR INSERT WITH CHECK (auth.uid() = uploader_id);

-- photos 表策略：允许用户读取所有照片
CREATE POLICY "允许读取所有照片" ON photos
    FOR SELECT USING (true);

-- 8. 创建索引以提高查询性能
CREATE INDEX idx_locations_user_id ON locations(user_id);
CREATE INDEX idx_locations_updated_at ON locations(updated_at DESC);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_interactions_from_user ON interactions(from_user);
CREATE INDEX idx_photos_uploader_id ON photos(uploader_id);

-- 9. 为实时订阅启用复制（Supabase Realtime）
-- 注意：还需要在 Supabase 控制台 Database → Replication 中为每个表启用实时功能
ALTER TABLE locations REPLICA IDENTITY FULL;
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER TABLE interactions REPLICA IDENTITY FULL;
ALTER TABLE photos REPLICA IDENTITY FULL;

-- 10. 插入初始用户数据（两个固定用户）
-- 请先运行以下语句获取两个用户的 ID，然后将 ID 填入后续的 INSERT 语句中
-- 密码建议使用加密后的值，这里使用明文 'passwordA' 和 'passwordB' 作为示例
-- 实际使用时请替换为加密后的密码（如 bcrypt 哈希）

-- 生成两个固定用户的密码哈希（使用 bcrypt），这里假设密码为 'passwordA' 和 'passwordB'
-- 可以通过在线 bcrypt 生成器生成，例如：https://bcrypt-generator.com/
-- 以下为示例哈希（请替换为实际生成的哈希值）：
-- passwordA (对应 role 'A'): $2a$12$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
-- passwordB (对应 role 'B'): $2a$12$yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy

INSERT INTO users (nickname, password, role) VALUES
    ('用户A', 'passwordA', 'A'),
    ('用户B', 'passwordB', 'B')
ON CONFLICT DO NOTHING;

-- 完成提示
COMMENT ON DATABASE postgres IS 'Lookus App 数据库，包含用户、位置、消息、互动、照片表，已配置 RLS 策略。';
