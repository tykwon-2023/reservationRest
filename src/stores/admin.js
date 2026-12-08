import { defineStore } from 'pinia'
import { ref } from 'vue'
import { collectionGroup, doc, getDocs, query, where, writeBatch } from 'firebase/firestore'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, db } from '@/firebase'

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

  async function load(date) {
    loading.value = true
    try {
      const col = collectionGroup(db, 'reservations')
      const snap = await getDocs(date ? query(col, where('date', '==', date)) : col)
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
    } finally {
      loading.value = false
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
