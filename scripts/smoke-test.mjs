// Firestore 규칙 스모크 테스트: node scripts/smoke-test.mjs <관리자 비밀번호 파일>
// 테스트 예약을 만들고/취소하고/관리자 권한으로 모두 삭제합니다.
import fs from 'node:fs'
import { initializeApp } from 'firebase/app'
import {
  getFirestore, collection, collectionGroup, doc, getDoc, getDocs, query, where, runTransaction,
  writeBatch, serverTimestamp, setDoc, updateDoc
} from 'firebase/firestore'
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { firebaseConfig } from '../src/firebase/config.js'

const pwFile = process.argv[2]
const password = fs.readFileSync(pwFile, 'utf8').match(/^password: (.*)$/m)[1]
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)
const auth = getAuth(app)

const DATE = '2027-01-15', TIME = '19:00', PHONE = '01099990000'
let fail = 0
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' - ' + extra : '')); if (!cond) fail++ }
const denied = async (name, fn) => {
  try { await fn(); ok(name, false, 'unexpectedly allowed') } catch (e) { ok(name, /permission/i.test(e.code + e.message), e.code) }
}

async function book(n, extra = {}) {
  const lockRef = doc(db, 'slots', `${DATE}_${TIME}_${n}`)
  const resRef = doc(collection(db, 'phones', PHONE, 'reservations'))
  await runTransaction(db, async (tx) => {
    const l = await tx.get(lockRef)
    if (l.exists()) throw Object.assign(new Error('taken'), { taken: true })
    tx.set(lockRef, { date: DATE, time: TIME, n })
    tx.set(resRef, {
      date: DATE, time: TIME, people: 2, name: '스모크테스트', phone: '010-9999-0000', phoneKey: PHONE,
      request: '', status: 'confirmed', lockId: lockRef.id, createdAt: serverTimestamp(), ...extra
    })
  })
  return { id: resRef.id, lockId: lockRef.id }
}

const slotCount = async () => (await getDocs(query(collection(db, 'slots'), where('date', '==', DATE)))).size
const created = []

async function adminCleanup() {
  const cb = writeBatch(db)
  const rs = await getDocs(collection(db, 'phones', PHONE, 'reservations'))
  rs.forEach((s) => cb.delete(s.ref))
  const slots = await getDocs(query(collection(db, 'slots'), where('date', '==', DATE)))
  slots.forEach((s) => cb.delete(s.ref))
  await cb.commit()
}

try {
  // 이전 실행의 잔여 데이터 정리 (관리자 권한)
  await signInWithEmailAndPassword(auth, 'dori0919@gmail.com', password)
  await adminCleanup()
  await signOut(auth)

  ok('public: availability starts at 0 taken', (await slotCount()) === 0)

  for (let n = 0; n < 5; n++) created.push(await book(n))
  ok('public: created 5 reservations in one slot', created.length === 5)
  ok('public: availability shows 5 taken', (await slotCount()) === 5)

  await denied('public: 6th booking (table 5) denied by rules', () => book(5))
  await denied('public: overwriting an existing lock doc denied', () => setDoc(doc(db, 'slots', `${DATE}_${TIME}_0`), { date: DATE, time: TIME, n: 0 }))
  await denied('public: invalid people=99 denied', async () => {
    const lockRef = doc(db, 'slots', `${DATE}_12:00_0`)
    const resRef = doc(collection(db, 'phones', PHONE, 'reservations'))
    const b = writeBatch(db)
    b.set(lockRef, { date: DATE, time: '12:00', n: 0 })
    b.set(resRef, { date: DATE, time: '12:00', people: 99, name: 'x', phone: '010', phoneKey: PHONE, request: '', status: 'confirmed', lockId: lockRef.id, createdAt: serverTimestamp() })
    await b.commit()
  })
  await denied('public: reservation without lock doc denied', () =>
    setDoc(doc(collection(db, 'phones', PHONE, 'reservations')), {
      date: DATE, time: '12:30', people: 2, name: 'x', phone: '010', phoneKey: PHONE, request: '', status: 'confirmed', lockId: `${DATE}_12:30_0`, createdAt: serverTimestamp()
    }))

  const mine = await getDocs(collection(db, 'phones', PHONE, 'reservations'))
  ok('public: lookup by phone returns 5', mine.size === 5, String(mine.size))

  await denied('public: collectionGroup(reservations) list denied', () => getDocs(collectionGroup(db, 'reservations')))
  await denied('public: collectionGroup(reservations) filtered by date denied', () =>
    getDocs(query(collectionGroup(db, 'reservations'), where('date', '==', DATE))))
  await denied('public: list top-level phones denied', () => getDocs(collection(db, 'phones')))
  await denied('public: edit someone\'s name denied', () => updateDoc(doc(db, 'phones', PHONE, 'reservations', created[0].id), { name: 'hacked' }))
  await denied('public: set status=done denied', () => updateDoc(doc(db, 'phones', PHONE, 'reservations', created[0].id), { status: 'done' }))

  // public cancel (same as app)
  const c = created[4]
  const b = writeBatch(db)
  b.update(doc(db, 'phones', PHONE, 'reservations', c.id), { status: 'cancelled' })
  b.delete(doc(db, 'slots', c.lockId))
  await b.commit()
  ok('public: cancel works and frees the slot', (await slotCount()) === 4)
  const again = await book(4)
  created.push(again)
  ok('public: freed table can be booked again', (await slotCount()) === 5)

  // admin
  await signInWithEmailAndPassword(auth, 'dori0919@gmail.com', password)
  ok('admin: signed in', !!auth.currentUser)
  const all = await getDocs(query(collectionGroup(db, 'reservations'), where('date', '==', DATE)))
  ok('admin: collectionGroup query by date works', all.size === 6, String(all.size))
  const d0 = created[0]
  await updateDoc(doc(db, 'phones', PHONE, 'reservations', d0.id), { status: 'done' })
  ok('admin: mark done works', (await getDoc(doc(db, 'phones', PHONE, 'reservations', d0.id))).data().status === 'done')

  // cleanup
  await adminCleanup()
  ok('admin: cleanup deleted test data', (await slotCount()) === 0 && (await getDocs(collection(db, 'phones', PHONE, 'reservations'))).size === 0)
} catch (e) {
  console.log('ERROR', e.code || '', e.message)
  fail++
}
console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED')
process.exit(fail ? 1 : 0)
