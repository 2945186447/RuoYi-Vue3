<template>
  <div class="app-container">
    <el-row :gutter="10" class="mb8">
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-alert
      title="数据实时来自 sub2api 分组配置。倍率编辑涉及生产计费，本页仅做查看，修改请在 sub2api 后台操作。"
      type="info"
      :closable="false"
      show-icon
      class="mb8"
    />

    <el-table v-loading="loading" :data="groupList">
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="分组名称" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="描述" align="center" prop="description" :show-overflow-tooltip="true" />
      <el-table-column label="平台" align="center" prop="platform" width="120" />
      <el-table-column label="倍率" align="center" prop="rate_multiplier" width="100">
        <template #default="scope">{{ scope.row.rate_multiplier }}x</template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'" size="small">
            {{ scope.row.status === 'active' ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="账号数" align="center" prop="account_count" width="90" />
      <el-table-column label="模型定价数" align="center" width="110">
        <template #default="scope">{{ (scope.row.model_pricing || []).length }}</template>
      </el-table-column>
      <el-table-column label="长上下文计费" align="center" width="120">
        <template #default="scope">
          <el-tag :type="scope.row.long_context_pricing_enabled ? 'success' : 'info'" size="small">
            {{ scope.row.long_context_pricing_enabled ? '开' : '关' }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup name="Sub2ApiPricing">
import { listGroups } from "@/api/api/sub2api"

const loading = ref(true)
const showSearch = ref(true)
const groupList = ref([])

function getList() {
  loading.value = true
  listGroups().then(res => {
    const data = res.data
    groupList.value = Array.isArray(data) ? data : []
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

getList()
</script>
