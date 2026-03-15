<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import MarkdownIt from 'markdown-it'

const props = defineProps<{
  content: string
  loading?: boolean
}>()

const emit = defineEmits<{
  save: [content: string]
}>()

const md = new MarkdownIt({ html: true, linkify: true, typographer: true })

const isEditing = ref(false)
const editContent = ref('')
const saving = ref(false)
const toast = ref('')

const rendered = computed(() => md.render(props.content || ''))
const previewHtml = computed(() => md.render(editContent.value || ''))

function startEdit() {
  editContent.value = props.content
  isEditing.value = true
}

function cancelEdit() {
  isEditing.value = false
}

async function save() {
  saving.value = true
  try {
    emit('save', editContent.value)
    isEditing.value = false
    toast.value = '已保存'
    setTimeout(() => { toast.value = '' }, 2000)
  } finally {
    saving.value = false
  }
}

watch(() => props.content, () => {
  if (isEditing.value) editContent.value = props.content
})

defineExpose({ isEditing })
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Toolbar -->
    <div class="flex items-center gap-2 px-6 py-3 border-b border-white/[0.06] shrink-0">
      <template v-if="!isEditing">
        <button
          @click="startEdit"
          class="px-4 py-1.5 rounded-md bg-terra/20 text-terra text-sm font-medium hover:bg-terra/30 transition-colors"
        >编辑</button>
      </template>
      <template v-else>
        <button
          @click="save"
          :disabled="saving"
          class="px-4 py-1.5 rounded-md bg-sage/20 text-sage text-sm font-medium hover:bg-sage/30 transition-colors disabled:opacity-50"
        >{{ saving ? '保存中…' : '保存' }}</button>
        <button
          @click="cancelEdit"
          class="px-4 py-1.5 rounded-md border border-white/[0.08] text-stone-400 text-sm hover:text-stone-300 hover:border-white/[0.12] transition-colors"
        >取消</button>
      </template>

      <span v-if="toast" class="ml-3 text-sm text-sage animate-pulse">{{ toast }}</span>

      <div v-if="loading" class="ml-auto text-xs text-stone-500">加载中…</div>
    </div>

    <!-- View mode -->
    <div v-if="!isEditing" class="flex-1 overflow-y-auto scroll-thin px-8 py-6">
      <div v-if="!content && !loading" class="text-stone-500 text-center py-12">暂无内容</div>
      <div v-else class="md-body max-w-4xl" v-html="rendered"></div>
    </div>

    <!-- Edit mode: split pane -->
    <div v-else class="flex-1 flex overflow-hidden">
      <!-- Editor -->
      <div class="flex-1 flex flex-col border-r border-white/[0.06]">
        <div class="px-4 py-1.5 text-xs text-stone-500 border-b border-white/[0.06]">Markdown 源码</div>
        <textarea
          v-model="editContent"
          spellcheck="false"
          class="flex-1 w-full resize-none bg-transparent text-stone-300 text-sm leading-relaxed p-4 outline-none font-mono scroll-thin"
          placeholder="在此编辑 Markdown 内容…"
        ></textarea>
      </div>
      <!-- Preview -->
      <div class="flex-1 flex flex-col">
        <div class="px-4 py-1.5 text-xs text-stone-500 border-b border-white/[0.06]">实时预览</div>
        <div class="flex-1 overflow-y-auto scroll-thin px-6 py-4">
          <div class="md-body max-w-none" v-html="previewHtml"></div>
        </div>
      </div>
    </div>
  </div>
</template>
