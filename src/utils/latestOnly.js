/**
 * 겹쳐 실행되는 비동기 요청 중 "가장 마지막에 시작한 요청" 의 결과만 반영하기 위한 순번 관리자.
 * const ticket = latest.start()  → 요청 시작
 * latest.isCurrent(ticket)      → 그 뒤에 새 요청이 시작되지 않았으면 true
 */
export function createLatestOnly() {
  let current = 0
  return {
    start: () => ++current,
    isCurrent: (ticket) => ticket === current
  }
}

/** promise 가 ms 안에 끝나지 않으면 code 'timeout' 오류로 거부 */
export function withTimeout(promise, ms, message = 'timeout') {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error(message), { code: 'timeout' })), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}
