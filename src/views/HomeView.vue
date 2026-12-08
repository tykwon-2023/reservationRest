<script setup>
const menu = [
  { name: '트러플 크림 파스타', price: 24000, desc: '블랙 트러플과 파르미지아노 크림 소스' },
  { name: '한우 안심 스테이크', price: 58000, desc: '1++ 한우 안심 200g, 계절 채소' },
  { name: '부라타 샐러드', price: 19000, desc: '방울토마토, 바질 페스토, 부라타 치즈' },
  { name: '티라미수', price: 11000, desc: '마스카포네와 에스프레소의 클래식 디저트' }
]
const won = (n) => n.toLocaleString('ko-KR') + '원'
</script>

<template>
  <section class="hero">
    <h1>특별한 하루를 위한 한 끼</h1>
    <p>제철 재료로 만드는 모던 이탈리안 레스토랑, 라 메종입니다.</p>
    <RouterLink to="/reserve" class="btn">지금 예약하기</RouterLink>
  </section>

  <section>
    <h2>대표 메뉴</h2>
    <div class="grid">
      <div v-for="m in menu" :key="m.name" class="card">
        <h3>{{ m.name }}</h3>
        <p class="muted">{{ m.desc }}</p>
        <strong>{{ won(m.price) }}</strong>
      </div>
    </div>
  </section>

  <section class="card info">
    <h2>영업 안내</h2>
    <ul>
      <li>점심 11:30 ~ 14:30 (라스트오더 13:30)</li>
      <li>저녁 17:30 ~ 22:00 (라스트오더 20:30)</li>
      <li>예약은 최대 8명까지 온라인으로 가능하며, 그 이상은 전화로 문의해 주세요.</li>
    </ul>
  </section>
</template>
