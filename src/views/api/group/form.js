// 分组表单工具：只保留相对原值发生变化的字段，供「修改分组」接口按差量提交。
// 新建时传入空 original 即可拿到完整表单字段。
const FIELDS = ['name', 'description', 'platform', 'rate_multiplier', 'is_exclusive']

export function changedFields(original, draft) {
  const out = {}
  if (!original || !original.id) {
    // 新建：返回完整可提交字段（id 由调用方剔除）
    for (const key of FIELDS) {
      if (Object.prototype.hasOwnProperty.call(draft, key)) out[key] = draft[key]
    }
    return out
  }
  for (const key of FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(draft, key)) continue
    if (draft[key] !== original[key]) out[key] = draft[key]
  }
  return out
}
