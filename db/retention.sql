-- 개인정보 보관기한 자동 파기 (매일 실행, 개인정보처리방침 4·5조와 맞출 것)
BEGIN;
-- IP 주소: 수집 후 3개월
UPDATE votes      SET ip = NULL WHERE ip IS NOT NULL AND created_at < now() - interval '3 months';
UPDATE comments   SET ip = NULL WHERE ip IS NOT NULL AND created_at < now() - interval '3 months';
UPDATE reports    SET ip = NULL WHERE ip IS NOT NULL AND created_at < now() - interval '3 months';
UPDATE inquiries  SET ip = NULL WHERE ip IS NOT NULL AND created_at < now() - interval '3 months';
UPDATE admin_logs SET ip = NULL WHERE ip IS NOT NULL AND created_at < now() - interval '3 months';
-- 문의: 답변 완료 후 30일, 답변하지 않았어도 접수 후 3개월
DELETE FROM inquiries WHERE answered_at < now() - interval '30 days' OR created_at < now() - interval '3 months';
-- 작성자가 삭제한 댓글 원문: 삭제 후 3개월
DELETE FROM comments WHERE status = 'deleted' AND deleted_at < now() - interval '3 months';
COMMIT;
