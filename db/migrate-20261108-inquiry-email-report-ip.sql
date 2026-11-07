-- 2026-11-08: 건의하기 이메일 칸 삭제 (더 이상 받지 않음, 기존 값 없음 확인 후)
ALTER TABLE inquiries DROP COLUMN IF EXISTS email;
-- 2026-11-08: 같은 IP가 동시 요청으로 같은 댓글을 여러 번 신고하지 못하게 (코드의 SELECT 확인만으론 경쟁 상태에 뚫림)
CREATE UNIQUE INDEX IF NOT EXISTS reports_comment_ip ON reports (comment_id, ip);
