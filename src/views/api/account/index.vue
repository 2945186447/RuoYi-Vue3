<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
      <el-form-item label="关键字" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          placeholder="请输入账号名称/备注关键字"
          clearable
          style="width: 240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="平台" prop="platform">
        <el-tooltip content="后端暂未支持平台筛选，待后端增加 platform 参数后启用" placement="top">
          <el-select v-model="queryParams.platform" placeholder="全部平台" clearable disabled style="width: 160px">
            <el-option v-for="p in platformOptions" :key="p.value" :label="p.label" :value="p.value" />
          </el-select>
        </el-tooltip>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="accountList">
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="名称" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="平台" align="center" prop="platform" width="120" />
      <el-table-column label="类型" align="center" prop="type" width="120" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <el-tag :type="statusType(scope.row.status)" size="small">{{ statusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="并发" align="center" prop="concurrency" width="80" />
      <el-table-column label="倍率" align="center" prop="rate_multiplier" width="90" />
      <el-table-column label="备注" align="center" prop="notes" :show-overflow-tooltip="true" />
      <el-table-column label="创建时间" align="center" prop="created_at" width="170" />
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

<script setup name="Sub2ApiAccount">
import { listAccounts } from "@/api/api/sub2api"

const { proxy } = getCurrentInstance()

const accountList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const platformOptions = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'deepseek', label: 'DeepSeek' }
]

const queryParams = reactive({
  page: 1,
  page_size: 10,
  keyword: undefined,
  platform: undefined
})

function statusLabel(s) {
  const map = { active: '正常', inactive: '停用', error: '异常' }
  return map[s] || s || '-'
}

function statusType(s) {
  if (s === 'active') return 'success'
  if (s === 'error') return 'danger'
  return 'info'
}

function getList() {
  loading.value = true
  const params = {
    page: queryParams.page,
    page_size: queryParams.page_size,
    // 后端 accounts() 绑定的是 keyword，再由后端 query() 转成 sub2api 的 search。
    // 这里必须发 keyword，否则keyword为 null、关键字搜索永远失效。
    keyword: queryParams.keyword
  }
  listAccounts(params).then(res => {
    const data = res.data || {}
    accountList.value = data.items || []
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

getList()
</script>
