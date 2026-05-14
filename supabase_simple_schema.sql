-- Lookus App 简化版数据库建表脚本（无Supabase Auth）
-- 适合只有两个固定用户，无需登录注册的场景

-- 1. 创建 users 用户表（简单密码验证）
CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nickname varchar NOT NULL,
    avatar_url varchar,
    password varchar NOT NULL,       -- 简单密码字段，用于区分用户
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

-- 3. 创建 device_status 设备状态表（电量、在线状态等）
CREATE TABLE IF NOT EXISTS device_status (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    battery_level integer DEFAULT 100 CHECK (battery_level >= 0 AND battery_level <= 100),
    is_online boolean DEFAULT false,
    last_seen_at timestamptz DEFAULT now(),
    created_at timestamptz DEFAULT now()
);

-- 4. 创建 messages 消息表
CREATE TABLE IF NOT EXISTS messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES users(id) ON DELETE CASCADE,
    content text NOT NULL,
    type varchar NOT NULL CHECK (type IN ('text', 'image')),
    created_at timestamptz DEFAULT now()
);

-- 5. 创建 interactions 互动表
CREATE TABLE IF NOT EXISTS interactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user uuid REFERENCES users(id) ON DELETE CASCADE,
    type varchar NOT NULL CHECK (type IN ('poke', 'heartbeat')),
    created_at timestamptz DEFAULT now()
);

-- 6. 创建 photos 相册表
CREATE TABLE IF NOT EXISTS photos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id uuid REFERENCES users(id) ON DELETE CASCADE,
    url varchar NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- 7. 启用行级安全 (RLS) - 简化：允许公开读取写入
-- 注意：由于只有两个用户使用，安全性要求不高
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- 8. 创建简单的RLS策略：允许所有操作
-- 实际使用中，如果不需要认证，可以禁用RLS或使用宽松策略
CREATE POLICY "允许所有用户操作" ON users
    FOR ALL USING (true);

CREATE POLICY "允许所有位置操作" ON locations
    FOR ALL USING (true);

CREATE POLICY "允许所有设备状态操作" ON device_status
    FOR ALL USING (true);

CREATE POLICY "允许所有消息操作" ON messages
    FOR ALL USING (true);

CREATE POLICY "允许所有互动操作" ON interactions
    FOR ALL USING (true);

CREATE POLICY "允许所有照片操作" ON photos
    FOR ALL USING (true);

-- 9. 创建索引以提高查询性能
CREATE INDEX idx_locations_user_id ON locations(user_id);
CREATE INDEX idx_locations_updated_at ON locations(updated_at DESC);
CREATE INDEX idx_device_status_user_id ON device_status(user_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_interactions_from_user ON interactions(from_user);
CREATE INDEX idx_photos_uploader_id ON photos(uploader_id);

-- 10. 为实时订阅启用复制（Supabase Realtime）
ALTER TABLE locations REPLICA IDENTITY FULL;
ALTER TABLE device_status REPLICA IDENTITY FULL;
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER TABLE interactions REPLICA IDENTITY FULL;
ALTER TABLE photos REPLICA IDENTITY FULL;

-- 11. 插入两个固定用户
-- 先插入获取UUID，然后记录下这两个UUID用于前端配置
INSERT INTO users (nickname, password, role) VALUES
    ('用户A', 'user_a_password', 'A'),
    ('用户B', 'user_b_password', 'B')
RETURNING id, nickname, role;

-- 注意：执行上述语句后，会返回两个用户的UUID，例如：
-- 用户A UUID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
-- 用户B UUID: yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy
-- 请记录这两个UUID，用于前端配置

-- 完成提示
COMMENT ON DATABASE postgres IS 'Lookus App 简化版数据库，只有两个固定用户，无需登录注册。';
