<script setup name="SystemKey">
import { listKeys, createKey, bindKey, deleteKey, batchBindKeys } from '@/api/relay/key'
import { listUser } from '@/api/system/user'

const { proxy } = getCurrentInstance()

const loading = ref(true)
const allKeys = ref([])
// 管理入口按权限码判断，不按角色；与按钮上的 v-hasPermi 保持一致
const canList = computed(() => proxy.$auth.hasPermi('system:key:list'))
const canAdd = computed(() => proxy.$auth.hasPermi('system:key:add'))
const canEdit = computed(() => proxy.$auth.hasPermi('system:key:edit'))
const canRemove = computed(() => proxy.$auth.hasPermi('system:key:remove'))
const showSearch = ref(true)
const userOptions = ref([])
const queryParams = reactive({ pageNum: 1, pageSize: 10, userId: undefined, bound: undefined })

// 后端 pageSize 上限 100：按 total 循环分页拉全量（key / 用户都走这里）
async function fetchAllPages(fetchPage, size = 100) {
  const all = []
  let page = 1
  let pagesTotal = 0
  while (true) {
    const res = await fetchPage({ pageNum: page, pageSize: size })
    const rows = Array.isArray(res.rows) ? res.rows : []
    all.push(...rows)
    pagesTotal = res.total || 0
    if (rows.length === 0 || all.length >= pagesTotal) break
    page++
  }
  return all
}

// 全量 key 在本地按“是否绑定”过滤 + 本地分页，total 与分页始终一致
const filteredKeys = computed(() => allKeys.value.filter(k => {
  if (queryParams.bound === '0') return !k.userId
  if (queryParams.bound === '1') return !!k.userId
  return true
}))
const total = computed(() => filteredKeys.value.length)
const pagedKeys = computed(() => filteredKeys.value.slice(
  (queryParams.pageNum - 1) * queryParams.pageSize,
  queryParams.pageNum * queryParams.pageSize
))

const createOpen = ref(false)
const createForm = reactive({ keyName: '', remark: '', userId: undefined })
const createRules = {
  keyName: [{ required: true, message: '请输入密钥名称', trigger: 'blur' }]
}

const bindOpen = ref(false)
const bindForm = reactive({ id: null, userId: null })

// 批量分配：左右两栏多选，按勾选顺序一一配对
const batchOpen = ref(false)
const selectedKeys = ref([])
const selectedUsers = ref([])
// 左栏只显示未分配（userId 为空）的 key（复用主列表全量数据）
const availableKeys = computed(() => allKeys.value.filter(k => !k.userId))
// 右栏只显示尚未绑定 key 的用户
const availableUsers = computed(() => {
  const bound = new Set(allKeys.value.filter(k => k.userId).map(k => k.userId))
  return userOptions.value.filter(u => !bound.has(u.userId))
})

function openBatch() {
  selectedKeys.value = []
  selectedUsers.value = []
  batchOpen.value = true
  if (!userOptions.value.length) loadUsers()
}

function submitBatch() {
  if (selectedKeys.value.length === 0) {
    proxy.$modal.msgWarning('请先在左栏勾选要分配的密钥')
    return
  }
  const data = { keyIds: [...selectedKeys.value] }
  // 右栏未勾选用户时不传 userIds，后端自动分配给无 key 用户
  if (selectedUsers.value.length > 0) {
    if (selectedKeys.value.length !== selectedUsers.value.length) {
      proxy.$modal.msgWarning('勾选用户时需与密钥数量一致，按顺序一一配对')
      return
    }
    data.userIds = [...selectedUsers.value]
  }
  batchBindKeys(data).then(res => {
    proxy.$modal.msgSuccess('批量分配成功 ' + (res.data || 0) + ' 条')
    batchOpen.value = false
    getList()
  }).catch(err => {
    if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
  })
}

function statusType(status) {
  if (status === '0') return 'success'
  if (status === '1') return 'info'
  if (status === '2') return 'danger'
  return 'info'
}

function statusLabel(status) {
  if (status === '0') return '生效'
  if (status === '1') return '停用'
  if (status === '2') return '处理中（待对账）'
  return status || '-'
}

function getList() {
  loading.value = true
  fetchAllPages(p => listKeys({ ...p, userId: queryParams.userId })).then(rows => {
    allKeys.value = rows
    loading.value = false
  }).catch(() => {
    allKeys.value = []
    loading.value = false
  })
}

