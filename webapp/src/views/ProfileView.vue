<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { fetchPreferences, savePreferences } from '../api'
import MarkdownEditor from '../components/MarkdownEditor.vue'

const content = ref('')
const loading = ref(true)
const editor = ref<InstanceType<typeof MarkdownEditor>>()
let poll: ReturnType<typeof setInterval> | undefined

async function load() {
  const data = await fetchPreferences()
  if (!editor.value?.isEditing) content.value = data
}

onMounted(async () => {
  try { await load() } finally { loading.value = false }
  poll = setInterval(load, 5000)
})
onUnmounted(() => { if (poll) clearInterval(poll) })

async function onSave(c: string) {
  await savePreferences(c)
  content.value = c
}
</script>

<template>
  <div class="flex flex-col h-full">
    <div class="px-8 pt-6 pb-4 border-b border-white/[0.06] shrink-0">
      <h1 class="text-xl font-bold text-stone-200 tracking-tight">我的画像</h1>
      <p class="text-[13px] text-stone-500 mt-1">中介哥记录的你的家庭情况、买房动机、需求偏好与优先级</p>
    </div>
    <div class="flex-1 overflow-hidden">
      <MarkdownEditor ref="editor" :content="content" :loading="loading" @save="onSave" />
    </div>
  </div>
</template>
