<script setup lang="ts">
const props = defineProps<{
  property: {
    _i: number
    name: string
    searchName?: string
    area?: string
    price?: string
    priceDetail?: string
    layout?: string
    highlights: string[]
    concerns: string[]
    comment?: string
    matchScore?: number
    isReference?: boolean
    color: string
    sources: { label: string; url: string }[]
  }
  index: number
  active: boolean
  nearbyItems: { icon: string; label: string; query: string }[]
  showMapLink?: boolean
}>()

const emit = defineEmits<{
  click: []
  openNearby: [idx: number, query: string]
  openMap: [idx: number]
}>()

function onNearbyChange(e: Event, idx: number) {
  e.stopPropagation()
  const sel = e.target as HTMLSelectElement
  if (sel.value) {
    emit('openNearby', idx, sel.value)
    sel.value = ''
  }
}

function onMapClick(e: Event) {
  e.stopPropagation()
  emit('openMap', props.index)
}
</script>

<template>
  <div
    :id="'card-' + index"
    class="group rounded-lg border mb-2 cursor-pointer transition-all duration-200 hover:bg-white/[0.04] hover:border-white/[0.1]"
    :class="[
      property.isReference ? 'border-dashed border-white/[0.06]' : 'border-white/[0.06]',
    ]"
    :style="{
      borderLeftColor: active ? '#d4845a' : 'transparent',
      borderLeftWidth: '3px',
      background: active ? 'rgba(212,132,90,0.06)' : undefined,
      boxShadow: active ? '0 0 20px rgba(212,132,90,0.1)' : undefined,
    }"
    @click="emit('click')"
  >
    <div class="p-3.5 pl-4">
      <!-- Top row -->
      <div class="flex items-center gap-2.5 mb-2">
        <span
          class="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-md"
          :style="{ background: property.color }"
        >{{ property.isReference ? '参' : index + 1 }}</span>
        <span class="text-base font-semibold text-stone-200">{{ property.name }}</span>
        <span class="ml-auto text-[11px] text-stone-500 px-2 py-0.5 border border-white/[0.06] rounded-full">{{ property.area || '' }}</span>
      </div>

      <!-- Price -->
      <div class="text-[15px] font-semibold text-coral tabular-nums mb-0.5">
        {{ property.price || '' }} · {{ property.layout || '' }}
      </div>
      <div class="text-[13px] text-stone-500 leading-snug mb-2">{{ property.priceDetail || '' }}</div>

      <!-- Tags -->
      <div class="flex flex-wrap gap-1">
        <span v-for="h in property.highlights" :key="h" class="text-xs px-2 py-0.5 rounded bg-sage/10 text-sage">{{ h }}</span>
        <span v-for="c in property.concerns" :key="c" class="text-xs px-2 py-0.5 rounded bg-gold/10 text-gold">{{ c }}</span>
      </div>

      <!-- Score -->
      <div v-if="property.matchScore" class="mt-1.5 text-xs text-stone-500">
        匹配度 {{ '⭐'.repeat(property.matchScore) }}
      </div>

      <!-- Comment (shown in card-only mode for more context) -->
      <div v-if="showMapLink && property.comment" class="mt-2 text-[13px] text-stone-400 leading-relaxed">
        {{ property.comment }}
      </div>

      <!-- Map link button (no-AMap fallback) -->
      <button
        v-if="showMapLink"
        @click="onMapClick($event)"
        class="mt-2.5 w-full py-2 rounded-md border border-terra/30 bg-terra/10 text-terra text-sm font-medium hover:bg-terra/20 hover:border-terra/50 transition-colors flex items-center justify-center gap-1.5"
      >
        <span>📍</span> 在高德地图中查看 ↗
      </button>

      <!-- Bottom row -->
      <div class="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-white/[0.04] flex-wrap">
        <select
          @change="onNearbyChange($event, index)"
          @click.stop
          class="text-xs bg-white/[0.06] text-stone-400 border border-white/[0.08] rounded px-2 py-1 cursor-pointer outline-none hover:border-terra/40 transition-colors"
        >
          <option value="">周边配套 ↗</option>
          <option v-for="n in nearbyItems" :key="n.query" :value="n.query">{{ n.icon }} {{ n.label }}</option>
        </select>
        <a
          v-for="s in property.sources"
          :key="s.url"
          :href="s.url"
          target="_blank"
          rel="noopener"
          @click.stop
          class="text-xs text-sky-600/70 hover:text-terra transition-colors underline underline-offset-2 decoration-white/10 hover:decoration-terra/30"
        >🔗 {{ s.label }}</a>
      </div>
    </div>
  </div>
</template>
