-- 2026-11-08: VS의 주제(질문) 칸 추가
ALTER TABLE topics ADD COLUMN IF NOT EXISTS question text NOT NULL DEFAULT '';
