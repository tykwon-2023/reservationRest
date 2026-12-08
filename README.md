# reservationRest

Vue 3 + Vite 로 만든 식당 예약 웹페이지입니다.

## 실행
```
npm install
npm run dev
```
브라우저에서 http://localhost:5173 이 열립니다.

## 기능
- 소개 페이지: 대표 메뉴와 영업 안내
- 예약하기: 날짜, 인원(1~8명), 시간대 선택(시간대별 5테이블, 잔여석 표시), 이름, 휴대폰, 요청사항
- 예약 확인: 휴대폰 번호로 예약 조회 및 취소

예약 데이터는 브라우저 localStorage 에 저장됩니다(Pinia 스토어 `src/stores/reservations.js`).

## 배포
`main` 브랜치에 push 하면 GitHub Actions 가 빌드해서 GitHub Pages 로 자동 배포합니다.
사이트: https://tykwon-2023.github.io/reservationRest/
