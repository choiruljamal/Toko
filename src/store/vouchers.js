import { reactive } from 'vue'
import { loadLocal, saveLocal } from '../utils/format'

const saved = loadLocal('claimed_vouchers', [])

export const claimedVouchers = reactive({ codes: Array.isArray(saved) ? saved : [] })

function persist() {
  saveLocal('claimed_vouchers', claimedVouchers.codes)
}

export function claimVoucher(code) {
  const c = String(code || '').trim().toUpperCase()
  if (!c) return false
  if (!claimedVouchers.codes.includes(c)) {
    claimedVouchers.codes.push(c)
    persist()
  }
  return true
}

export function unclaimVoucher(code) {
  const i = claimedVouchers.codes.indexOf(String(code).toUpperCase())
  if (i >= 0) claimedVouchers.codes.splice(i, 1)
  persist()
}

export function isClaimed(code) {
  return claimedVouchers.codes.includes(String(code || '').toUpperCase())
}
