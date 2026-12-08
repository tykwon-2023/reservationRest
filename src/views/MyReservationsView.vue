<script setup>
import { ref } from 'vue'
import { useReservationStore } from '@/stores/reservations'

const store = useReservationStore()
const phone = ref('')
const results = ref(null)
const error = ref('')
const loading = ref(false)

async function search() {
  error.value = ''
  loading.value = true
  try {
    results.value = await store.findByPhone(phone.value)
  } catch {
    error.value = '예약을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
async function cancel(r) {
  if (!confirm(`${r.date} ${r.time} 예약을 취소할까요?`)) return
  try {
    await store.cancel(r)
    await search()
  } catch {
    error.value = '취소 처리 중 오류가 발생했습니다.'
  }
}
</script>

<template>
  <h1>예약 확인</h1>
  <form class="card row" @submit.prevent="search">
    <input v-model="phone" placeholder="예약 시 입력한 휴대폰 번호" />
    <button class="btn" type="submit" :disabled="loading">{{ loading ? '조회 중…' : '조회' }}</button>
  </form>

  <p v-if="error" class="error">{{ error }}</p>

  <p v-if="results && !results.length" class="muted">해당 번호로 된 예약이 없습니다.</p>

  <div v-for="r in results || []" :key="r.id" :class="['card', 'res', { cancelled: r.status === 'cancelled' }]">
    <div>
      <strong>{{ r.date }} {{ r.time }}</strong> · {{ r.people }}명 · {{ r.name }}님
      <div class="muted">예약번호 {{ r.id }}<span v-if="r.request"> · {{ r.request }}</span></div>
    </div>
    <span v-if="r.status === 'cancelled'" class="badge">취소됨</span>
    <span v-else-if="r.status === 'done'" class="badge">방문 완료</span>
    <button v-else class="btn ghost" @click="cancel(r)">예약 취소</button>
  </div>
</template>
