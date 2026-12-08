<script setup>
import { reactive, ref, computed } from 'vue'
import { useReservationStore, TIME_SLOTS } from '@/stores/reservations'

const store = useReservationStore()
const today = new Date().toISOString().slice(0, 10)
const maxDate = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10)

const form = reactive({ date: today, time: '', people: 2, name: '', phone: '', request: '' })
const error = ref('')
const done = ref(null)

const slots = computed(() =>
  TIME_SLOTS.map((t) => {
    const past = form.date === today && t <= new Date().toTimeString().slice(0, 5)
    return { time: t, left: store.remaining(form.date, t), past }
  })
)

function submit() {
  error.value = ''
  if (!form.time) return (error.value = '시간을 선택해 주세요.')
  if (!form.name.trim()) return (error.value = '예약자 이름을 입력해 주세요.')
  if (!/^01[0-9]-?\d{3,4}-?\d{4}$/.test(form.phone.trim())) return (error.value = '휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)')
  try {
    done.value = store.add({ ...form, name: form.name.trim(), phone: form.phone.trim() })
  } catch (e) {
    error.value = e.message
  }
}
function reset() {
  done.value = null
  Object.assign(form, { time: '', name: '', phone: '', request: '', people: 2 })
}
</script>

<template>
  <h1>예약하기</h1>

  <div v-if="done" class="card success">
    <h2>✅ 예약이 완료되었습니다</h2>
    <p>예약번호 <strong>{{ done.id }}</strong></p>
    <p>{{ done.date }} {{ done.time }} · {{ done.people }}명 · {{ done.name }}님</p>
    <div class="row">
      <RouterLink to="/my" class="btn">예약 확인하기</RouterLink>
      <button class="btn ghost" @click="reset">새 예약</button>
    </div>
  </div>

  <form v-else class="card form" @submit.prevent="submit">
    <div class="row">
      <label>날짜
        <input type="date" v-model="form.date" :min="today" :max="maxDate" @change="form.time = ''" required />
      </label>
      <label>인원
        <select v-model.number="form.people">
          <option v-for="n in 8" :key="n" :value="n">{{ n }}명</option>
        </select>
      </label>
    </div>

    <div>
      <span class="label">시간</span>
      <div class="slots">
        <button
          v-for="s in slots" :key="s.time" type="button"
          :class="['slot', { active: form.time === s.time }]"
          :disabled="s.left <= 0 || s.past"
          @click="form.time = s.time"
        >
          {{ s.time }}<small>{{ s.past ? '지남' : s.left > 0 ? `${s.left}석` : '마감' }}</small>
        </button>
      </div>
    </div>

    <div class="row">
      <label>예약자 이름<input v-model="form.name" placeholder="홍길동" /></label>
      <label>휴대폰 번호<input v-model="form.phone" placeholder="010-1234-5678" /></label>
    </div>
    <label>요청사항 (선택)<textarea v-model="form.request" rows="3" placeholder="기념일, 알레르기, 유아 의자 등" /></label>

    <p v-if="error" class="error">{{ error }}</p>
    <button class="btn" type="submit">예약 확정</button>
  </form>
</template>
