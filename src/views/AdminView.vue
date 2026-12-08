<script setup>
import { ref, computed, watch } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { seoulToday } from '@/utils/seoulDate'

const admin = useAdminStore()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const date = ref(seoulToday()) // 기본값: 한국 시간 오늘
const statusFilter = ref('all')

const STATUS = { confirmed: '예약됨', done: '방문 완료', cancelled: '취소됨' }

async function login() {
  error.value = ''
  busy.value = true
  try {
    await admin.login(email.value.trim(), password.value)
    password.value = ''
  } catch {
    error.value = '로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.'
  } finally {
    busy.value = false
  }
}

function errorMessage(e) {
  if (e?.code === 'timeout') return '서버 응답이 지연되고 있습니다. 잠시 후 "새로고침"을 눌러 주세요.'
  if (e?.code === 'permission-denied') return '예약 목록을 볼 권한이 없습니다. 관리자 계정으로 로그인했는지 확인해 주세요.'
  if (e?.code === 'unavailable') return '서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.'
  return '예약 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'
}

async function reload() {
  error.value = ''
  try {
    await admin.load(date.value)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
watch(() => admin.user, (u) => u && reload(), { immediate: true })
watch(date, () => admin.user && reload())
// 자정을 넘겨 페이지를 계속 열어둔 경우를 대비해 한국 시간 기준 오늘을 다시 계산할 수 있게 버튼 제공
function goToday() {
  const t = seoulToday()
  if (date.value === t) reload()
  else date.value = t
}

const rows = computed(() =>
  admin.list.filter((r) => statusFilter.value === 'all' || r.status === statusFilter.value)
)
const summary = computed(() => ({
  confirmed: admin.list.filter((r) => r.status === 'confirmed').length,
  done: admin.list.filter((r) => r.status === 'done').length,
  cancelled: admin.list.filter((r) => r.status === 'cancelled').length
}))

async function setStatus(r, status) {
  const label = status === 'cancelled' ? '취소' : '방문 완료로 변경'
  if (!confirm(`${r.date} ${r.time} ${r.name}님 예약을 ${label}할까요?`)) return
  try {
    await admin.setStatus(r, status)
  } catch {
    error.value = '변경에 실패했습니다.'
  }
}
</script>

<template>
  <h1>관리자</h1>

  <p v-if="!admin.ready" class="muted">확인 중…</p>

  <form v-else-if="!admin.user" class="card form" @submit.prevent="login">
    <label>이메일<input v-model="email" type="email" autocomplete="username" required /></label>
    <label>비밀번호<input v-model="password" type="password" autocomplete="current-password" required /></label>
    <p v-if="error" class="error">{{ error }}</p>
    <button class="btn" type="submit" :disabled="busy">{{ busy ? '로그인 중…' : '로그인' }}</button>
  </form>

  <template v-else>
    <div class="admin-bar">
      <span class="muted">{{ admin.user.email }} 로 로그인됨</span>
      <button class="btn ghost small" @click="admin.logout()">로그아웃</button>
    </div>

    <div class="card">
      <div class="admin-filter">
        <label>날짜 <input type="date" v-model="date" /></label>
        <button class="btn ghost small" @click="goToday">오늘</button>
        <button class="btn ghost small" v-if="date" @click="date = ''">전체 보기</button>
        <label>상태
          <select v-model="statusFilter">
            <option value="all">전체</option>
            <option value="confirmed">예약됨</option>
            <option value="done">방문 완료</option>
            <option value="cancelled">취소됨</option>
          </select>
        </label>
        <button class="btn small" @click="reload">새로고침</button>
      </div>
      <div class="muted">예약됨 {{ summary.confirmed }} · 방문 완료 {{ summary.done }} · 취소됨 {{ summary.cancelled }}</div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="admin.loading" class="muted">불러오는 중…</p>
    <p v-else-if="!rows.length" class="muted">{{ date ? `${date} 에 ` : '' }}{{ statusFilter !== 'all' ? '해당 상태의 ' : '' }}예약이 없습니다.</p>

    <div v-for="r in rows" :key="r.phoneKey + r.id" :class="['card', 'res', { cancelled: r.status === 'cancelled' }]">
      <div>
        <strong>{{ r.date }} {{ r.time }}</strong> · {{ r.people }}명 · {{ r.name }}님 · {{ r.phone }}
        <div class="muted">예약번호 {{ r.id }}<span v-if="r.request"> · {{ r.request }}</span></div>
      </div>
      <div class="res-actions">
        <span :class="['badge', r.status]">{{ STATUS[r.status] || r.status }}</span>
        <template v-if="r.status === 'confirmed'">
          <button class="btn small" @click="setStatus(r, 'done')">방문 완료</button>
          <button class="btn ghost small" @click="setStatus(r, 'cancelled')">취소</button>
        </template>
      </div>
    </div>
  </template>
</template>
