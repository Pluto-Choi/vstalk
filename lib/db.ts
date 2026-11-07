import postgres from 'postgres'

// dev HMR 때 커넥션이 계속 늘지 않도록 전역에 1개만 유지
const g = globalThis as unknown as { sql?: postgres.Sql }

export const sql =
  g.sql ??
  postgres(process.env.DATABASE_URL!, {
    // date 컬럼은 'YYYY-MM-DD' 문자열 그대로 (KST 날짜를 Date로 바꾸면 시차로 하루 밀림)
    types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  })

if (process.env.NODE_ENV !== 'production') g.sql = sql