function loadUsers() {
  fetchAllPages(p => listUser(p)).then(rows => {
    userOptions.value = rows
  }).catch(() => {
    userOptions.value = []
  })
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function resetQuery() {
  queryParams.pageNum = 1
  queryParams.userId = undefined
  queryParams.bound = undefined
  getList()
}

function resetCreateForm() {
  createForm.keyName = ''
  createForm.remark = ''
  createForm.userId = undefined
}

function handleCreate() {
  resetCreateForm()
  createOpen.value = true
  nextTick(() => proxy.$refs.createRef && proxy.$refs.createRef.clearValidate())
}

function submitCreate() {
  proxy.$refs.createRef.validate(valid => {
    if (!valid) return
    const payload = { keyName: createForm.keyName, remark: createForm.remark }
    // 绑定用户留空时不传 userId（默认不绑定）；只有明确选择才传给后端指定用户。
    if (canEdit.value && createForm.userId) payload.userId = createForm.userId
    createKey(payload).then(() => {
      proxy.$modal.msgSuccess('创建成功')
      createOpen.value = false
      getList()
    }).catch(err => {
      if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
    })
  })
}

function handleBind(row) {
  bindForm.id = row.id
  bindForm.userId = row.userId || null
  bindOpen.value = true
  nextTick(() => proxy.$refs.bindRef && proxy.$refs.bindRef.clearValidate())
}

function submitBind() {
  // userId 不传则后端解绑
  bindKey(bindForm.id, bindForm.userId).then(() => {
    proxy.$modal.msgSuccess(bindForm.userId ? '绑定成功' : '已解除绑定')
    bindOpen.value = false
    getList()
  }).catch(err => {
    if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('确认删除密钥「' + row.keyName + '」？将同时注销 CPAMC 的 key，使用该 key 的客户端会失效。').then(() => {
    return deleteKey(row.id)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(err => {
    if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
  })
}

getList()
if (canEdit.value) loadUsers()
</script>

<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-if="canList" v-show="showSearch" label-width="68px">
      <el-form-item label="绑定用户" prop="userId">
        <el-select v-model="queryParams.userId" placeholder="全部用户" clearable filterable style="width: 240px" @change="handleQuery">
          <el-option v-for="u in userOptions" :key="u.userId" :label="u.nickName + ' (' + u.userName + ')'" :value="u.userId" />
        </el-select>
      </el-form-item>
      <el-form-item label="是否绑定" prop="bound">
        <el-select v-model="queryParams.bound" placeholder="全部" clearable style="width: 120px" @change="handleQuery">
          <el-option label="已绑定" value="1" />
          <el-option label="未绑定" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleCreate" v-hasPermi="['system:key:add']">创建密钥</el-button>
      </el-col>
      <el-col :span="1.5" v-if="canEdit">
        <el-button type="success" plain icon="Sort" @click="openBatch" v-hasPermi="['system:key:edit']">批量分配</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="pagedKeys">
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="名称" align="center" prop="keyName" :show-overflow-tooltip="true" />
      <el-table-column label="密钥" align="center" prop="keyPrefix" width="140" />
      <el-table-column label="绑定用户" align="center" width="140">
        <template #default="scope">{{ userOptions.find(u => u.userId === scope.row.userId)?.nickName || scope.row.userId }}</template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="130">
        <template #default="scope">
          <el-tag :type="statusType(scope.row.status)" size="small">{{ statusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建人" align="center" prop="createBy" width="120" />
      <el-table-column label="创建时间" align="center" prop="createTime" width="170" />
      <el-table-column label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
      <el-table-column label="操作" align="center" width="180" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button v-if="canEdit" link type="primary" size="small" @click="handleBind(scope.row)" v-hasPermi="['system:key:edit']">绑定用户</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(scope.row)" v-hasPermi="['system:key:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
    />

    <el-dialog v-model="createOpen" title="创建密钥" width="500px" append-to-body>
      <el-form ref="createRef" :model="createForm" :rules="createRules" label-width="80px">
        <el-form-item label="名称" prop="keyName">
          <el-input v-model="createForm.keyName" placeholder="请输入密钥名称" />
        </el-form-item>
        <el-form-item v-if="canEdit" label="绑定用户" prop="userId">
          <el-select v-model="createForm.userId" placeholder="不填默认不绑定" clearable filterable style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="u.nickName + ' (' + u.userName + ')'" :value="u.userId" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="createForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createOpen = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="bindOpen" title="绑定用户" width="500px" append-to-body>
      <el-form ref="bindRef" :model="bindForm" label-width="80px">
        <el-form-item label="绑定用户" prop="userId">
          <el-select v-model="bindForm.userId" placeholder="不填则解除绑定" clearable filterable style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="u.nickName + ' (' + u.userName + ')'" :value="u.userId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bindOpen = false">取消</el-button>
        <el-button type="primary" @click="submitBind">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="batchOpen" title="批量分配" width="900px" append-to-body>
      <el-row :gutter="16">
        <el-col :span="12">
          <div class="batch-title">密钥（{{ selectedKeys.length }} 已选）</div>
          <el-table :data="availableKeys" height="360" @selection-change="rows => selectedKeys = rows.map(r => r.id)">
            <el-table-column type="selection" width="45" />
            <el-table-column label="ID" prop="id" width="70" />
            <el-table-column label="名称" prop="keyName" :show-overflow-tooltip="true" />
            <el-table-column label="密钥" prop="keyPrefix" width="130" />
          </el-table>
        </el-col>
        <el-col :span="12">
          <div class="batch-title">用户（{{ selectedUsers.length }} 已选）</div>
          <el-table :data="availableUsers" height="360" @selection-change="rows => selectedUsers = rows.map(r => r.userId)">
            <el-table-column type="selection" width="45" />
            <el-table-column label="ID" prop="userId" width="70" />
            <el-table-column label="用户" prop="nickName" :show-overflow-tooltip="true" />
            <el-table-column label="账号" prop="userName" :show-overflow-tooltip="true" />
          </el-table>
        </el-col>
      </el-row>
      <template #footer>
        <el-button @click="batchOpen = false">取消</el-button>
        <el-button type="primary" @click="submitBatch">确定分配</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.batch-title { font-weight: 600; margin-bottom: 8px; color: var(--el-text-color-primary); }
</style>
