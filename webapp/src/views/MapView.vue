<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { fetchConfig, fetchProperties, type Property } from '../api'
import PropertyCard from '../components/PropertyCard.vue'

const PALETTE = ['#d4845a', '#5b8fd4', '#d45b8f', '#8f5bd4', '#5bd4a8', '#d4c45b', '#d45b5b', '#5bd4d4']
const NEARBY_ITEMS = [
  { icon: '🏫', label: '学校', query: '学校' },
  { icon: '🚇', label: '地铁', query: '地铁站' },
  { icon: '🛒', label: '商超', query: '商场超市' },
  { icon: '🏥', label: '医院', query: '医院' },
  { icon: '🌳', label: '公园', query: '公园' },
]

// 常用城市中心坐标（高德 GCJ-02），用于地图初始化定位
const CITY_CENTERS: Record<string, [number, number]> = {
  '上海': [121.473, 31.230],
  '北京': [116.405, 39.915],
  '深圳': [114.058, 22.543],
  '广州': [113.264, 23.129],
  '杭州': [120.153, 30.287],
  '成都': [104.066, 30.657],
  '武汉': [114.305, 30.593],
  '南京': [118.797, 32.071],
  '苏州': [120.620, 31.299],
  '西安': [108.940, 34.341],
}

const city = ref('上海')

interface MapProperty extends Property {
  _i: number
  color: string
  highlights: string[]
  concerns: string[]
  sources: { label: string; url: string }[]
  position?: [number, number]
  _marker?: any
}

const properties = ref<MapProperty[]>([])
const activeIndex = ref<number>(-1)
const status = ref('正在加载…')
const mapLayer = ref<'normal' | 'satellite'>('normal')
const hasAMap = ref(true)

let map: any = null
let markers: any[] = []
let infoWindow: any = null
let satLayer: any = null

function loadAMapScript(key: string, securityCode: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.AMap) { resolve(); return }
    window._AMapSecurityConfig = { securityJsCode: securityCode }
    const s = document.createElement('script')
    s.src = `https://webapi.amap.com/maps?v=2.0&key=${key}&plugin=AMap.PlaceSearch,AMap.Scale,AMap.ToolBar`
    s.onload = () => resolve()
    s.onerror = reject
    document.head.appendChild(s)
  })
}

function openAmapPage(idx: number) {
  const p = properties.value[idx]
  if (!p) return
  const q = encodeURIComponent(p.searchName || p.name)
  window.open(`https://www.amap.com/search?query=${q}&city=${encodeURIComponent(city.value)}`, '_blank')
}

function openNearby(idx: number, query: string) {
  const p = properties.value[idx]
  if (!p) return
  window.open(`https://www.amap.com/search?query=${encodeURIComponent(p.name + ' ' + query)}&city=${encodeURIComponent(city.value)}`, '_blank')
}

function placeMarker(p: MapProperty) {
  const AMap = window.AMap
  const label = p.isReference ? '参' : String(p._i + 1)
  const el = document.createElement('div')
  el.innerHTML = `<div style="width:36px;height:36px;border-radius:50%;background:${p.color};border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;cursor:pointer;transition:transform .15s" onmouseover="this.style.transform='scale(1.18)'" onmouseout="this.style.transform='scale(1)'">${label}</div>`

  const mk = new AMap.Marker({
    position: p.position,
    content: el,
    offset: new AMap.Pixel(-18, -18),
    zIndex: p.isReference ? 100 : 110,
  })
  mk.on('click', () => { openInfoWindow(p); highlight(p._i) })
  mk.setMap(map)
  markers.push(mk)
  p._marker = mk
}

