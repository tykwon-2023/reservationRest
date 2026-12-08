<script setup>
import { ref } from 'vue'
import { useReservationStore } from '@/stores/reservations'

const store = useReservationStore()
const phone = ref('')
const results = ref(null)

function search() {
  results.value = store.findByPhone(phone.value)
}
function cancel(r) {
  if (confirm(`${r.date} ${r.time} 예약을 취소할까요?`)) {
    store.cancel(r.id)
    search()
  }
}
</script>

<template>
  <h1>예약 확인</h1>
  <form class="card row" @submit.prevent="search">
    <input v-model="phone" placeholder="예약 시 입력한 휴대폰 번호" />
    <button class="btn" type="submit">조회</button>
  </form>

  <p v-if="results && !results.length" class="muted">해당 번호로 된 예약이 없습니다.</p>

  <div v-for="r in results || []" :key="r.id" :class="['card', 'res', { cancelled: r.status === 'cancelled' }]">
    <div>
      <strong>{{ r.date }} {{ r.time }}</strong> · {{ r.people }}명 · {{ r.name }}님
      <div class="muted">예약번호 {{ r.id }}<span v-if="r.request"> · {{ r.request }}</span></div>
    </div>
    <span v-if="r.status === 'cancelled'" class="badge">취소됨</span>
    <button v-else class="btn ghost" @click="cancel(r)">예약 취소</button>
  </div>
</template>
