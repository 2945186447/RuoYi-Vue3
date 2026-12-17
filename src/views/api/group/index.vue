<script setup name="Sub2ApiGroup">
import {
  listGroups, createGroup, updateGroup, toggleGroup, duplicateGroup, deleteGroup
} from '@/api/api/sub2api'
import { changedFields } from './form'

const { proxy } = getCurrentInstance()

const loading = ref(true)
const showSearch = ref(true)
const groupList = ref([])
const total = ref(0)

const platformOptions = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'zhipu', label: '智谱' }
]
const statusOptions = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' }
]

const queryParams = reactive({
  page: 1,
  page_size: 10,
  platform: undefined,
  status: undefined,
  search: undefined,
  is_exclusive: undefined
})

// 新建/修改对话框
const dialogVisible = ref(false)
const dialogTitle = computed(() => (form.id ? '修改分组' : '新建分组'))
const form = reactive({ id: null, name: '', description: '', platform: '', rate_multiplier: 1, is_exclusive: false })
const rules = {
  name: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
  platform: [{ required: true, message: '请选择平台', trigger: 'change' }],
  rate_multiplier: [{ required: true, message: '请输入倍率', trigger: 'blur' }]
}

function getList() {
  loading.value = true
  listGroups(queryParams).then(res => {
    const data = res.data || {}
    groupList.value = Array.isArray(data.items) ? data.items : []
    total.value = data.total || 0
    loading.value = false
  }).catch(() => {
    groupList.value = []
    total.value = 0
    loading.value = false
  })
}

function handleQuery() {
  queryParams.page = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

// 打开对话框时的原始值快照，修改时据此计算差量
const originalForm = ref(null)

function resetForm() {
  form.id = null
  form.name = ''
  form.description = ''
  form.platform = ''
  form.rate_multiplier = 1
  form.is_exclusive = false
  originalForm.value = null
}

function openDialog() {
  dialogVisible.value = true
  nextTick(() => {
    proxy.$refs.formRef && proxy.$refs.formRef.clearValidate()
  })
}

function handleAdd() {
  resetForm()
  openDialog()
}

function handleUpdate(row) {
  resetForm()
  form.id = row.id
  form.name = row.name
  form.description = row.description || ''
  form.platform = row.platform
  form.rate_multiplier = row.rate_multiplier
  form.is_exclusive = !!row.is_exclusive
  originalForm.value = { ...form }
  openDialog()
}

function handleSave() {
  // 用 ElForm 的 rules 做字段级必填校验（name/platform/rate_multiplier）
  proxy.$refs.formRef.validate(valid => {
    if (!valid) return
    const payload = changedFields(originalForm.value, form)
    if (form.id && Object.keys(payload).length === 0) {
      dialogVisible.value = false
      return
    }
    const request = form.id ? updateGroup(form.id, payload) : createGroup(payload)
    request.then(() => {
      proxy.$modal.msgSuccess(form.id ? '修改成功' : '新建成功')
      dialogVisible.value = false
      getList()
    }).catch(err => {
      proxy.$modal.msgError((err && err.msg) || (err && err.message) || '操作失败')
    })
  })
}

function handleToggle(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  toggleGroup(row.id, next).then(res => {
    proxy.$modal.msgSuccess(next === 'active' ? '已启用' : '已停用')
    getList()
  }).catch(err => {
    if (err && (err.msg || err.message)) proxy.$modal.msgError(err.msg || err.message)
  })
}

function handleDuplicate(row) {
  duplicateGroup(row.id).then(res => {
    proxy.$modal.msgSuccess('复制成功')
    getList()
  }).catch(err => {
    if (err && (err.msg || err.message)) proxy.$modal.msgError(err.msg || err.message)
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('确认删除分组「' + row.name + '」？若该分组仍有关联账号或 Key，sub2api 会拒绝删除。').then(() => {
    return deleteGroup(row.id)
  }).then(res => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(err => {
    if (err && (err.msg || err.message)) proxy.$modal.msgError(err.msg || err.message)
  })
}

function statusType(s) {
  return s === 'active' ? 'success' : 'info'
}

getList()
</script>

<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="名称" prop="search">
        <el-input v-model="queryParams.search" placeholder="请输入分组名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="平台" prop="platform">
        <el-select v-model="queryParams.platform" placeholder="全部平台" clearable style="width: 160px">
          <el-option v-for="p in platformOptions" :key="p.value" :label="p.label" :value="p.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 120px">
          <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="独享" prop="is_exclusive">
        <el-select v-model="queryParams.is_exclusive" placeholder="全部" clearable style="width: 110px">
          <el-option label="是" :value="true" />
          <el-option label="否" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['api:pricing:edit']">新增</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="groupList">
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="分组名称" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="描述" align="center" prop="description" :show-overflow-tooltip="true" />
      <el-table-column label="平台" align="center" prop="platform" width="120" />
      <el-table-column label="倍率" align="center" prop="rate_multiplier" width="90">
        <template #default="scope">{{ scope.row.rate_multiplier }}x</template>
      </el-table-column>
      <el-table-column label="独享" align="center" prop="is_exclusive" width="80">
        <template #default="scope">
          <el-tag :type="scope.row.is_exclusive ? 'warning' : 'info'" size="small">{{ scope.row.is_exclusive ? '是' : '否' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-tag :type="statusType(scope.row.status)" size="small">{{ scope.row.status === 'active' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="账号数" align="center" prop="account_count" width="90" />
      <el-table-column label="排序" align="center" prop="sort_order" width="80" />
      <el-table-column label="创建时间" align="center" prop="created_at" width="170" />
      <el-table-column label="操作" align="center" width="220" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" size="small" @click="handleUpdate(scope.row)" v-hasPermi="['api:pricing:edit']">修改</el-button>
          <el-button link type="primary" size="small" @click="handleToggle(scope.row)" v-hasPermi="['api:pricing:edit']">
            {{ scope.row.status === 'active' ? '停用' : '启用' }}
          </el-button>
          <el-button link type="primary" size="small" @click="handleDuplicate(scope.row)" v-hasPermi="['api:pricing:edit']">复制</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(scope.row)" v-hasPermi="['api:pricing:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.page" v-model:limit="queryParams.page_size" @pagination="getList" />

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="分组名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分组名称" />
        </el-form-item>
        <el-form-item label="平台" prop="platform">
          <el-select v-model="form.platform" placeholder="请选择平台" style="width: 100%">
            <el-option v-for="p in platformOptions" :key="p.value" :label="p.label" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="请输入描述" />
        </el-form-item>
        <el-form-item label="倍率" prop="rate_multiplier">
          <el-input-number v-model="form.rate_multiplier" :min="0" :precision="4" :step="0.05" style="width: 100%" />
        </el-form-item>
        <el-form-item label="独享" prop="is_exclusive">
          <el-switch v-model="form.is_exclusive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
