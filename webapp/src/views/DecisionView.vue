<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fetchDecision, saveDecision, type DecisionCandidate, type DecisionProfile } from '../api'

const blankCandidate = (): DecisionCandidate => ({
  name: '候选房源',
  type: '现房/二手房',
  price: 0,
  area: 0,
  parking: 0,
  closing: 0,
  renovation: 0,
  commuteMinutes: 0,
  trafficScore: 0,
  industryScore: 0,
  liquidityScore: 0,
  livingScore: 0,
  educationScore: 0,
  certaintyScore: 0,
  titleStatus: '待核验',
  notes: '',
})

const defaultProfile: DecisionProfile = {
  asOf: '2026-08-30',
  cash: 0,
  providentBalance: 0,
  cashReserve: 0,
  monthlyCap: 0,
  holdingYears: 10,
  commercialRate: 0.031,
  providentRate: 0.026,
  providentCap: 1200000,
  twoBorrowerProvidentCap: 2400000,
  loanTermYears: 25,
  candidates: [blankCandidate()],
}

const profile = ref<DecisionProfile>(structuredClone(defaultProfile))
const loading = ref(true)
const saving = ref(false)
const toast = ref('')

const availableFunds = computed(() => profile.value.cash + profile.value.providentBalance)
const usableForDown = computed(() => Math.max(0, availableFunds.value - profile.value.cashReserve))

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value))
}

function payment(principal: number, annualRate: number) {
  const months = Math.max(1, profile.value.loanTermYears * 12)
  const monthlyRate = annualRate / 12
  if (!principal) return 0
  if (!monthlyRate) return principal / months
  return principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months))
}

function metric(candidate: DecisionCandidate) {
  const extras = candidate.parking + candidate.closing + candidate.renovation
  const loan = Math.max(0, candidate.price - usableForDown.value)
  const cashNeed = candidate.price - loan + extras
  const cashAfter = availableFunds.value - cashNeed
  const provident120 = Math.min(loan, profile.value.providentCap)
  const commercial120 = Math.max(0, loan - provident120)
  const monthly120 = payment(provident120, profile.value.providentRate) + payment(commercial120, profile.value.commercialRate)
  const provident240 = Math.min(loan, profile.value.twoBorrowerProvidentCap)
  const commercial240 = Math.max(0, loan - provident240)
  const monthly240 = payment(provident240, profile.value.providentRate) + payment(commercial240, profile.value.commercialRate)
  const commuteScore = candidate.commuteMinutes <= 35
    ? 100
    : clamp(100 - (candidate.commuteMinutes - 35) * 2)
  const financeScore = availableFunds.value === 0
    ? 0
    : clamp(100 - Math.max(0, profile.value.cashReserve - cashAfter) / 100000 * 25)
  const trafficScore = (commuteScore + candidate.trafficScore * 10) / 2
  const totalScore = financeScore * 0.30
    + trafficScore * 0.20
    + candidate.liquidityScore * 10 * 0.15
    + candidate.industryScore * 10 * 0.10
    + candidate.livingScore * 10 * 0.10
    + candidate.educationScore * 10 * 0.05
    + candidate.certaintyScore * 10 * 0.10
  const moneyReady = cashAfter >= profile.value.cashReserve
  const monthlyReady = !profile.value.monthlyCap || monthly120 <= profile.value.monthlyCap
  const titleReady = candidate.titleStatus === '已核验'
  let conclusion = '可进入实地复核'
  if (!moneyReady) conclusion = '暂缓：现金安全垫不足'
  else if (!monthlyReady) conclusion = '偏紧：月供超过安全线'
  else if (!titleReady) conclusion = '待核验：产权/房龄未确认'
  else if (totalScore < 60) conclusion = '不建议'
  return { extras, loan, cashNeed, cashAfter, monthly120, monthly240, financeScore, trafficScore, totalScore, moneyReady, monthlyReady, titleReady, conclusion }
}

function money(value: number) {
  if (!Number.isFinite(value)) return '—'
  return `${(value / 10000).toFixed(1)}万`
}

function wan(value: number) {
  return Number.isFinite(value) ? (value / 10000).toFixed(1) : '0'
}

function setWan(target: any, key: string, event: Event) {
  const value = Number((event.target as HTMLInputElement).value || 0)
  target[key] = value * 10000
}

function setRate(target: any, key: string, event: Event) {
  const value = Number((event.target as HTMLInputElement).value || 0)
  target[key] = value / 100
}

function setNumber(target: any, key: string, event: Event) {
  target[key] = Number((event.target as HTMLInputElement).value || 0)
}

function addCandidate() {
  profile.value.candidates.push(blankCandidate())
}

function removeCandidate(index: number) {
  if (profile.value.candidates.length > 1) profile.value.candidates.splice(index, 1)
}

