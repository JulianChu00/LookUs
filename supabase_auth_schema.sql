-- Lookus App Supabase 数据库建表及权限配置脚本（使用 Supabase Auth）
-- 请在 Supabase 项目的 SQL 编辑器中运行此脚本

-- 1. 创建扩展（如果尚未启用）
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. 创建 profiles 表，与 auth.users 关联
CREATE TABLE IF NOT EXISTS profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    nickname varchar NOT NULL,
    avatar_url varchar,
    role varchar NOT NULL CHECK (role IN ('A', 'B')), -- 固定角色 A 或 B
    created_at timestamptz DEFAULT now()
);

-- 3. 创建 locations 位置表
CREATE TABLE IF NOT EXISTS locations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    latitude float NOT NULL,
    longitude float NOT NULL,
    address text,
    updated_at timestamptz DEFAULT now()
);

-- 4. 创建 messages 消息表
CREATE TABLE IF NOT EXISTS messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    content text NOT NULL,
    type varchar NOT NULL CHECK (type IN ('text', 'image')),
    created_at timestamptz DEFAULT now()
);

-- 5. 创建 interactions 互动表
CREATE TABLE IF NOT EXISTS interactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    type varchar NOT NULL CHECK (type IN ('poke', 'heartbeat')),
    created_at timestamptz DEFAULT now()
);

-- 6. 创建 photos 相册表
CREATE TABLE IF NOT EXISTS photos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    url varchar NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- 7. 启用行级安全 (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- 8. 创建 RLS 策略

-- profiles 表策略：允许用户读取所有 profiles（用于显示对方信息）
CREATE POLICY "允许读取所有 profiles" ON profiles
    FOR SELECT USING (true);

-- profiles 表策略：允许用户更新自己的 profile
CREATE POLICY "允许更新自身 profile" ON profiles
    FOR UPDATE USING (auth.uid() = user_id);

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

-- 9. 创建索引以提高查询性能
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_locations_user_id ON locations(user_id);
CREATE INDEX idx_locations_updated_at ON locations(updated_at DESC);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_interactions_from_user ON interactions(from_user);
CREATE INDEX idx_photos_uploader_id ON photos(uploader_id);

-- 10. 为实时订阅启用复制（Supabase Realtime）
-- 注意：还需要在 Supabase 控制台 Database → Replication 中为每个表启用实时功能
ALTER TABLE locations REPLICA IDENTITY FULL;
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER TABLE interactions REPLICA IDENTITY FULL;
ALTER TABLE photos REPLICA IDENTITY FULL;

-- 11. 创建触发器：在 auth.users 中创建用户时自动创建 profile
-- 首先创建一个函数，用于在注册后创建 profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, nickname, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'nickname', '用户'),
        COALESCE(NEW.raw_user_meta_data->>'role', 'A') -- 默认角色 A
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 创建触发器
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 12. 创建两个初始用户（通过 Supabase Auth）
-- 注意：无法直接通过 SQL 插入 auth.users，需要通过 Supabase 控制台或 API 创建用户
-- 建议在 Supabase 控制台 Authentication → Users 中手动创建两个用户：
--   用户A: 邮箱如 user_a@lookus.com，密码自设，自定义元数据 { "role": "A", "nickname": "用户A" }
--   用户B: 邮箱如 user_b@lookus.com，密码自设，自定义元数据 { "role": "B", "nickname": "用户B" }
-- 创建用户后，触发器会自动创建对应的 profiles 记录。

-- 13. 可选：如果希望通过 SQL 插入用户，可以使用以下命令（需要启用 'auth' 扩展和适当权限）
-- 但通常不建议，因为涉及密码哈希。

-- 完成提示
COMMENT ON DATABASE postgres IS 'Lookus App 数据库，使用 Supabase Auth，包含 profiles、位置、消息、互动、照片表，已配置 RLS 策略。';
