# 二次开发记录（RuoYi-Vue3 + RuoYi-Vue）

> 记录日期：2026-12-17
> 类型：若依前后端二次开发 / 中转 API Key 管理对接
> 本文件记录当前有效的交付状态；历史废弃路线见文末。

## 一、当前交付功能：中转 API Key 管理（密钥管理）

### 1.1 功能位置

- 前端菜单：中转站管理 → 密钥管理（component `system/key/index`）
- 前端页面：`src/views/system/key/index.vue`
- API 封装：`src/api/relay/key.js`
- 后端模块：`ruoyi-relay`，Controller `RelayApiKeyController`（`/relay/key/*`）
- 权威文档：后端仓库 `docs/relay-key-requirement.md` + `docs/relay-key-api.md`

### 1.2 已实现能力

| 能力 | 说明 |
| --- | --- |
| 列表 | 后端 `TableDataInfo`（rows/total）；前端按 total 循环分页拉全量（每页≤100），本地过滤 + 本地分页 |
| 查询条件 | 绑定用户（管理员）、是否绑定（已绑定/未绑定，前端过滤） |
| 显隐搜索 | right-toolbar `v-model:showSearch` 生效 |
| 创建密钥 | `system:key:add`；名称必填，备注、绑定用户可选（不填不绑定） |
| 绑定/解绑 | `system:key:edit`；不传 userId 即解绑 |
| 批量分配 | `system:key:edit`；弹窗双列表多选，左栏只列未绑定 key，右栏只列未绑定 key 的用户；不勾用户时后端自动分配 |
| 删除 | `system:key:remove`；二次确认提示"将同时注销 CPAMC 的 key" |
| 权限判断 | 全部按权限码 `system:key:list/add/edit/remove`，不按角色；业务管理员可见可用 |

### 1.3 契约要点（已对齐当前后端）

- 列表响应取 `res.rows` / `res.total`（不是 `res.data`）
- 后端 `pageSize` 上限 100 → 前端 `fetchAllPages` 循环拉取
- 接口权限码 `system:key:*`（非早期文档的 `relay:key:*`）
- 批量分配 `userIds` 可选，不传走后端自动分配
- 删除两端同步（CPAMC + 若依）
- 状态：0 生效 / 1 停用 / 2 处理中（待对账）

## 二、仓库与分支

| 仓库 | 本地路径 | 分支 | HEAD | 远端 |
| --- | --- | --- | --- | --- |
| 前端 | `C:\Users\24531\Desktop\code\RuoYi-Vue3` | `sub2api-group-management` | `4216c59` | `https://github.com/2945186447/RuoYi-Vue3.git` |
| 后端 | `C:\Users\24531\Desktop\code\RuoYi-Vue` | `sub2api-group-menu` | `cd66d1be` | `https://gitee.com/qwre1243/RuoYi-Vue.git` |

两个仓库本地与远端 HEAD 一致，所有改动均已推送。分支均未合并回 master。

> 后端仓库另有若干未跟踪的报告类文件（CODE_REVIEW_REPORT.md 等）和 `docs/deh-integration-design.md`，非本次前端交付内容，未纳入提交。
> `sub2api-lite` 目录当前不是 git 仓库（无 .git），其中早前的 iframe 安全头改动曾提交在 `allow-iframe-embed` 分支（commit `32a513752`），如需使用请先确认该仓库状态。

## 三、本地开发环境（已验证）

| 项 | 值 |
| --- | --- |
| 本地后端 | `http://localhost:8080`（若依 + ruoyi-relay） |
| 本地数据库 | MySQL `localhost:3306/ry-vue`，root/password |
| 前端 dev server | `http://localhost:5173`（后台 job 托管） |
| 前端代理目标 | `.env.development.local` → `VITE_PROXY_TARGET = http://localhost:8080` |
| 代理生效验证 | 浏览器 `/dev-api/relay/key/list` 返回 code=200（远程 9090 是 code=500），确认连本地 |
| 测试数据 | 端到端创建/删除验证已完成，测试数据已清理，relay 表为空 |

切换远程测试机时：改 `.env.development.local` 为 `http://192.168.110.43:9090/prod-api` 并重启 dev server。

## 四、验证记录

- `npm run build:prod` 通过（BUILD_OK），最近一次为提交 `4216c59`。
- 契约测试（Node ESM + request stub，位于 gitignore 的 `.superpowers/sdd/`，不入库）：
  - `relay-key-test.mjs`：list/create/bind/解绑/delete/batch-bind 共 6 项断言全过（RELAY_KEY_TEST_PASS）。
- 浏览器实测：
  - 创建 key 后列表立即显示（脱敏 key、状态、创建人、时间、分页正确）；
  - "是否绑定"选未绑定只显示未绑定 key，总数与分页一致；
  - 隐藏搜索按钮可切换表单显隐；
  - 批量分配左栏过滤已绑定 key、右栏过滤已有 key 的用户；
  - 测试数据（pg-*、filter-* 等）均通过页面接口删除，环境干净。
- 未做：非 admin 业务管理员登录实测（按权限码判断的代码逻辑已核对）；超过 100 条 key 时的循环分页实测（逻辑由 total 驱动）。

## 五、部署到服务器注意事项

1. 后端发布含 `ruoyi-relay` 模块的版本，CPAMC 地址与 management key 放服务器外部配置（不进 git）。
2. 服务器数据库执行 `sql/relay_key_menu.sql`（按钮权限 `system:key:*`，授权给角色）及 relay 表建表 SQL。
3. 前端构建后由 nginx 托管，prod-api 反代到若依后端；`.env.development.local` 不入库、不影响生产。
4. 前端仓库克隆后检出 `sub2api-group-management`，后端检出 `sub2api-group-menu`，即可还原本记录的全部有效代码。

## 六、历史废弃路线（不再有效）

- 早期曾开发 sub2api 代理接口 + 分组管理页 + art-design-pro 皮肤，后按需求演进全部删除；相关记录见 `docs/sub2api-group-management-deploy.md`。
- iframe 嵌入 sub2api 的方案因 sub2api 返回 `X-Frame-Options: DENY` 被浏览器拒绝；后来改为在若依内自建密钥管理页对接 relay 接口。
- 本地数据库曾清理"AI 资源管理 / sub2api / 若依官网 / 中转管理(重复)"等历史菜单，仅保留"中转站管理 → 密钥管理"（及你后续新增的 CPAMC 外链菜单）。
