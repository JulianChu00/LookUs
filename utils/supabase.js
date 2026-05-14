const SUPABASE_URL = 'https://hsreckexdocllbqzndur.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzcmVja2V4ZG9jbGxicXpuZHVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzNjY5NzYsImV4cCI6MjA4OTk0Mjk3Nn0.aQp3vBhRD-1K3-P3wGVIfBSkfw6tMdQ_9bhNHPeqn8g'
const REALTIME_URL = `wss://hsreckexdocllbqzndur.supabase.co/realtime/v1/websocket?apikey=${SUPABASE_KEY}&vsn=1.0.0`

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json'
}

// ==================== CRUD ====================

function executeQuery(query) {
  const { table, method, columns, data, filters, order, limit, offset, maybeSingle, single, onConflict } = query

  let url = `${SUPABASE_URL}/rest/v1/${table}`
  let params = []

  if (method === 'GET' || method === 'UPSERT' || method === 'POST' || method === 'PATCH') {
    params.push(`select=${columns}`)
  }
  if (onConflict) params.push(`on_conflict=${onConflict}`)

  if (filters) {
    for (const f of filters) {
      if (f.type === 'eq') params.push(`${f.column}=eq.${encodeURIComponent(f.value)}`)
      else if (f.type === 'neq') params.push(`${f.column}=neq.${encodeURIComponent(f.value)}`)
      else if (f.type === 'gt') params.push(`${f.column}=gt.${encodeURIComponent(f.value)}`)
      else if (f.type === 'gte') params.push(`${f.column}=gte.${encodeURIComponent(f.value)}`)
    }
  }

  if (order) params.push(`order=${order.column}.${order.ascending === false ? 'desc' : 'asc'}`)
  if (limit !== null && limit !== undefined) params.push(`limit=${limit}`)
  if (offset !== null && offset !== undefined) params.push(`offset=${offset}`)
  if (params.length > 0) url += '?' + params.join('&')

  const currentHeaders = { ...headers }
  let finalMethod = method

  if (method === 'UPSERT') {
    finalMethod = 'POST'
    currentHeaders['Prefer'] = 'resolution=merge-duplicates,return=representation'
  } else if (method === 'POST' || method === 'PATCH') {
    currentHeaders['Prefer'] = 'return=representation'
  }

  const requestOptions = { url, method: finalMethod, header: currentHeaders }
  if (data && (method === 'POST' || method === 'PATCH' || method === 'UPSERT')) {
    requestOptions.data = data
  }

  return new Promise((resolve) => {
    uni.request({
      ...requestOptions,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          let result = res.data
          if ((maybeSingle || single) && Array.isArray(result)) {
            result = result.length > 0 ? result[0] : (single ? null : [])
          }
          resolve({ data: result, error: null })
        } else {
          resolve({ data: null, error: res.data || { message: 'Request failed' } })
        }
      },
      fail: (err) => {
        resolve({ data: null, error: { message: err.errMsg || 'Request failed' } })
      }
    })
  })
}

function createQueryBuilder(table) {
  let query = {
    table, method: 'GET', columns: '*',
    filters: null, order: null, limit: null,
    offset: null, maybeSingle: false, single: false, data: null
  }

  const builder = {
    select: (columns = '*') => { query.columns = columns; return builder },
    eq: (column, value) => { query.filters = query.filters || []; query.filters.push({ type: 'eq', column, value }); return builder },
    neq: (column, value) => { query.filters = query.filters || []; query.filters.push({ type: 'neq', column, value }); return builder },
    gt: (column, value) => { query.filters = query.filters || []; query.filters.push({ type: 'gt', column, value }); return builder },
    gte: (column, value) => { query.filters = query.filters || []; query.filters.push({ type: 'gte', column, value }); return builder },
    order: (column, opts = {}) => { query.order = { column, ...opts }; return builder },
    limit: (n) => { query.limit = n; return builder },
    range: (from, to) => {
      const start = Math.max(0, Number(from) || 0)
      const end = Math.max(start, Number(to) || start)
      query.offset = start
      query.limit = end - start + 1
      return builder
    },
    maybeSingle: () => { query.maybeSingle = true; return builder },
    single: () => { query.single = true; return builder },
    insert: (data) => { query.method = 'POST'; query.data = data; return builder },
    upsert: (data, { onConflict } = {}) => { query.method = 'UPSERT'; query.data = data; query.onConflict = onConflict; return builder },
    update: (data) => { query.method = 'PATCH'; query.data = data; return builder },
    delete: () => { query.method = 'DELETE'; return builder },
    then: (resolve, reject) => executeQuery(query).then(resolve, reject)
  }

  return builder
}

