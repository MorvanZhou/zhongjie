export async function fetchConfig(): Promise<{ amapKey: string; amapSecurityCode: string }> {
  const res = await fetch('/api/config')
  return res.json()
}

export async function fetchPreferences(): Promise<string> {
  const res = await fetch('/api/preferences')
  const data = await res.json()
  return data.content ?? ''
}

export async function savePreferences(content: string): Promise<void> {
  await fetch('/api/preferences', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
}

export async function fetchResearch(): Promise<string> {
  const res = await fetch('/api/research')
  const data = await res.json()
  return data.content ?? ''
}

export async function saveResearch(content: string): Promise<void> {
  await fetch('/api/research', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
}

export async function fetchReport(): Promise<string> {
  const res = await fetch('/api/report')
  const data = await res.json()
  return data.content ?? ''
}

export async function saveReport(content: string): Promise<void> {
  await fetch('/api/report', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
}

export interface PropertySource {
  label: string
  url: string
}

export interface Property {
  name: string
  searchName?: string
  area?: string
  price?: string
  priceDetail?: string
  layout?: string
  highlights?: string[]
  concerns?: string[]
  comment?: string
  matchScore?: number
  isReference?: boolean
  color?: string
  sources?: PropertySource[]
}

export async function fetchProperties(): Promise<Property[]> {
  const res = await fetch('/api/properties')
  return res.json()
}

export interface DecisionCandidate {
  name: string
  type: string
  price: number
  area: number
  parking: number
  closing: number
  renovation: number
  commuteMinutes: number
  trafficScore: number
  industryScore: number
  liquidityScore: number
  livingScore: number
  educationScore: number
  certaintyScore: number
  titleStatus: string
  notes: string
}

export interface DecisionProfile {
  asOf: string
  cash: number
  providentBalance: number
  cashReserve: number
  monthlyCap: number
  holdingYears: number
  commercialRate: number
  providentRate: number
  providentCap: number
  twoBorrowerProvidentCap: number
  loanTermYears: number
  candidates: DecisionCandidate[]
}

export async function fetchDecision(): Promise<DecisionProfile> {
  const res = await fetch('/api/decision')
  return res.json()
}

export async function saveDecision(profile: DecisionProfile): Promise<void> {
  await fetch('/api/decision', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })
}
