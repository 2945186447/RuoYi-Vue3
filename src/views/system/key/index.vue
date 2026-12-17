<script setup name="SystemKey">
import { listKeys, createKey, bindKey, deleteKey } from '@/api/relay/key'
import { listUser } from '@/api/system/user'

const { proxy } = getCurrentInstance()

const loading = ref(true)
const keyList = ref([])
const isAdmin = computed(() => proxy.$auth.hasRole('admin'))
const userOptions = ref([])
const queryParams = reactive({ userId: undefined })

const createOpen = ref(false)
const createForm = reactive({ keyName: '', remark: '', userId: undefined })
const createRules = {
  keyName: [{ required: true, message: '请输入密钥名称', trigger: 'blur' }]
}

const bindOpen = ref(false)
const bindForm = reactive({ id: null, userId: null })
const bindRules = {
  userId: [{ required: true, message: '请选择绑定用户', trigger: 'change' }]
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
  listKeys(queryParams.userId).then(res => {
    keyList.value = Array.isArray(res.data) ? res.data : []
    loading.value = false
  }).catch(() => {
    keyList.value = []
    loading.value = false
  })
}

function loadUsers() {
  listUser({ pageNum: 1, pageSize: 1000 }).then(res => {
    userOptions.value = Array.isArray(res.rows) ? res.rows : []
  })
}

function handleQuery() {
  getList()
}

function resetQuery() {
  queryParams.userId = undefined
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
    if (isAdmin.value && createForm.userId) payload.userId = createForm.userId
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
  proxy.$refs.bindRef.validate(valid => {
    if (!valid) return
    bindKey(bindForm.id, bindForm.userId).then(() => {
      proxy.$modal.msgSuccess('绑定成功')
      bindOpen.value = false
      getList()
    }).catch(err => {
      if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
    })
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('确认删除密钥「' + row.keyName + '」的若依记录？注意：仅删除若依本地记录，CPAMC 中的 key 不受影响。').then(() => {
    return deleteKey(row.id)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(err => {
    if (err && (err.message || err.msg)) proxy.$modal.msgError(err.message || err.msg)
  })
}

getList()
if (isAdmin.value) loadUsers()
</script>

<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="isAdmin" label-width="68px">
      <el-form-item label="绑定用户" prop="userId">
        <el-select v-model="queryParams.userId" placeholder="全部用户" clearable filterable style="width: 240px" @change="handleQuery">
          <el-option v-for="u in userOptions" :key="u.userId" :label="u.nickName + ' (' + u.userName + ')'" :value="u.userId" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleCreate" v-hasPermi="['relay:key:add']">创建密钥</el-button>
      </el-col>
      <right-toolbar @queryTable="getList"></right-toolbar>
    </el-row>

    <el-alert
      title="密钥明文不会展示；删除仅移除若依记录，不会注销 CPAMC 中的 key。"
      type="info"
      :closable="false"
      show-icon
      class="mb8"
    />

    <el-table v-loading="loading" :data="keyList">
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
          <el-button v-if="isAdmin" link type="primary" size="small" @click="handleBind(scope.row)" v-hasPermi="['relay:key:edit']">绑定用户</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(scope.row)" v-hasPermi="['relay:key:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="createOpen" title="创建密钥" width="500px" append-to-body>
      <el-form ref="createRef" :model="createForm" :rules="createRules" label-width="80px">
        <el-form-item label="名称" prop="keyName">
          <el-input v-model="createForm.keyName" placeholder="请输入密钥名称" />
        </el-form-item>
        <el-form-item v-if="isAdmin" label="绑定用户" prop="userId">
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
      <el-form ref="bindRef" :model="bindForm" :rules="bindRules" label-width="80px">
        <el-form-item label="绑定用户" prop="userId">
          <el-select v-model="bindForm.userId" placeholder="请选择用户" filterable style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="u.nickName + ' (' + u.userName + ')'" :value="u.userId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bindOpen = false">取消</el-button>
        <el-button type="primary" @click="submitBind">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
