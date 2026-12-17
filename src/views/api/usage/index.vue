<template>
  <div class="app-container">
    <el-row :gutter="16" class="mb8">
      <el-col :span="6" v-for="card in statCards" :key="card.label">
        <el-card shadow="hover">
          <div class="stat-label">{{ card.label }}</div>
          <div class="stat-value">{{ card.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="mb8">
      <template #header>
        <div class="card-header">
          <span>按模型费用（当前页用量明细汇总，USD）</span>
        </div>
      </template>
      <div ref="chartRef" style="height: 280px"></div>
    </el-card>

    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
      <el-form-item label="日期范围">
        <el-date-picker
          v-model="dateRange"
          value-format="YYYY-MM-DD"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="usageList">
      <el-table-column label="时间" align="center" prop="created_at" width="170" />
      <el-table-column label="模型" align="center" prop="model" :show-overflow-tooltip="true" />
      <el-table-column label="请求类型" align="center" prop="request_type" width="100" />
      <el-table-column label="输入Token" align="center" prop="input_tokens" width="110" />
      <el-table-column label="输出Token" align="center" prop="output_tokens" width="110" />
      <el-table-column label="总Token" align="center" prop="total_tokens" width="100" />
      <el-table-column label="费用(USD)" align="center" prop="total_cost" width="110" />
      <el-table-column label="实际扣费" align="center" prop="actual_cost" width="110" />
      <el-table-column label="倍率" align="center" prop="rate_multiplier" width="80" />
      <el-table-column label="耗时(ms)" align="center" prop="duration_ms" width="100" />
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

<script setup name="Sub2ApiUsage">
import * as echarts from 'echarts'
import { getStats, listUsage } from "@/api/api/sub2api"

const { proxy } = getCurrentInstance()

const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const usageList = ref([])
const dateRange = ref([])
const stats = ref({})
const chartRef = ref(null)
let chart = null

const queryParams = reactive({
  page: 1,
  page_size: 10,
  start_date: undefined,
  end_date: undefined
})

const statCards = computed(() => {
  const s = stats.value || {}
  return [
    { label: '累计请求', value: formatNumber(s.total_requests) },
    { label: '累计 Token', value: formatNumber(s.total_tokens) },
    { label: '累计费用 (USD)', value: '$' + formatMoney(s.total_cost) },
    { label: '今日费用 (USD)', value: '$' + formatMoney(s.today_cost) }
  ]
})

function formatNumber(n) {
  return n == null ? '0' : Number(n).toLocaleString()
}

function formatMoney(n) {
  return n == null ? '0.00' : Number(n).toFixed(2)
}

function loadStats() {
  getStats().then(res => {
    stats.value = res.data || {}
  }).catch(() => {})
}

function getList() {
  loading.value = true
  const params = {
    page: queryParams.page,
    page_size: queryParams.page_size,
    start_date: dateRange.value ? dateRange.value[0] : undefined,
    end_date: dateRange.value ? dateRange.value[1] : undefined
  }
  listUsage(params).then(res => {
    const data = res.data || {}
    usageList.value = data.items || []
    total.value = data.total || 0
    loading.value = false
    renderChart(usageList.value)
  }).catch(() => {
    loading.value = false
  })
}

function renderChart(rows) {
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  const map = {}
  rows.forEach(r => {
    const model = r.model || '未知'
    map[model] = (map[model] || 0) + Number(r.total_cost || 0)
  })
  const names = Object.keys(map)
  const values = names.map(n => Number(map[n].toFixed(4)))
  chart.setOption({
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: names, axisLabel: { rotate: 20 } },
    yAxis: { type: 'value', name: 'USD' },
    series: [{ type: 'bar', data: values, barMaxWidth: 40 }]
  }, true)
}

function handleQuery() {
  queryParams.page = 1
  getList()
}

function resetQuery() {
  dateRange.value = []
  proxy.resetForm("queryRef")
  handleQuery()
}

function handleResize() {
  if (chart) chart.resize()
}

onMounted(() => {
  loadStats()
  getList()
  // 侧栏折叠/窗口缩放后让图表重算尺寸，避免留白或裁切
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (chart) {
    chart.dispose()
    chart = null
  }
})
</script>

<style scoped>
.stat-label { font-size: 13px; color: #909399; }
.stat-value { font-size: 22px; font-weight: 600; margin-top: 6px; }
.card-header { font-weight: 600; }
</style>
