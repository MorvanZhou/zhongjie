<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { fetchReport, saveReport } from '../api'
import MapView from './MapView.vue'
import MarkdownEditor from '../components/MarkdownEditor.vue'

const subTab = ref<'map' | 'report'>('map')
const reportContent = ref('')
const reportLoading = ref(true)
const reportEditor = ref<InstanceType<typeof MarkdownEditor>>()
let poll: ReturnType<typeof setInterval> | undefined

async function loadReport() {
  const data = await fetchReport()
  if (!reportEditor.value?.isEditing) reportContent.value = data
}

onMounted(async () => {
  try { await loadReport() } finally { reportLoading.value = false }
  poll = setInterval(loadReport, 5000)
})
onUnmounted(() => { if (poll) clearInterval(poll) })

async function onSaveReport(c: string) {
  await saveReport(c)
  reportContent.value = c
}
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header with sub-tabs -->
    <div class="px-8 pt-6 pb-0 border-b border-white/[0.06] shrink-0">
      <h1 class="text-xl font-bold text-stone-200 tracking-tight">推荐房源</h1>
      <p class="text-[13px] text-stone-500 mt-1 mb-4">中介哥为你筛选匹配的房源，地图标注与详细分析报告</p>
      <div class="flex gap-1 -mb-px">
        <button
          @click="subTab = 'map'"
          class="px-5 py-2 text-sm font-medium border-b-2 transition-colors"
          :class="subTab === 'map'
            ? 'border-terra text-stone-200'
            : 'border-transparent text-stone-500 hover:text-stone-300'"
        >房源地图</button>
        <button
          @click="subTab = 'report'"
          class="px-5 py-2 text-sm font-medium border-b-2 transition-colors"
          :class="subTab === 'report'
            ? 'border-terra text-stone-200'
            : 'border-transparent text-stone-500 hover:text-stone-300'"
        >推荐报告</button>
      </div>
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-hidden">
      <div v-show="subTab === 'map'" class="h-full">
        <MapView />
      </div>
      <div v-show="subTab === 'report'" class="h-full">
        <MarkdownEditor ref="reportEditor" :content="reportContent" :loading="reportLoading" @save="onSaveReport" />
      </div>
    </div>
  </div>
</template>
