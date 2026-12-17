# sub2api 分组管理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增「中转管理 → 分组管理」页，经若依代理对接 sub2api 分组接口，支持查询/分页/新建/修改/启停/复制/删除。

**Architecture:** 项目为 Vue3 + JS + `<script setup>` + Element Plus + Pinia，菜单为数据库动态菜单。新增一个 API 封装补全、一个新页面 SFC、一份幂等菜单 SQL；router 不动（动态菜单自动注册）。遵循已装 vue-best-practices（computed 派生、最小响应式、SFC 顺序 script→template→style）。

**Tech Stack:** Vue 3.5 / Element Plus 2.14 / Vite 6 / 原生 JS / SCSS

**Spec:** `docs/superpowers/specs/2026-12-17-sub2api-group-management-design.md`

## Global Constraints

- 接口一律走 `/api/proxy/groups*`，契约见后端仓库 `RuoYi-Vue/docs/sub2api-api.md`；权限码 `api:pricing:list` / `api:pricing:edit` / `api:pricing:remove` 逐字使用。
- 分页响应取 `res.data.items` / `.total`（`request.js` 已返回 `res.data`）；全量接口 `res.data` 为数组。
- 后端 `sub2api` 业务错误通过 body `code` 表示，前端用 `ElMessage.error(res.msg)` 展示，不额外包装。
- 只传变更字段给修改接口（文档 2.5）；删除必须二次确认（文档 2.8 提示可能被拒）。
- 不改现有 `pricing/index.vue`、不改 router、不改后端 Java、不新增依赖。
- 项目无自动化测试；每任务用 `npm run build:prod` 验证编译，浏览器实测交互。

## Review Focus

- 目标服务器 9090 尚未部署代理接口与菜单权限：页面在无后端时不应白屏，接口失败要有 loading 复位与错误提示 → Task 2 的 `getList().catch` 与 Task 3 的按钮 API 失败处理覆盖。
- `v-hasPermi` 会在无权限时移除按钮 DOM：各操作按钮必须挂正确权限码，避免 admin 有权限却因码写错而不可见 → Task 2 表格按钮逐项挂码并由浏览器 getInfo 校验。
- 修改只传变更字段：若把整行对象回传可能触发 sub2api 校验失败 → Task 2 的提交逻辑只组装 name/description/platform/rate_multiplier/is_exclusive 中变更项。
- 删除被 sub2api 拒绝（有关联账号/Key）：错误在 `msg` 透传，不能静默成功 → Task 2 的 delete 分支展示 `res.msg`。
- 新建必填字段（name/platform/rate_multiplier）缺失：表单需必填校验，不能发出空请求 → Task 2 表单 rules 覆盖。

---

### Task 1: 补全 sub2api.js 分组 API 封装

**Files:**
- Modify: `src/api/api/sub2api.js`

**Interfaces:**
- Consumes: `request`（`@/utils/request`），已返回 `res.data`。
- Produces: `listGroups(params)`, `allGroups(params)`, `getGroup(id)`, `createGroup(data)`, `updateGroup(id, data)`, `toggleGroup(id, status)`, `duplicateGroup(id)`, `deleteGroup(id)`, `groupStats(id)`, `groupApiKeys(id, params)`, `usageSummary()`, `capacitySummary()`, `sortOrder(updates)` — 均返回 Promise。

- [ ] **Step 1: 在 sub2api.js 的分组区块按文档第 6 节补全上述 13 个导出函数**

  `listGroups(params)` = `request({ url: '/api/proxy/groups', method: 'get', params })`；`toggleGroup(id,status)` = PUT `/api/proxy/groups/{id}/status` body `{status}`；`sortOrder(updates)` = PUT `/api/proxy/groups/sort-order` body `{updates}`；其余按文档路径对应。保留已有 `listGroups()` 无参调用兼容（params 可选）。

- [ ] **Step 2: 运行 `npm run build:prod`，确认 EXIT=0**

- [ ] **Step 3: Commit（仅此文件）**

```bash
git add src/api/api/sub2api.js
git commit -m "feat(sub2api): complete group management API wrappers"
```

---

### Task 2: 新建分组管理页面 SFC

**Files:**
- Create: `src/views/api/group/index.vue`

**Interfaces:**
- Consumes: Task 1 的 `listGroups, createGroup, updateGroup, toggleGroup, duplicateGroup, deleteGroup`；Element Plus 组件；`right-toolbar` 全局组件。
- Produces: 页面组件 `Sub2ApiGroup`；无外部调用接口。

