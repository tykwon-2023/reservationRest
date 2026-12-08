// 한국 시간(Asia/Seoul) 기준 날짜/시간 유틸.
// new Date().toISOString() 은 UTC 기준이라 한국 시간 00:00~09:00 사이에는 어제 날짜가 됩니다.
const TZ = 'Asia/Seoul'
const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** 한국 시간 기준 오늘 날짜 'YYYY-MM-DD' */
export function seoulToday(now = new Date()) {
  return dateFmt.format(now)
}

/** 한국 시간 기준 현재 시각 'HH:MM' */
export function seoulNowTime(now = new Date()) {
  return timeFmt.format(now)
}

/** 'YYYY-MM-DD' 에 일수를 더한 'YYYY-MM-DD' (달력 날짜 연산, 시간대 영향 없음) */
export function addDays(ymd, days) {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}
