import request from '@/utils/request'

// 所有接口经若依后端 /api/proxy 代理，实时代理自 sub2api；
// 若依响应形如 { code: 200, msg: 'success', data: <sub2api 业务数据> }。

// 分组管理：所有接口经 /api/proxy/groups*，接口契约见后端仓库 RuoYi-Vue/docs/sub2api-api.md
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