- [ ] **Step 1: 实现 SFC 骨架与查询/列表**

  `<script setup name="Sub2ApiGroup">`：`queryParams = reactive({ page:1, page_size:10, platform:undefined, status:undefined, search:undefined, is_exclusive:undefined })`；`getList()` 调 `listGroups(queryParams)`，`res.data.items` → `groupList`，`res.data.total` → `total`，catch 中复位 loading。模板顺序 `<script>` 在上、`<template>` 次之、无 style。查询表单含平台/状态/搜索/独享四个条件 + 搜索/重置按钮；表格列至少：ID、名称、描述、平台、倍率、独享、状态、账号数、排序、创建时间、操作；`<pagination>` 分页。

- [ ] **Step 2: 实现新建/修改对话框**

  `dialogVisible`、`form = reactive({ id:null, name:'', description:'', platform:'', rate_multiplier:1, is_exclusive:false })`；`rules` 中 name/platform/rate_multiplier 必填。`handleSave()`：新建调 `createGroup(form)`，修改调 `updateGroup(form.id, 仅变更字段)`；成功后 `ElMessage.success` + 关闭 + `getList()`；失败展示 `res.msg`。

- [ ] **Step 3: 实现启停/复制/删除**

  启停：按钮文案由 `scope.row.status` 派生（computed 或模板表达式），调 `toggleGroup(row.id, row.status==='active'?'inactive':'active')`。复制：`duplicateGroup(row.id)`。删除：`ElMessageBox.confirm` 后 `deleteGroup(row.id)`，失败展示 `res.msg`（覆盖 Review Focus 第 4 条）。每个按钮挂 `v-hasPermi`：写类 `['api:pricing:edit']`，删除 `['api:pricing:remove']`。

- [ ] **Step 4: 浏览器冒烟**

  运行 `npm run dev`（已在运行则用现有 5173），打开 `/api/group`（无后端部署时列表为空属预期，确认无 JS 报错、loading 复位、按钮按权限显隐）。构建 `npm run build:prod` EXIT=0。

- [ ] **Step 5: Commit（仅此文件）**

```bash
git add src/views/api/group/index.vue
git commit -m "feat(sub2api): add group management page"
```

---

### Task 3: 菜单 SQL（中转管理 → 分组管理）

**Files:**
- Create: `RuoYi-Vue/sql/ry_sub2api_group_menu.sql`

**Interfaces:**
- Consumes: 现有 `ry_sub2api_menu.sql` 的 menu_id 段约定（2000-2018 已用，新段 2100+）。
- Produces: 菜单行 menu_id 2100/2101、按钮权限 2110/2111，授权给 role_id=2。

- [ ] **Step 1: 写幂等菜单 SQL**

  顶级目录「中转管理」(2100, parent 0, type M, path `relay`, icon 自选)；子页「分组管理」(2101, parent 2100, type C, path `group`, component `api/group/index`, perms `api:pricing:list`)；按钮权限 2110 `api:pricing:edit`、2111 `api:pricing:remove` (parent 2101, type F)；授权 insert `sys_role_menu` role_id=2 覆盖这四个 id，均 `WHERE NOT EXISTS` 幂等（照抄 `ry_sub2api_menu.sql` 写法）。

- [ ] **Step 2: 静态检查 SQL**

  grep 确认无重复 menu_id、权限码与 `Sub2ApiController` 的 `@PreAuthorize` 字符串逐字一致。SQL 无需构建工具验证。

- [ ] **Step 3: Commit（在后端仓库 RuoYi-Vue 中执行，此文件不属于前端仓库）**

```bash
# 工作目录切到 C:\Users\24531\Desktop\code\RuoYi-Vue
git add sql/ry_sub2api_group_menu.sql
git commit -m "feat(sub2api): add relay/group menu SQL"
```

> 若该 SQL 暂不提交后端仓库，至少保留文件并在总结中说明需由用户执行到目标库。

---

### Task 4: 整体验证与冒烟

**Files:** 无新增

- [ ] **Step 1: `npm run build:prod` EXIT=0**

- [ ] **Step 2: 浏览器打开新页，确认无控制台报错、无权限时按钮不显示、接口失败有提示**

- [ ] **Step 3: 在总结中明确报告：端到端接口调用需后端部署 `/api/proxy/groups*` 与执行菜单 SQL 后才能验证（当前 9090 未部署）**
