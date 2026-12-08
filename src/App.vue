<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header class="nav">
    <RouterLink to="/" class="brand">🍽️ 라 메종</RouterLink>
    <nav>
      <RouterLink to="/">소개</RouterLink>
      <RouterLink to="/reserve">예약하기</RouterLink>
      <RouterLink to="/my">예약 확인</RouterLink>
    </nav>
  </header>
  <main class="container">
    <RouterView />
  </main>
  <footer class="footer">서울시 강남구 테헤란로 123 · 02-123-4567 · 매일 11:00 ~ 22:00 · <RouterLink to="/admin" class="admin-link">관리자</RouterLink></footer>
</template>
