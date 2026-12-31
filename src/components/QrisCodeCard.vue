<script setup>
import { computed } from 'vue'
import { STORE_NAME, formatRupiah } from '../utils/format'
import { toast } from '../store/toasts'

const props = defineProps({
  amount: { type: Number, default: 0 },
  reference: { type: String, default: '' },
  compact: { type: Boolean, default: false },
})

const refCode = computed(() => props.reference || 'JES-QRIS-' + Math.max(1000, Math.round(props.amount || 0)))
const nmid = 'ID1026045678901'

const qrisPayload = computed(() => {
  const amt = Math.max(0, Math.round(Number(props.amount) || 0))
  return `00020101021226610014COM.NOBUBANK.WWW01189360050300000898240214${nmid}0303UME51440014ID.CO.QRIS.WWW0215${nmid}0303UME52045732530336054${String(amt).length.toString().padStart(2, '0')}${amt}5802ID5921${STORE_NAME.toUpperCase().slice(0, 21)}6007BANDUNG61054011162160512${refCode.value.slice(0, 12)}6304`
})

const SIZE = 25

function isFinder(r, c, top, left) {
  const dr = r - top
  const dc = c - left
  if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null
  if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true
  if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true
  return false
}

function isSeparator(r, c) {
  if (r <= 7 && c === 7) return true
  if (r === 7 && c <= 7) return true
  if (r <= 7 && c === SIZE - 8) return true
  if (r === 7 && c >= SIZE - 8) return true
  if (r >= SIZE - 8 && c === 7) return true
  if (r === SIZE - 8 && c <= 7) return true
  return false
}

function isAlignment(r, c) {
  const dr = r - 18
  const dc = c - 18
  if (dr < -2 || dr > 2 || dc < -2 || dc > 2) return null
  if (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) return true
  return false
}

const qrModules = computed(() => {
  const seedStr = qrisPayload.value
  let hash = 2166136261
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  const cells = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      let dark = null
      const f1 = isFinder(r, c, 0, 0)
      const f2 = isFinder(r, c, 0, SIZE - 7)
      const f3 = isFinder(r, c, SIZE - 7, 0)
      if (f1 !== null) dark = f1
      else if (f2 !== null) dark = f2
      else if (f3 !== null) dark = f3
      else if (isSeparator(r, c)) dark = false
      else {
        const align = isAlignment(r, c)
        if (align !== null) dark = align
        else if (r === 6 || c === 6) dark = (r + c) % 2 === 0
        else {
          let x = hash ^ (r * 73856093) ^ (c * 19349663)
          x = Math.imul(x ^ (x >>> 15), 2246822519)
          x = Math.imul(x ^ (x >>> 13), 3266489917)
          dark = ((x ^ (x >>> 16)) >>> 0) % 2 === 0
        }
      }
      if (dark) cells.push({ r, c })
    }
  }
  return cells
})

async function copyCode() {
  try {
    await navigator.clipboard.writeText(qrisPayload.value)
    toast.success('Kode QRIS disalin ke clipboard.')
  } catch {
    toast.info('Kode QRIS: ' + refCode.value)
  }
}
</script>

<template>
  <div class="qris-card" :class="{ compact }">
    <div class="qris-head">
      <div>
        <span class="qris-badge">QRIS</span>
        <strong class="qris-merchant">{{ STORE_NAME }}</strong>
        <div class="qris-nmid">NMID: {{ nmid }}</div>
      </div>
      <div class="qris-amount">
        <span>Total Bayar</span>
        <strong>{{ formatRupiah(amount) }}</strong>
      </div>
    </div>

    <div class="qris-body">
      <div class="qris-frame" aria-label="Kode QRIS Pembayaran">
        <svg :viewBox="`0 0 ${SIZE + 2} ${SIZE + 2}`" role="img" aria-label="QR Code QRIS Jamal Elektronik Store">
          <rect x="0" y="0" :width="SIZE + 2" :height="SIZE + 2" fill="#ffffff" />
          <rect
            v-for="cell in qrModules"
            :key="cell.r + '-' + cell.c"
            :x="cell.c + 1"
            :y="cell.r + 1"
            width="1"
            height="1"
            fill="#1e293b"
          />
        </svg>
      </div>

      <div class="qris-info">
        <p class="qris-hint">
          Scan kode QRIS di atas menggunakan <b>GoPay, OVO, DANA, ShopeePay, BCA, Mandiri, BRI, BNI</b>, atau aplikasi mobile banking lainnya.
        </p>
        <div class="qris-ref">
          <span>Ref: <b>{{ refCode }}</b></span>
          <button type="button" class="btn btn-sm" @click="copyCode">Salin Kode QRIS</button>
        </div>
        <div class="qris-code-box" title="Payload String QRIS">
          <code>{{ qrisPayload }}</code>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.qris-card {
  margin-top: 12px;
  padding: 16px;
  border: 1.5px solid var(--primary);
  border-radius: var(--radius);
  background: var(--primary-soft);
}

.qris-card.compact {
  padding: 12px;
}

.qris-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px dashed var(--border-strong);
  margin-bottom: 14px;
}

.qris-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--slate);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  margin-right: 8px;
}

.qris-merchant {
  color: var(--ink);
  font-size: 14px;
}

.qris-nmid {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 3px;
}

.qris-amount {
  text-align: right;
}

.qris-amount span {
  display: block;
  font-size: 11px;
  color: var(--muted);
}

.qris-amount strong {
  color: var(--primary-dark);
  font-size: 16px;
  font-weight: 800;
}

.qris-body {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.qris-frame {
  width: 156px;
  height: 156px;
  padding: 8px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  flex: none;
}

.qris-card.compact .qris-frame {
  width: 124px;
  height: 124px;
}

.qris-frame svg {
  width: 100%;
  height: 100%;
  display: block;
}

.qris-info {
  flex: 1;
  min-width: 200px;
}

.qris-hint {
  font-size: 12.5px;
  color: var(--ink-soft);
  margin: 0 0 10px;
  line-height: 1.5;
}

.qris-ref {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--ink);
  margin-bottom: 8px;
}

.qris-code-box {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 8px;
  max-height: 48px;
  overflow: hidden;
}

.qris-code-box code {
  font-size: 10.5px;
  color: var(--muted);
  word-break: break-all;
  line-height: 1.3;
  display: block;
}
</style>