async function load() {
  try {
    const loaded = await fetchDecision()
    profile.value = { ...structuredClone(defaultProfile), ...loaded, candidates: loaded.candidates?.length ? loaded.candidates : [blankCandidate()] }
  } catch {
    profile.value = structuredClone(defaultProfile)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await saveDecision(profile.value)
    toast.value = '已保存到本地购房档案'
    setTimeout(() => { toast.value = '' }, 2200)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="flex flex-col h-full overflow-hidden">
    <div class="px-8 pt-6 pb-4 border-b border-white/[0.06] shrink-0 flex items-start gap-4">
      <div>
        <h1 class="text-xl font-bold text-stone-200 tracking-tight">北京买房决策系统</h1>
        <p class="text-[13px] text-stone-500 mt-1">先过现金、月供和产权硬约束，再比较通勤、产业、流动性与居住体验</p>
      </div>
      <div class="ml-auto flex items-center gap-3">
        <span v-if="toast" class="text-sm text-sage">{{ toast }}</span>
        <button @click="save" :disabled="saving || loading" class="px-4 py-2 rounded-md bg-terra/20 text-terra text-sm font-medium hover:bg-terra/30 disabled:opacity-50">
          {{ saving ? '保存中…' : '保存决策档案' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex-1 flex items-center justify-center text-stone-500 text-sm">正在加载本地购房档案…</div>
    <div v-else class="flex-1 overflow-y-auto scroll-thin px-8 py-6">
      <div class="max-w-6xl space-y-5">
        <section class="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <div class="decision-kpi"><span>可用资金</span><strong>{{ money(availableFunds) }}</strong></div>
          <div class="decision-kpi"><span>购后安全垫</span><strong>{{ money(profile.cashReserve) }}</strong></div>
          <div class="decision-kpi"><span>可投入首付</span><strong>{{ money(usableForDown) }}</strong></div>
          <div class="decision-kpi"><span>月供安全线</span><strong>{{ money(profile.monthlyCap) }}</strong></div>
          <div class="decision-kpi"><span>持有年限</span><strong>{{ profile.holdingYears }}年</strong></div>
          <div class="decision-kpi"><span>组合贷期限</span><strong>{{ profile.loanTermYears }}年</strong></div>
        </section>

        <section class="decision-panel">
          <div class="decision-section-title">一、资金与贷款假设</div>
          <div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
            <label class="decision-field"><span>现金（万元）</span><input :value="wan(profile.cash)" type="number" step="0.1" @input="setWan(profile, 'cash', $event)"></label>
            <label class="decision-field"><span>公积金余额（万元）</span><input :value="wan(profile.providentBalance)" type="number" step="0.1" @input="setWan(profile, 'providentBalance', $event)"></label>
            <label class="decision-field"><span>购后安全垫（万元）</span><input :value="wan(profile.cashReserve)" type="number" step="0.1" @input="setWan(profile, 'cashReserve', $event)"></label>
            <label class="decision-field"><span>月供上限（元）</span><input :value="profile.monthlyCap" type="number" step="100" @input="setNumber(profile, 'monthlyCap', $event)"></label>
            <label class="decision-field"><span>商贷利率（%）</span><input :value="profile.commercialRate * 100" type="number" step="0.01" @input="setRate(profile, 'commercialRate', $event)"></label>
            <label class="decision-field"><span>公积金利率（%）</span><input :value="profile.providentRate * 100" type="number" step="0.01" @input="setRate(profile, 'providentRate', $event)"></label>
            <label class="decision-field"><span>公积金120万上限</span><input :value="wan(profile.providentCap)" type="number" step="1" @input="setWan(profile, 'providentCap', $event)"></label>
            <label class="decision-field"><span>公积金240万上限</span><input :value="wan(profile.twoBorrowerProvidentCap)" type="number" step="1" @input="setWan(profile, 'twoBorrowerProvidentCap', $event)"></label>
          </div>
          <p class="text-xs text-stone-600 mt-3">默认模型保留安全垫后估算贷款；把安全垫改为0，可查看“把钱全部投入首付”的极限月供。商贷利率只作示例，以银行批复为准。</p>
        </section>

        <section class="space-y-3">
          <div class="flex items-center justify-between">
            <div class="decision-section-title text-stone-300">二、候选房源与评分</div>
            <button @click="addCandidate" class="text-sm text-terra hover:text-terra-light">＋添加候选</button>
          </div>

          <article v-for="(candidate, index) in profile.candidates" :key="index" class="decision-panel">
            <div class="flex items-start gap-3 mb-4">
              <div class="w-8 h-8 rounded-full bg-terra/15 text-terra flex items-center justify-center text-sm font-bold">{{ index + 1 }}</div>
              <div class="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                <label class="decision-field md:col-span-2"><span>房源名称</span><input v-model="candidate.name" type="text"></label>
                <label class="decision-field"><span>类型</span><input v-model="candidate.type" type="text"></label>
                <label class="decision-field"><span>名义总价（万元）</span><input :value="wan(candidate.price)" type="number" step="1" @input="setWan(candidate, 'price', $event)"></label>
              </div>
              <button v-if="profile.candidates.length > 1" @click="removeCandidate(index)" class="text-stone-600 hover:text-red-300 text-xs">删除</button>
            </div>

            <div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
              <label class="decision-field"><span>面积（㎡）</span><input v-model.number="candidate.area" type="number"></label>
              <label class="decision-field"><span>车位（万元）</span><input :value="wan(candidate.parking)" type="number" step="0.1" @input="setWan(candidate, 'parking', $event)"></label>
              <label class="decision-field"><span>税费/中介（万元）</span><input :value="wan(candidate.closing)" type="number" step="0.1" @input="setWan(candidate, 'closing', $event)"></label>
              <label class="decision-field"><span>装修翻新（万元）</span><input :value="wan(candidate.renovation)" type="number" step="0.1" @input="setWan(candidate, 'renovation', $event)"></label>
              <label class="decision-field"><span>门到门通勤（分钟）</span><input v-model.number="candidate.commuteMinutes" type="number"></label>
              <label class="decision-field"><span>交通兑现（0-10）</span><input v-model.number="candidate.trafficScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>产业确定（0-10）</span><input v-model.number="candidate.industryScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>流动性（0-10）</span><input v-model.number="candidate.liquidityScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>居住品质（0-10）</span><input v-model.number="candidate.livingScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>教育公服（0-10）</span><input v-model.number="candidate.educationScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>兑现确定（0-10）</span><input v-model.number="candidate.certaintyScore" min="0" max="10" type="number"></label>
              <label class="decision-field"><span>产权/房龄</span><select v-model="candidate.titleStatus"><option>待核验</option><option>已核验</option><option>不通过</option></select></label>
            </div>
            <label class="decision-field mt-3"><span>关键备注</span><textarea v-model="candidate.notes" rows="2" placeholder="写入主干道噪音、楼栋遮挡、产业单位、站距、挂牌成交等核验结果"></textarea></label>

            <div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2 mt-4 pt-4 border-t border-white/[0.06]">
              <div class="decision-result"><span>全口径成本</span><strong>{{ money(candidate.price + candidate.parking + candidate.closing + candidate.renovation) }}</strong></div>
              <div class="decision-result"><span>默认贷款额</span><strong>{{ money(metric(candidate).loan) }}</strong></div>
              <div class="decision-result"><span>购房现金需求</span><strong>{{ money(metric(candidate).cashNeed) }}</strong></div>
              <div class="decision-result"><span>购后现金</span><strong :class="metric(candidate).cashAfter < profile.cashReserve ? 'text-red-300' : 'text-sage'">{{ money(metric(candidate).cashAfter) }}</strong></div>
              <div class="decision-result"><span>120万公积金月供</span><strong>{{ money(metric(candidate).monthly120) }}</strong></div>
              <div class="decision-result"><span>240万公积金月供</span><strong>{{ money(metric(candidate).monthly240) }}</strong></div>
              <div class="decision-result"><span>综合分</span><strong>{{ metric(candidate).totalScore.toFixed(1) }}</strong></div>
              <div class="decision-result"><span>结论</span><strong :class="metric(candidate).conclusion.startsWith('可') ? 'text-sage' : 'text-gold'">{{ metric(candidate).conclusion }}</strong></div>
            </div>
          </article>
        </section>

        <section class="decision-panel">
          <div class="decision-section-title">三、评分规则</div>
          <div class="grid md:grid-cols-2 gap-x-8 gap-y-2 text-sm text-stone-400">
            <p>资金安全 30%：现金需求、购后安全垫和月供压力。</p>
            <p>通勤/交通 20%：门到门时间 + 已运营交通兑现。</p>
            <p>资产流动性 15%：面积、户型、房龄、物业与真实成交。</p>
            <p>产业确定性 10%：已入驻单位和岗位，不把规划当现状。</p>
            <p>居住品质 10%：采光、噪音、楼层、户型与停车。</p>
            <p>教育公服 5%：以教育部门和实际服务范围核验为准。</p>
            <p>兑现确定性 10%：现房、权属、交付和配套落地程度。</p>
            <p class="text-stone-600">任一硬约束未通过，系统结论会优先显示“暂缓/待核验”，不因总分高而放行。</p>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "../style.css";

.decision-panel { @apply rounded-xl border border-white/[0.07] bg-white/[0.02] p-5; }
.decision-section-title { @apply text-sm font-semibold text-terra tracking-wide; }
.decision-kpi { @apply rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-3; }
.decision-kpi span, .decision-result span { @apply block text-[11px] text-stone-500 mb-1; }
.decision-kpi strong { @apply text-lg text-stone-200 font-semibold tabular-nums; }
.decision-field { @apply block; }
.decision-field span { @apply block text-[11px] text-stone-500 mb-1; }
.decision-field input, .decision-field select, .decision-field textarea { @apply w-full rounded-md border border-white/[0.08] bg-stone-950/60 px-2.5 py-2 text-sm text-stone-300 outline-none transition-colors focus:border-terra/60; }
.decision-field textarea { @apply resize-y leading-relaxed; }
.decision-result { @apply rounded-md bg-black/10 px-2.5 py-2; }
.decision-result strong { @apply block text-sm text-stone-200 font-semibold tabular-nums; }
</style>
