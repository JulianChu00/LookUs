import { defineStore } from 'pinia'
import { supabase } from '../utils/supabase'

const USER_CONFIG = {
  user_id: 'bcf41a47-68b4-4fd6-bf6d-28651deeed06',
  nickname: '朱遇龙',
  role: 'A',
}

export const useUserStore = defineStore('user', {
  state: () => ({
    user: {
      id: USER_CONFIG.user_id,
      nickname: USER_CONFIG.nickname,
      role: USER_CONFIG.role
    },
    partner: null,
  }),
  actions: {
    async init() {
      console.log('UserStore 初始化，当前用户:', this.user)
      await this.fetchPartner()
    },
    async fetchPartner() {
      console.log('开始获取对方用户信息，当前用户ID:', this.user.id)
      try {
        const query = supabase
          .from('users')
          .select('id, nickname, role, avatar_url')
          .neq('id', this.user.id)
          .maybeSingle()

        console.log('Supabase 查询对象创建完成，准备执行')

        const { data, error } = await query

        console.log('获取结果:', { data, error })

        if (error) throw error
        this.partner = data

        console.log('对方用户信息已设置:', this.partner)
      } catch (error) {
        console.error('获取对方用户信息失败:', error)
        if (!this.partner) {
          this.partner = {
            id: 'unknown',
            nickname: '对方',
            role: this.user.role === 'A' ? 'B' : 'A',
            avatar_url: null
          }
        }
      }
    },
    async fetchCurrentUser() {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', this.user.id)
          .single()

        if (error) throw error
        this.user = { ...this.user, ...data }
      } catch (error) {
        console.error('获取当前用户信息失败:', error)
      }
    }
  }
})
