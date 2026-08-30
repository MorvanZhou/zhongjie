<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const nav = [
  { name: 'profile', label: '我的画像', icon: '◉', desc: '需求与偏好' },
  { name: 'research', label: '调研资料', icon: '◎', desc: '市场与政策' },
  { name: 'recommendations', label: '推荐房源', icon: '⌂', desc: '匹配与对比' },
  { name: 'decision', label: '决策系统', icon: '◈', desc: '预算与取舍' },
]
</script>

<template>
  <div class="flex h-full">
    <!-- Sidebar -->
    <aside class="w-[200px] shrink-0 flex flex-col bg-stone-950 border-r border-white/[0.04] max-md:hidden">
      <div class="px-5 pt-6 pb-5">
        <div class="text-xl font-bold tracking-wide text-stone-200">
          <span class="text-terra">⌂</span> 中介哥
        </div>
        <div class="text-[11px] text-stone-600 mt-1 tracking-widest uppercase">房产顾问工作台</div>
      </div>

      <nav class="flex-1 px-2.5 space-y-0.5">
        <button
          v-for="item in nav"
          :key="item.name"
          @click="router.push({ name: item.name })"
          class="w-full text-left px-3 py-2.5 rounded-lg transition-all duration-200 group"
          :class="(route.name === item.name || (route.name === 'rec-map' && item.name === 'recommendations') || (route.name === 'rec-report' && item.name === 'recommendations'))
            ? 'bg-terra/10 border-l-[3px] border-terra text-stone-200'
            : 'border-l-[3px] border-transparent text-stone-500 hover:text-stone-300 hover:bg-white/[0.03]'"
        >
          <div class="flex items-center gap-2.5">
            <span class="text-base">{{ item.icon }}</span>
            <div>
              <div class="text-[13px] font-medium leading-tight">{{ item.label }}</div>
              <div class="text-[11px] mt-0.5 opacity-50">{{ item.desc }}</div>
            </div>
          </div>
        </button>
      </nav>

      <div class="px-5 py-4 text-[10px] text-stone-700 tracking-wide">
        中介哥 · 实时同步中
      </div>
    </aside>

    <!-- Mobile bottom nav -->
    <nav class="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-stone-950/95 backdrop-blur border-t border-white/[0.06] flex">
      <button
        v-for="item in nav"
        :key="item.name"
        @click="router.push({ name: item.name })"
        class="flex-1 py-3 text-center transition-colors"
        :class="(route.name === item.name || (route.name === 'rec-map' && item.name === 'recommendations') || (route.name === 'rec-report' && item.name === 'recommendations'))
          ? 'text-terra'
          : 'text-stone-500'"
      >
        <div class="text-lg">{{ item.icon }}</div>
        <div class="text-[10px] mt-0.5">{{ item.label }}</div>
      </button>
    </nav>

    <!-- Main content -->
    <main class="flex-1 overflow-hidden max-md:pb-16">
      <router-view />
    </main>
  </div>
</template>
