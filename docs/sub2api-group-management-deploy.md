# sub2api 分组管理 — 变更与部署记录

日期：2026-12-17

## 一、本次变更内容

### 前端（仓库 RuoYi-Vue3，分支 `sub2api-group-management`）

| 提交 | 内容 |
| --- | --- |
| `e5d39ac` | `src/api/api/sub2api.js` 补全 sub2api 分组 API 封装（listGroups/allGroups/getGroup/createGroup/updateGroup/toggleGroup/duplicateGroup/deleteGroup/groupStats/groupApiKeys/usageSummary/capacitySummary/sortOrder） |
| `14366d2` | 新增 `src/views/api/group/index.vue`（分组管理页：查询/分页、新建、修改、启停、复制、删除）与 `src/views/api/group/form.js`（差量字段工具） |
| `0dfa934` | 修复表单 `rules` 未调用 `validate()` 的问题，补 `clearValidate()` |

说明：
- 页面走 `<script setup name="Sub2ApiGroup">`，遵循 script→template 顺序；权限码 `api:pricing:list/edit/remove` 与后端一致。
- “中转管理 → 分组管理” 路由由**数据库动态菜单**注册，前端 router 不改。
- 原「AI 资源管理」下的 Key/上游账号/定价管理/用量统计四个页面已按需求确认为废代码并删除（commit `98de1d4`），对应的旧菜单 SQL 与后端旧接口也已清理，仅保留分组管理。

### 后端（仓库 RuoYi-Vue，分支 `sub2api-group-menu`）

| 提交 | 内容 |
| --- | --- |
| `e5466697` | `sql/ry_sub2api_group_menu.sql`：中转管理目录(2100)、分组管理页(2101)、按钮权限(2110/2111)，授权角色 2 |
| `6c749cfc` | 分组管理代理接口与客户端（`Sub2ApiController` / `Sub2ApiClient`） |
| `b6b62519` | 接口文档、设计/计划与菜单 SQL |

## 二、本地开发状态（已就绪）

- 本地后端 `http://localhost:8080` 已运行。
- 本地数据库 `ry-vue` 的菜单已通过「系统管理 → 菜单管理」接口添加完成：
  - 目录「中转管理」id=2032，path=`relay`
  - 菜单「分组管理」id=2033，parent=2032，path=`group`，component=`api/group/index`，权限 `api:pricing:list`
  - 对应按钮权限：`api:pricing:edit` / `api:pricing:remove`
  - 中文名经浏览器接口核实正确（PowerShell 直接读取显示的乱码只是终端编码问题）。
- 本地后端 `/api/proxy/groups` 实测 `code=200, total=2`。
- 前端 `.env.development.local`（不入库）已设为本地后端：
  - `VITE_PROXY_TARGET = 'http://localhost:8080'`
  - 改此文件后需重启 dev server 才生效。
- 重启 dev server 后：左侧出现「中转管理 → 分组管理」，页面可查到真实分组数据。

## 三、部署到服务器时的步骤

1. **后端部署**：发布后端代码（含分组管理代理接口 `Sub2ApiController` / `Sub2ApiClient`），确保 `/api/proxy/groups*` 可用；`application.yml` 的 `base-url` 指向 sub2api 服务地址。
2. **菜单落地**（二选一）：
   - 在服务器数据库执行 `sql/ry_sub2api_group_menu.sql`（幂等，可重复执行）；或
   - 在服务器「系统管理 → 菜单管理」手动添加同样的目录/页面/按钮权限。
3. **前端部署**：构建后由 nginx 托管；生产环境不走 Vite 代理，nginx 把 `/prod-api` 反代到若依后端；`.env.development.local` 不入库，不影响生产。
4. **权限**：确保目标角色拥有 `api:pricing:list/edit/remove`；超级管理员 `*:*:*` 可看到全部菜单。
5. **验证**：登录后左侧应出现「中转管理 → 分组管理」，打开后能查询/新建/修改/启停/复制/删除分组。

## 四、验证记录

- 前端 `npm run build:prod` 通过（BUILD_OK）。
- 契约测试：`task-1-test.mjs`（13 个 API 函数）、`task-2-form-test.mjs`（差量字段）、`task-3-sql-test.mjs`（菜单 SQL）全过。
- 浏览器实测：动态挂载分组管理页渲染正常；空表单提交出现字段级校验错误；接口失败时 loading 复位、不白屏。
- 代码评审：1 个 Important（表单 rules 未调用 validate）已修复；3 个 Minor 记录为后续优化（见下）。

## 五、后续优化（未做，deferred）

- `index.vue` 启停/复制失败的错误提取缺 `.message` 兜底，与新建/删除不一致（全局拦截器已弹真实原因，页面弹通用文案）。
- `platformOptions` 硬编码 5 个平台，sub2api 新增平台无法选，后续可改字典下发。
- ~~`sub2api.js` 首次提交时包含其他模块函数，且 key/account/usage/pricing 页面仍未纳入 Git 跟踪~~ 已解决：四个页面曾于 `b9d8491` 加入、又于 `98de1d4` 按需求删除；`sub2api.js` 现仅保留 13 个分组相关函数。

## 六、远端分支

- 前端：`origin/sub2api-group-management`（基于 `origin/master` @ `2bdbc4b`）
- 后端：`origin/sub2api-group-menu`（基于 `origin/master` @ `e7e1550`）
