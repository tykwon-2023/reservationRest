import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  collection, doc, getDocs, query, where, runTransaction, writeBatch, serverTimestamp
} from 'firebase/firestore'
import { db } from '@/firebase'

export const TIME_SLOTS = ['11:30', '12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30']
export const TABLES_PER_SLOT = 5

export const phoneKeyOf = (phone) => phone.replace(/\D/g, '')
export const lockIdOf = (date, time, n) => `${date}_${time}_${n}`

function toReservation(snap) {
  const d = snap.data()
  return {
    ...d,
    id: snap.id,
    path: snap.ref.path,
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt
  }
}

/**
 * 예약 저장소 (Firebase Firestore)
 * - phones/{휴대폰숫자}/reservations/{id} : 예약 본문
 * - slots/{날짜_시간_테이블번호}           : 테이블 잠금 (번호는 0~4 → 시간당 5테이블)
 */
export const useReservationStore = defineStore('reservations', () => {
  // { '12:00': 3 } 형태로 선택한 날짜의 시간대별 예약된 테이블 수
  const taken = ref({})
  const loading = ref(false)

  async function loadAvailability(date) {
    loading.value = true
    try {
      const snap = await getDocs(query(collection(db, 'slots'), where('date', '==', date)))
      const map = {}
      snap.forEach((s) => {
        const t = s.data().time
        map[t] = (map[t] || 0) + 1
      })
      taken.value = map
    } finally {
      loading.value = false
    }
  }

  function remaining(time) {
    return TABLES_PER_SLOT - (taken.value[time] || 0)
  }

  async function add(data) {
    const phoneKey = phoneKeyOf(data.phone)
    const takenNs = new Set()
    // 비어있는 테이블 번호를 순서대로 시도 (동시에 같은 번호를 잡으면 한쪽은 실패 → 다음 번호)
    for (let n = 0; n < TABLES_PER_SLOT; n++) {
      const lockRef = doc(db, 'slots', lockIdOf(data.date, data.time, n))
      const resRef = doc(collection(db, 'phones', phoneKey, 'reservations'))
      try {
        await runTransaction(db, async (tx) => {
          const lock = await tx.get(lockRef)
          if (lock.exists()) throw Object.assign(new Error('taken'), { taken: true })
          tx.set(lockRef, { date: data.date, time: data.time, n })
          tx.set(resRef, {
            date: data.date,
            time: data.time,
            people: Number(data.people),
            name: data.name,
            phone: data.phone,
            phoneKey,
            request: data.request || '',
            status: 'confirmed',
            lockId: lockRef.id,
            createdAt: serverTimestamp()
          })
        })
        await loadAvailability(data.date).catch(() => {})
        return { ...data, id: resRef.id, status: 'confirmed' }
      } catch (e) {
        if (e.taken) { takenNs.add(n); continue }
        throw e
      }
    }
    await loadAvailability(data.date).catch(() => {})
    throw new Error('선택한 시간은 예약이 마감되었습니다.')
  }

  async function findByPhone(phone) {
    const phoneKey = phoneKeyOf(phone)
    if (!/^01\d{8,9}$/.test(phoneKey)) return []
    const snap = await getDocs(collection(db, 'phones', phoneKey, 'reservations'))
    return snap.docs
      .map(toReservation)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  }

  async function cancel(r) {
    const batch = writeBatch(db)
    batch.update(doc(db, 'phones', r.phoneKey, 'reservations', r.id), { status: 'cancelled' })
    batch.delete(doc(db, 'slots', r.lockId))
    await batch.commit()
  }

  return { taken, loading, loadAvailability, remaining, add, findByPhone, cancel }
})
