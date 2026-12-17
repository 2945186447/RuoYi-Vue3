# sub2api 分组管理页 — 设计

日期：2026-12-17

## 意图

为 RuoYi-Vue3 前端新增一个完整的「分组管理」页，通过若依后端代理对接 sub2api 的分组接口，让管理员能在若依界面完成分组的查、增、改、启停、复制、删除，而不再跳到 sub2api 后台。

## 目标 / 非目标

- 目标：列表（搜索/筛选/分页）、新建、修改（倍率/描述）、启停、复制、删除。
- 非目标：组内 Key、白名单、倍率明细、统计/容量汇总、排序（文档 2.9~2.14）——本轮不做。
- ~~非目标：不改动现有只读「定价管理」页，两页并存~~ 已变更：原「AI 资源管理」四页（Key/账号/定价/用量）后经用户确认属废代码，已于 `98de1d4` 连同其旧菜单 SQL 与后端旧接口一并删除，仅保留分组管理。
- 非目标：不改后端 Java 源码（接口已就绪，契约见后端仓库 `RuoYi-Vue/docs/sub2api-api.md`）。

## 约束与现状（侦察所得）

- 接口已写在本地源码 `Sub2ApiController`，文档 2.1~2.14。权限码：`api:pricing:list` / `edit` / `remove`。
- 菜单为数据库动态菜单（`RuoYi-Vue/sql/ry_sub2api_menu.sql`），前端 router 只补隐藏路由，无需改。
- 现有 `sub2api.js` 只有 `listGroups()`；文档第 6 节给出了完整前端调用示例。
- 目标服务器 `192.168.110.43:9090` 上 `/api/proxy/groups` 尚未部署、admin 无 `api:*` 权限；端到端实测需等待后端部署，前端按源码契约实现。

## 方案（已选）

1. **API 封装**：`src/api/api/sub2api.js` 按文档第 6 节补全分组方法，其中本轮用到 `listGroups(params)`、`createGroup`、`updateGroup`、`toggleGroup`、`duplicateGroup`、`deleteGroup`。
2. **页面**：新建 `src/views/api/group/index.vue`，纯 `<script setup>` + JS（项目风格），遵循已安装 vue-best-practices 规范（computed 派生、props/emits、最小响应式、SFC 顺序）。结构：
   - 查询表单：平台、状态、名称搜索、独享 → 调 `listGroups(params)`（分页结构 `{items,total,...}`）。
   - 表格列：ID、名称、描述、平台、倍率、独享、状态、账号数、排序、创建时间、操作。
   - 操作列：修改、启停、复制、删除，分别带 `v-hasPermi="['api:pricing:edit'|'remove']"`。
   - 新建/修改对话框：name / description / platform / rate_multiplier / is_exclusive，按文档 2.4/2.5 只传变更字段。
   - 删除用 `ElMessageBox.confirm` 二次确认（文档提示删除可能被 sub2api 拒绝，错误由 `msg` 透传）。
3. **菜单 SQL**：新建 `RuoYi-Vue/sql/ry_sub2api_group_menu.sql`（幂等 `WHERE NOT EXISTS`）：
   - 顶级目录「中转管理」（menu_id 2100，type M，perms 空）。
   - 子页「分组管理」（2101，component `api/group/index`，path `group`，perms `api:pricing:list`）。
   - 按钮权限：新建/修改/启停/复制 `api:pricing:edit`（2110），删除 `api:pricing:remove`（2111）。
   - 授权给 role_id=2 超级管理员。
4. **不动**：`pricing/index.vue`、router、后端 Java、现有样式。

## 备选方案与取舍

- 方案 B：直接改造现有只读「定价管理」页为完整管理页。取舍：当时用户明确要「单独开一个路由 + 中转管理 → 分组管理」，故不选；后续旧页已被用户确认为废代码并删除（`98de1d4`），此方案不再适用。
- 方案 C：把所有 2.9~2.14 高级功能一次做齐。取舍：工程量与验证成本大，用户已选核心 CRUD，故不选。

## 验证方式

- `npm run build:prod` 通过。
- 浏览器打开新页：查询表单、列表、分页渲染正确；新建/修改/启停/复制/删除按钮在非 admin 权限下按 `v-hasPermi` 显隐。
- 端到端接口调用需后端部署后验证（当前 9090 未部署，属已知缺口）。
