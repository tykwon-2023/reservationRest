import { defineStore } from 'pinia'
import { ref } from 'vue'
import { collectionGroup, doc, getDocs, query, where, writeBatch } from 'firebase/firestore'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, db } from '@/firebase'
import { createLatestOnly, withTimeout } from '@/utils/latestOnly'

const LOAD_TIMEOUT_MS = 15000

export const useAdminStore = defineStore('admin', () => {
  const user = ref(null)
  const ready = ref(false)
  const list = ref([])
  const loading = ref(false)

  onAuthStateChanged(auth, (u) => {
    user.value = u
    ready.value = true
    if (!u) list.value = []
  })

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password)
  const logout = () => signOut(auth)

  const latest = createLatestOnly()

  /**
   * 예약 목록 조회. date 가 '' 이면 전체 날짜.
   * - 시작할 때 목록을 즉시 비우고 loading 을 켠다.
   * - 조회 도중 새 조회가 시작되면(날짜를 빠르게 바꿈) 이전 조회의 결과는 버린다.
   * - 15초 안에 응답이 없으면 timeout 오류를 던진다 (Firestore getDocs 가 끝나지 않는 경우 대비).
   */
  async function load(date) {
    const ticket = latest.start()
    list.value = []
    loading.value = true
    try {
      const col = collectionGroup(db, 'reservations')
      const snap = await withTimeout(
        getDocs(date ? query(col, where('date', '==', date)) : col),
        LOAD_TIMEOUT_MS
      )
      if (!latest.isCurrent(ticket)) return
      list.value = snap.docs
        .map((s) => {
          const d = s.data()
          return {
            ...d,
            id: s.id,
            createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt
          }
        })
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    } catch (e) {
      if (!latest.isCurrent(ticket)) return
      list.value = []
      throw e
    } finally {
      if (latest.isCurrent(ticket)) loading.value = false
    }
  }

  // status: 'cancelled' | 'done' | 'confirmed'
  async function setStatus(r, status) {
    const batch = writeBatch(db)
    batch.update(doc(db, 'phones', r.phoneKey, 'reservations', r.id), { status })
    if (status === 'cancelled') batch.delete(doc(db, 'slots', r.lockId))
    await batch.commit()
    r.status = status
  }

  return { user, ready, list, loading, login, logout, load, setStatus }
})
