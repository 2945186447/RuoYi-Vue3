import request from '@/utils/request'

// 中转 API Key 管理：接口前缀 /relay/key，详见 RuoYi-Vue/docs/relay-key-frontend-api.md
// request 工具自动带若依 token（无 Bearer 前缀），并已对非 200 响应做全局提示与 reject。

// 查询密钥列表：后端返回 RuoYi 标准分页 TableDataInfo（{ rows, total }）。
// 管理员可传 userId 查指定用户，普通用户只看自己。
export function listKeys(query) {
  return request({ url: '/relay/key/list', method: 'get', params: query })
}

// 创建密钥：可选 keyName / remark / userId（仅管理员可指定绑定用户）。
// 后端生成明文并调 CPAMC，成功后才落表；前端只拿到脱敏 keyPrefix。
export function createKey(data) {
  return request({ url: '/relay/key/create', method: 'post', params: data })
}

// 绑定到用户（仅管理员）：userId 不传则解绑（不带该参数）
export function bindKey(id, userId) {
  return request({ url: '/relay/key/' + id + '/bind', method: 'put', params: userId ? { userId } : {} })
}

// 删除密钥（两端同步删除：CPAMC + 若依）
export function deleteKey(id) {
  return request({ url: '/relay/key/' + id, method: 'delete' })
}

// 批量分配：keyIds[i] 分配给 userIds[i]，两数组长度须一致，返回成功数量。
export function batchBindKeys(data) {
  return request({ url: '/relay/key/batch-bind', method: 'post', data })
}
