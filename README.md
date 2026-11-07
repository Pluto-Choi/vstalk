# VS톡 (VS TALK)

매일 하나의 VS 투표 사이트. 설계는 [DESIGN.md](./DESIGN.md).

## 로컬 실행 (v1)
1. WSL Ubuntu에서 DB 켜기: `sudo service postgresql start` (WSL이 꺼지면 같이 꺼짐)
2. `.env.local`
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/vstoday
   ADMIN_LOCAL=1
   ```
3. `npm run db:init` (스키마) 또는 `npm run db:seed` (스키마 + 예시 주제/투표)
4. `npm run dev` → http://localhost:3000 · 관리자 http://localhost:3000/admin