function openInfoWindow(p: MapProperty) {
  const AMap = window.AMap
  const label = p.isReference ? '参' : String(p._i + 1)
  const stars = p.matchScore ? '⭐'.repeat(p.matchScore) : ''
  const ht = p.highlights.map(h =>
    `<span style="display:inline-block;font-size:12px;padding:3px 8px;border-radius:4px;background:#e8f0ea;color:#4a7856;margin:0 4px 4px 0">${h}</span>`
  ).join('')
  const ct = p.concerns.map(c =>
    `<span style="display:inline-block;font-size:12px;padding:3px 8px;border-radius:4px;background:#f5ecd0;color:#8a6d2b;margin:0 4px 4px 0">${c}</span>`
  ).join('')

  const nearbyOpts = NEARBY_ITEMS.map(n =>
    `<option value="${n.query}">${n.icon} ${n.label}</option>`
  ).join('')

  infoWindow.setContent(
    `<div style="padding:18px 20px;min-width:300px;max-width:360px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.5">` +
      `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">` +
        `<span style="width:26px;height:26px;border-radius:50%;background:${p.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">${label}</span>` +
        `<span style="font-size:17px;font-weight:600;color:#1a1a1a">${p.name}</span>` +
        `<span style="font-size:13px;color:#aaa;margin-left:auto">${p.area || ''}</span>` +
      `</div>` +
      `<div style="font-size:16px;color:#d4845a;font-weight:600;margin-bottom:3px">${p.price || ''} · ${p.layout || ''}</div>` +
      `<div style="font-size:14px;color:#888;margin-bottom:8px">${p.priceDetail || ''}</div>` +
      `<div style="margin:8px 0">${ht}${ct}</div>` +
      (stars ? `<div style="font-size:13px;color:#aaa;margin-bottom:6px">匹配度 ${stars}</div>` : '') +
      (p.comment ? `<div style="padding-top:10px;border-top:1px solid #eee;font-size:14px;color:#555;line-height:1.6">${p.comment}</div>` : '') +
      `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;margin-top:10px;border-top:1px solid #eee">` +
        `<select onchange="if(this.value){window.__openNearby(${p._i},this.value);this.value=''}" style="font-size:13px;color:#888;padding:4px 8px;border-radius:5px;border:1px solid #e0e0e0;background:#fff;cursor:pointer;outline:none">` +
          `<option value="">周边配套 ↗</option>${nearbyOpts}</select>` +
        p.sources.map(s =>
          `<a href="${s.url}" target="_blank" rel="noopener" style="font-size:12px;color:#5b8fd4;text-decoration:none">🔗 ${s.label}</a>`
        ).join('') +
      `</div>` +
    `</div>`
  )
  infoWindow.open(map, p.position)
  map.setZoomAndCenter(14, p.position)
}