export function from(table) {
  return createQueryBuilder(table)
}

// ==================== Realtime ====================

let socketConnected = false
let channels = {}
let heartbeatTimer = null
let ref = 0
let wsInitialized = false

function getRef() {
  return String(++ref)
}

function connectWebSocket() {
  if (socketConnected || wsInitialized) return
  wsInitialized = true

  uni.connectSocket({
    url: REALTIME_URL,
    complete: () => {}
  })

  uni.onSocketOpen(() => {
    console.log('Realtime 已连接')
    socketConnected = true

    heartbeatTimer = setInterval(() => {
      if (socketConnected) {
        uni.sendSocketMessage({
          data: JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: getRef() })
        })
      }
    }, 25000)

    // 重连时重新订阅所有频道
    Object.values(channels).forEach(ch => ch._join())
  })

  uni.onSocketMessage((res) => {
    try {
      const msg = JSON.parse(res.data)
      console.log('收到WebSocket消息:', JSON.stringify(msg))
      const ch = channels[msg.topic]
      if (!ch) return

      if (msg.event === 'postgres_changes') {
        const changeType = msg.payload?.data?.type
        const newData = msg.payload?.data?.record
        console.log('变化类型:', changeType, '数据:', JSON.stringify(newData))
        ch.listeners.forEach(listener => {
          if (listener.event === '*' || listener.event === changeType) {
            listener.callback(newData)
          }
        })
      }
    } catch (e) {
      console.error('Realtime 消息解析失败:', e)
    }
  })

  uni.onSocketClose(() => {
    console.log('Realtime 断开，3秒后重连')
    socketConnected = false
    wsInitialized = false
    clearInterval(heartbeatTimer)
    setTimeout(() => connectWebSocket(), 3000)
  })

  uni.onSocketError((err) => {
    console.error('Realtime 错误:', JSON.stringify(err))
    socketConnected = false
    wsInitialized = false
    clearInterval(heartbeatTimer)
    setTimeout(() => connectWebSocket(), 3000)
  })
}

function createChannel(name, tableName, filter) {
  const topic = `realtime:${name}`

  const channel = {
    name,
    topic,
    listeners: [],

    on(event, configOrCallback, callback) {
      if (typeof configOrCallback === 'function') {
        this.listeners.push({ event, callback: configOrCallback })
      } else {
        this.listeners.push({ event: configOrCallback?.event || event, callback })
      }
      return channel
    },

    _join() {
      if (!socketConnected) return
      uni.sendSocketMessage({
        data: JSON.stringify({
          topic,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: '' },
              postgres_changes: [{
                event: '*',
                schema: 'public',
                table: tableName || name,
                ...(filter ? { filter } : {})
              }]
            }
          },
          ref: getRef()
        })
      })
    },

    subscribe(callback) {
      channels[topic] = channel
      if (!socketConnected) {
        connectWebSocket()
      } else {
        // 已连接直接 join
        setTimeout(() => channel._join(), 100)
      }
      if (callback) callback('SUBSCRIBED')
      return channel
    }
  }

  return channel
}

// ==================== 导出 ====================

export const supabase = {
  from,

  channel: (name, tableName, filter) => createChannel(name, tableName, filter),
  // ==================== 新增 Storage 功能 ====================
  storage: {
    from: (bucket) => ({
      // 上传图片
      upload: async (path, filePath) => {
        return new Promise((resolve) => {
          uni.uploadFile({
            url: `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`,
            filePath: filePath,
            name: 'file', // Supabase 规定名称
            header: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
              // 注意：不要手动设置 Content-Type，uni.uploadFile 会自动处理
            },
            success: (res) => {
              if (res.statusCode >= 200 && res.statusCode < 300) {
                resolve({ data: JSON.parse(res.data), error: null });
              } else {
                resolve({ data: null, error: JSON.parse(res.data) });
              }
            },
            fail: (err) => {
              resolve({ data: null, error: err });
            }
          });
        });
      },
      // 获取公网 URL
      getPublicUrl: (path) => {
        return {
          data: {
            publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`
          }
        };
      }
    })
  },
  removeChannel(channel) {
    if (!channel) return
    if (socketConnected) {
      uni.sendSocketMessage({
        data: JSON.stringify({ topic: channel.topic, event: 'phx_leave', payload: {}, ref: getRef() })
      })
    }
    delete channels[channel.topic]
  }
}

export function getSupabase() {
  return supabase
}