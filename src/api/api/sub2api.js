import request from '@/utils/request'

// 所有接口经若依后端 /api/proxy 代理，实时代理自 sub2api；
// 若依响应形如 { code: 200, msg: 'success', data: <sub2api 业务数据> }。

// Key 列表：data = { items, total, page, page_size, pages }
export function listKeys(query) {
  return request({
    url: '/api/proxy/keys',
    method: 'get',
    params: query
  })
}

// 启停 Key：data 为 sub2api 更新后的 Key
export function updateKeyStatus(id, status) {
  return request({
    url: '/api/proxy/keys/' + id + '/status',
    method: 'put',
    data: { status }
  })
}

// 上游账号列表：data = { items, total, page, page_size, pages }
export function listAccounts(query) {
  return request({
    url: '/api/proxy/accounts',
    method: 'get',
    params: query
  })
}

// 上游账号新增/修改/删除（页面默认不暴露，保留API供后续按需启用）
export function addAccount(data) {
  return request({ url: '/api/proxy/accounts', method: 'post', data })
}

export function updateAccount(id, data) {
  return request({ url: '/api/proxy/accounts/' + id, method: 'put', data })
}

export function delAccount(id) {
  return request({ url: '/api/proxy/accounts/' + id, method: 'delete' })
}

// 分组管理：所有接口经 /api/proxy/groups*，详见 docs/sub2api-api.md
// 分页查询：data = { items, total, page, page_size, pages }
export function listGroups(params) {
  return request({ url: '/api/proxy/groups', method: 'get', params })
}

// 全量分组（下拉用）：data 为分组数组
export function allGroups(params) {
  return request({ url: '/api/proxy/groups/all', method: 'get', params })
}

export function getGroup(id) {
  return request({ url: '/api/proxy/groups/' + id, method: 'get' })
}

export function createGroup(data) {
  return request({ url: '/api/proxy/groups', method: 'post', data })
}

export function updateGroup(id, data) {
  return request({ url: '/api/proxy/groups/' + id, method: 'put', data })
}

// 启停：body 只传 status（active / inactive）
export function toggleGroup(id, status) {
  return request({ url: '/api/proxy/groups/' + id + '/status', method: 'put', data: { status } })
}

export function duplicateGroup(id) {
  return request({ url: '/api/proxy/groups/' + id + '/duplicate', method: 'post' })
}

export function deleteGroup(id) {
  return request({ url: '/api/proxy/groups/' + id, method: 'delete' })
}

export function groupStats(id) {
  return request({ url: '/api/proxy/groups/' + id + '/stats', method: 'get' })
}

export function groupApiKeys(id, params) {
  return request({ url: '/api/proxy/groups/' + id + '/api-keys', method: 'get', params })
}

export function usageSummary() {
  return request({ url: '/api/proxy/groups/usage-summary', method: 'get' })
}

export function capacitySummary() {
  return request({ url: '/api/proxy/groups/capacity-summary', method: 'get' })
}

// 排序：body 为 { updates: [{ id, sort_order }, ...] }
export function sortOrder(updates) {
  return request({ url: '/api/proxy/groups/sort-order', method: 'put', data: { updates } })
}

// 用量明细：data = { items, total, page, page_size, pages }
export function listUsage(query) {
  return request({
    url: '/api/proxy/usage',
    method: 'get',
    params: query
  })
}

// 统计总览：data = { total_requests, total_tokens, total_cost, ... }
export function getStats() {
  return request({
    url: '/api/proxy/stats',
    method: 'get'
  })
}
