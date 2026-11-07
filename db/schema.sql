-- VS톡 v1 스키마 (DESIGN.md 4장)

CREATE TABLE IF NOT EXISTS topics (
  date        date PRIMARY KEY,               -- KST 날짜
  question    text NOT NULL DEFAULT '',       -- VS의 주제 (예: 둘이 싸우면 누가 이길까?)
  option_a    text NOT NULL,
  option_b    text NOT NULL,
  hidden      boolean NOT NULL DEFAULT false, -- 긴급 숨김
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS votes (
  topic_date  date NOT NULL REFERENCES topics(date) ON DELETE CASCADE,
  anon_id     uuid NOT NULL,
  choice      char(1) NOT NULL CHECK (choice IN ('A','B')),
  ip          text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (topic_date, anon_id)           -- 1인 1회, 변경 불가
);

CREATE TABLE IF NOT EXISTS topic_likes (
  topic_date  date NOT NULL REFERENCES topics(date) ON DELETE CASCADE,
  anon_id     uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (topic_date, anon_id)
);

CREATE TABLE IF NOT EXISTS nicknames (
  topic_date  date NOT NULL REFERENCES topics(date) ON DELETE CASCADE,
  anon_id     uuid NOT NULL,
  nickname    text NOT NULL,
  PRIMARY KEY (topic_date, anon_id),
  UNIQUE (topic_date, nickname)
);

CREATE TABLE IF NOT EXISTS comments (
  id            bigserial PRIMARY KEY,
  topic_date    date NOT NULL REFERENCES topics(date) ON DELETE CASCADE,
  anon_id       uuid NOT NULL,
  nickname      text NOT NULL,
  side          char(1) NOT NULL CHECK (side IN ('A','B')),
  body          text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 200),
  like_count    int NOT NULL DEFAULT 0,
  report_count  int NOT NULL DEFAULT 0,
  status        text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden','deleted')),
  reviewed_at   timestamptz,                  -- 관리자가 복구하면 기록, 이후 자동 숨김 안 함
  deleted_at    timestamptz,                  -- 소프트 삭제: 원문 보존
  ip            text,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_topic_created ON comments (topic_date, created_at);
CREATE INDEX IF NOT EXISTS comments_topic_likes ON comments (topic_date, like_count DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS comment_likes (
  comment_id  bigint NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  anon_id     uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, anon_id)
);

CREATE TABLE IF NOT EXISTS reports (
  comment_id  bigint NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  anon_id     uuid NOT NULL,
  ip          text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, anon_id)           -- 1인 1회
);
CREATE UNIQUE INDEX IF NOT EXISTS reports_comment_ip ON reports (comment_id, ip);  -- 같은 IP 1회 (동시 요청 대비, NULL=파기된 IP는 중복 허용)

CREATE TABLE IF NOT EXISTS visits (
  topic_date  date NOT NULL,
  anon_id     uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (topic_date, anon_id)           -- 하루 고유 방문자
);

CREATE TABLE IF NOT EXISTS inquiries (
  id          bigserial PRIMARY KEY,
  body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  ip          text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inquiries_ip_created ON inquiries (ip, created_at);

CREATE TABLE IF NOT EXISTS blocked_ips (
  ip          text PRIMARY KEY,
  reason      text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id          bigserial PRIMARY KEY,
  email       text,
  ip          text,
  action      text NOT NULL,
  target      text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 개인정보 보관기한 (개인정보처리방침, 2026-11-07)
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS answered_at timestamptz;  -- 답변 완료 후 30일 뒤 파기
ALTER TABLE inquiries ALTER COLUMN ip DROP NOT NULL;                    -- IP는 3개월 뒤 비움
