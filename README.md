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

- 관리자(`/admin`): 이메일/비밀번호 로그인 후 전체 예약을 날짜·상태별로 보고 취소/방문 완료 처리

예약 데이터는 Firebase Firestore 에 저장됩니다(Pinia 스토어 `src/stores/reservations.js`, `src/stores/admin.js`).

## 배포
`main` 브랜치에 push 하면 GitHub Actions 가 빌드해서 GitHub Pages 로 자동 배포합니다.
사이트: https://tykwon-2023.github.io/reservationRest/

## Firebase
- 프로젝트: `reservationrest-55074` (Spark 무료 요금제) — https://console.firebase.google.com/project/reservationrest-55074/overview
- Firestore: `asia-northeast3` (서울), 네이티브 모드. Authentication: 이메일/비밀번호.
- 웹 SDK 설정은 `src/firebase/config.js` 에 있고, 공개되어도 안전한 값입니다. 실제 보안은 `firestore.rules` 가 담당합니다.
- 관리자 페이지: `/admin` (푸터의 "관리자" 링크). 관리자 계정은 Firebase Authentication 에 한 명 만들어 두었고, 비밀번호는 저장소에 넣지 않습니다.

### 데이터 구조와 보안 규칙 (`firestore.rules`)
- `phones/{휴대폰 숫자}/reservations/{id}`: 예약 본문. 손님은 입력한 번호 경로의 예약만 조회·생성·취소(상태를 `cancelled` 로만 변경)할 수 있고, 전체 목록(collection group)은 관리자만 읽습니다.
- `slots/{날짜_시간_테이블번호}`: 테이블 잠금 문서(개인정보 없음). 번호가 0~4 로 제한되고 이미 있으면 생성이 거부되어 시간당 5테이블을 넘길 수 없습니다. 예약 생성은 트랜잭션으로 잠금과 함께 처리합니다.
- 관리자는 uid 허용 목록 + 이메일 일치로 판별합니다.
- 한계: 휴대폰 번호를 알면 그 번호의 예약을 볼 수 있고, 악의적인 클라이언트가 잠금을 지우거나 가짜 예약을 만들 수 있습니다. 더 강하게 막으려면 App Check 또는 Cloud Functions(Blaze 요금제)가 필요합니다.

### 규칙/인덱스 배포
```
npm i -g firebase-tools && firebase login
firebase deploy --only firestore   # 규칙 + 인덱스
firebase deploy --only auth        # 이메일/비밀번호 로그인 활성화
```

### 스모크 테스트
```
node scripts/smoke-test.mjs <관리자 비밀번호가 든 파일>   # 파일에 `password: ...` 줄 필요
```
테스트 예약을 만들고 규칙(5개 제한, 공개 목록 차단 등)을 검증한 뒤 관리자 권한으로 모두 삭제합니다.