function highlight(i: number) {
  activeIndex.value = i
  nextTick(() => {
    const el = document.getElementById('card-' + i)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function flyTo(i: number) {
  const p = properties.value[i]
  if (p?.position) openInfoWindow(p)
  highlight(i)
}

function fitAll() {
  if (infoWindow) infoWindow.close()
  if (markers.length) map.setFitView(markers, false, [50, 50, 50, 400])
  activeIndex.value = -1
}

function switchLayer(type: 'normal' | 'satellite') {
  mapLayer.value = type
  if (type === 'satellite') {
    if (!satLayer) satLayer = new window.AMap.TileLayer.Satellite()
    satLayer.setMap(map)
  } else {
    if (satLayer) satLayer.setMap(null)
  }
}

function initProperties(rawProps: Property[]) {
  properties.value = rawProps.map((p, i) => ({
    ...p,
    _i: i,
    color: p.color || PALETTE[i % PALETTE.length],
    highlights: p.highlights || [],
    concerns: p.concerns || [],
    sources: p.sources || [],
    comment: p.comment || '',
    isReference: !!p.isReference,
    matchScore: p.matchScore || 0,
  }))
}

async function initWithAMap(config: { amapKey: string; amapSecurityCode: string; amapCity: string }) {
  await loadAMapScript(config.amapKey, config.amapSecurityCode)

  const AMap = window.AMap
  const center = CITY_CENTERS[config.amapCity] ?? [116.405, 39.915]
  map = new AMap.Map('map-el', {
    zoom: 11,
    center,
    mapStyle: 'amap://styles/whitesmoke',
  })
  map.addControl(new AMap.Scale())
  map.addControl(new AMap.ToolBar({ position: { bottom: '20px', right: '20px' } }))
  infoWindow = new AMap.InfoWindow({ offset: new AMap.Pixel(0, -42), autoMove: true })

  const ps = new AMap.PlaceSearch({ city: config.amapCity, citylimit: true, pageSize: 1 })
  const total = properties.value.length

  if (total === 0) {
    status.value = '暂无房源数据'
    return
  }

  function buildQueries(p: MapProperty): string[] {
    const queries: string[] = []
    if (p.searchName && p.searchName !== p.name) queries.push(p.searchName)
    queries.push(p.name)
    const base = p.name.replace(/[一二三四五六七八九十]+期$/, '')
    if (base !== p.name) queries.push(base)
    return queries
  }

  function searchWithRetry(p: MapProperty, queries: string[], idx: number, onDone: () => void) {
    if (idx >= queries.length) {
      console.warn(`[Map] 无法定位: ${p.name}，尝试过: ${queries.join(' / ')}`)
      onDone()
      return
    }
    ps.search(queries[idx], (s: string, result: any) => {
      if (s === 'complete' && result.poiList?.pois?.length > 0) {
        const loc = result.poiList.pois[0].location
        p.position = [loc.lng, loc.lat]
        placeMarker(p)
        onDone()
      } else {
        searchWithRetry(p, queries, idx + 1, onDone)
      }
    })
  }

  let done = 0
  properties.value.forEach(p => {
    searchWithRetry(p, buildQueries(p), 0, () => {
      done++
      status.value = `定位中 ${done}/${total}`
      if (done === total) {
        const failed = properties.value.filter(x => !x.position)
        const hint = failed.length ? ` · ${failed.map(x => x.name).join('、')}未定位` : ''
        status.value = `✓ 已标注 ${markers.length}/${total} 个房源${hint}`
        if (markers.length) map.setFitView(markers, false, [50, 50, 50, 400])
      }
    })
  })
}

onMounted(async () => {
  ;(window as any).__openNearby = openNearby

  try {
    const [config, rawProps] = await Promise.all([fetchConfig(), fetchProperties()])
    city.value = config.amapCity || '上海'
    initProperties(rawProps)

    if (!config.amapKey || !config.amapSecurityCode) {
      hasAMap.value = false
      status.value = properties.value.length
        ? `共 ${properties.value.length} 个房源 · 点击卡片在高德地图中查看`
        : '暂无房源数据'
      return
    }

    await initWithAMap(config)
  } catch (e: any) {
    hasAMap.value = false
    status.value = properties.value.length
      ? `地图加载失败，可点击卡片在高德地图中查看`
      : `加载失败：${e.message}`
  }
})
</script>

<template>
  <div class="flex h-full">
    <!-- ═══ With AMap: sidebar + map layout ═══ -->
    <template v-if="hasAMap">
      <div class="w-[380px] flex flex-col shrink-0 bg-panel border-r border-white/[0.06] max-md:w-full max-md:h-[45vh] max-md:border-r-0 max-md:border-b max-md:border-white/[0.06]">
        <div class="px-4 py-2.5 border-b border-white/[0.06] flex gap-1.5">
          <button
            @click="switchLayer('normal')"
            class="flex-1 py-1.5 rounded-md border text-[13px] transition-all"
            :class="mapLayer === 'normal'
              ? 'bg-white/[0.06] text-stone-200 border-white/[0.12]'
              : 'border-white/[0.06] text-stone-500 hover:text-stone-300'"
          >标准</button>
          <button
            @click="switchLayer('satellite')"
            class="flex-1 py-1.5 rounded-md border text-[13px] transition-all"
            :class="mapLayer === 'satellite'
              ? 'bg-white/[0.06] text-stone-200 border-white/[0.12]'
              : 'border-white/[0.06] text-stone-500 hover:text-stone-300'"
          >卫星</button>
          <button
            @click="fitAll()"
            class="flex-1 py-1.5 rounded-md border border-white/[0.06] text-[13px] text-stone-500 hover:text-stone-300 hover:border-white/[0.12] transition-all"
          >⊕ 全览</button>
        </div>
        <div class="flex-1 overflow-y-auto scroll-thin p-3">
          <PropertyCard
            v-for="p in properties" :key="p._i"
            :property="p" :index="p._i" :active="activeIndex === p._i"
            :nearby-items="NEARBY_ITEMS"
            @click="flyTo(p._i)"
            @open-nearby="openNearby"
          />
          <div v-if="!properties.length" class="text-center text-stone-500 py-8 text-sm">暂无房源数据</div>
        </div>
        <div class="px-5 py-2 border-t border-white/[0.06] text-xs text-stone-500 text-center tracking-wide">{{ status }}</div>
      </div>
      <div id="map-el" class="flex-1 h-full max-md:h-[55vh]"></div>
    </template>

    <!-- ═══ Without AMap: full-width card list ═══ -->
    <template v-else>
      <div class="flex flex-col w-full h-full">
        <div class="px-6 py-3 border-b border-white/[0.06] flex items-center gap-3">
          <span class="text-sm text-stone-400">如果配置了高德地图 API Key，可以在本页面直接查看所有房源的地图信息。如需配置，请直接问 AI中介哥 配置方法</span>
        </div>
        <div class="flex-1 overflow-y-auto scroll-thin p-4">
          <div class="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3">
            <PropertyCard
              v-for="p in properties" :key="p._i"
              :property="p" :index="p._i" :active="activeIndex === p._i"
              :nearby-items="NEARBY_ITEMS" :show-map-link="true"
              @click="openAmapPage(p._i)"
              @open-nearby="openNearby"
              @open-map="openAmapPage"
            />
          </div>
          <div v-if="!properties.length" class="text-center text-stone-500 py-16 text-sm">暂无房源数据</div>
        </div>
        <div class="px-5 py-2 border-t border-white/[0.06] text-xs text-stone-500 text-center tracking-wide">{{ status }}</div>
      </div>
    </template>
  </div>
</template>
