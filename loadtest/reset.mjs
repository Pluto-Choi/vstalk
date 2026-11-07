// 부하테스트 전 오늘 데이터 초기화: node --env-file=.env.local loadtest/reset.mjs
import postgres from 'postgres'
const sql = postgres(process.env.DATABASE_URL)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
for (const t of ['comments', 'votes', 'topic_likes', 'nicknames', 'visits']) await sql`DELETE FROM ${sql(t)} WHERE topic_date = ${today}`
console.log('reset', today)
await sql.end()
