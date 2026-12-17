<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
      <el-form-item label="名称/Key" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          placeholder="请输入名称或 Key 关键字"
          clearable
          style="width: 240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="keyList">
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="名称" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="Key" align="center" :show-overflow-tooltip="true">
        <template #default="scope">
          <span>{{ maskKey(scope.row.key) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.status === 'active' ? 'success' : 'danger'" size="small">
            {{ scope.row.status === 'active' ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="配额(USD)" align="center" prop="quota" width="110" />
      <el-table-column label="已用(USD)" align="center" prop="quota_used" width="110" />
      <el-table-column label="过期时间" align="center" prop="expires_at" width="170" />
      <el-table-column label="最后使用" align="center" prop="last_used_at" width="170" />
      <el-table-column label="创建时间" align="center" prop="created_at" width="170" />
      <el-table-column label="操作" align="center" width="100" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" size="small"
            @click="handleToggleStatus(scope.row)"
            v-hasPermi="['api:key:edit']">
            {{ scope.row.status === 'active' ? '停用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.page"
      v-model:limit="queryParams.page_size"
      @pagination="getList"
    />
  </div>
</template>

<script setup name="Sub2ApiKey">
import { listKeys, updateKeyStatus } from "@/api/api/sub2api"

const { proxy } = getCurrentInstance()

const keyList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)

const queryParams = reactive({
  page: 1,
  page_size: 10,
  keyword: undefined
})

function maskKey(key) {
  if (!key) return ''
  if (key.length <= 8) return key.slice(0, 2) + '****'
  return key.slice(0, 6) + '****' + key.slice(-4)
}

function getList() {
  loading.value = true
  listKeys(queryParams).then(res => {
    const data = res.data || {}
    keyList.value = data.items || []
    total.value = data.total || 0
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

function handleQuery() {
  queryParams.page = 1
  getList()
}

function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

function handleToggleStatus(row) {
  const next = row.status === 'active' ? 'inactive' : 'active'
  proxy.$modal.confirm('确认要' + (next === 'active' ? '启用' : '停用') + '该 Key 吗？').then(() => {
    return updateKeyStatus(row.id, next)
  }).then(() => {
    proxy.$modal.msgSuccess("操作成功")
    getList()
  }).catch(() => {})
}

getList()
</script>
