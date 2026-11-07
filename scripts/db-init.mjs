// 사용: node --env-file=.env.local scripts/db-init.mjs [--seed]
import { readFileSync } from 'node:fs'
import postgres from 'postgres'

const sql = postgres(process.env.DATABASE_URL)
await sql.unsafe(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
console.log('schema ok')

if (process.argv.includes('--seed')) {
  const kst = (offset) => new Date(Date.now() + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10)
  const seed = [
    [-4, '짜장면', '짬뽕'],
    [-3, '여름', '겨울'],
    [-2, '부먹', '찍먹'],
    [-1, '아침형 인간', '저녁형 인간'],
    [0, '민트초코 찬성', '민트초코 반대'],
    [1, '고양이', '강아지'],
  ]
  for (const [off, a, b] of seed) {
    await sql`INSERT INTO topics (date, option_a, option_b) VALUES (${kst(off)}, ${a}, ${b}) ON CONFLICT DO NOTHING`
  }
  // 지난 VS에 가짜 투표·추천 (순위 페이지 확인용)
  for (const [off] of seed.filter(([o]) => o < 0)) {
    const date = kst(off)
    const n = 20 + Math.floor(Math.random() * 60)
    for (let i = 0; i < n; i++) {
      const id = crypto.randomUUID()
      await sql`INSERT INTO votes (topic_date, anon_id, choice) VALUES (${date}, ${id}, ${Math.random() < 0.55 ? 'A' : 'B'})`
      if (Math.random() < 0.4) await sql`INSERT INTO topic_likes (topic_date, anon_id) VALUES (${date}, ${id})`
    }
  }
  console.log('seed ok')
}
await sql.end()
