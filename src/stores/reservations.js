import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const KEY = 'reservationRest.reservations'
export const TIME_SLOTS = ['11:30', '12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30']
export const TABLES_PER_SLOT = 5

export const useReservationStore = defineStore('reservations', () => {
  const list = ref(JSON.parse(localStorage.getItem(KEY) || '[]'))
  watch(list, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })

  const active = (r) => r.status !== 'cancelled'

  function bookedCount(date, time) {
    return list.value.filter((r) => active(r) && r.date === date && r.time === time).length
  }
  function remaining(date, time) {
    return TABLES_PER_SLOT - bookedCount(date, time)
  }
  function add(data) {
    if (remaining(data.date, data.time) <= 0) throw new Error('선택한 시간은 예약이 마감되었습니다.')
    const r = {
      ...data,
      id: 'R' + Date.now().toString(36).toUpperCase(),
      status: 'confirmed',
      createdAt: new Date().toISOString()
    }
    list.value.push(r)
    return r
  }
  function findByPhone(phone) {
    const p = phone.replace(/\D/g, '')
    return list.value
      .filter((r) => r.phone.replace(/\D/g, '') === p)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  }
  function cancel(id) {
    const r = list.value.find((x) => x.id === id)
    if (r) r.status = 'cancelled'
  }
  return { list, bookedCount, remaining, add, findByPhone, cancel }
})
