// v1(순진 버전): 모든 읽기/쓰기를 Postgres 직접. 병목은 부하테스트로 확인 후 v2에서 개선.
import { sql } from './db'
import { kstDate } from './kst'
import { randomNickname } from './nickname'

export const REPORT_HIDE_THRESHOLD = 5
export const COMMENT_PAGE_SIZE = 30

export type Choice = 'A' | 'B'
export type Topic = { date: string; question: string; option_a: string; option_b: string; hidden: boolean }
export type Counts = { a: number; b: number }
export type TodayState = {
  topic: Topic
  myVote: Choice | null
  counts: Counts | null // 투표한 사람에게만 공개
  likeCount: number
  liked: boolean
}
export type CommentItem = {
  id: number
  nickname: string
  side: Choice
  body: string | null // 삭제된 댓글은 null
  likeCount: number
  liked: boolean
  reported: boolean
  mine: boolean
  deleted: boolean
  createdAt: string
}
export type CommentSort = 'likes' | 'new' | 'old'

export async function isBlocked(ip: string) {
  const [row] = await sql`SELECT 1 FROM blocked_ips WHERE ip = ${ip}`
  return !!row
}

/** 오늘 공개 중인 VS. 없거나 긴급 숨김이면 null → 휴무(블러) 화면 */
export async function getOpenTopic(): Promise<Topic | null> {
  const [t] = await sql<Topic[]>`SELECT date, question, option_a, option_b, hidden FROM topics WHERE date = ${kstDate()}`
  return t && !t.hidden ? t : null
}

async function getCounts(date: string): Promise<Counts> {
  const [r] = await sql<{ a: number; b: number }[]>`
    SELECT count(*) FILTER (WHERE choice = 'A')::int AS a, count(*) FILTER (WHERE choice = 'B')::int AS b
    FROM votes WHERE topic_date = ${date}`
  return r
}

export async function getTodayState(anonId: string | null): Promise<TodayState | null> {
  const topic = await getOpenTopic()
  if (!topic) return null
  const [mine] = anonId ? await sql<{ choice: Choice }[]>`SELECT choice FROM votes WHERE topic_date = ${topic.date} AND anon_id = ${anonId}` : []
  const [likes] = await sql<{ count: number; liked: boolean }[]>`
    SELECT count(*)::int AS count, coalesce(bool_or(anon_id = ${anonId}), false) AS liked
    FROM topic_likes WHERE topic_date = ${topic.date}`
  return {
    topic,
    myVote: mine?.choice ?? null,
    counts: mine ? await getCounts(topic.date) : null,
    likeCount: likes.count,
    liked: likes.liked,
  }
}

export async function recordVisit(anonId: string) {
  await sql`INSERT INTO visits (topic_date, anon_id) VALUES (${kstDate()}, ${anonId}) ON CONFLICT DO NOTHING`
}

/** 1인 1회, 변경 불가. 이미 투표했으면 기존 선택을 그대로 돌려준다 */
export async function vote(anonId: string, choice: Choice, ip: string) {
  const topic = await getOpenTopic()
  if (!topic) return null
  await sql`INSERT INTO votes (topic_date, anon_id, choice, ip) VALUES (${topic.date}, ${anonId}, ${choice}, ${ip}) ON CONFLICT DO NOTHING`
  return getTodayState(anonId)
}

/** 추천 토글: 있으면 지우고 없으면 넣는다 (한 문장 안에서 처리) */
export async function toggleTopicLike(anonId: string) {
  const topic = await getOpenTopic()
  if (!topic) return null
  const [r] = await sql<{ liked: boolean }[]>`
    WITH del AS (DELETE FROM topic_likes WHERE topic_date = ${topic.date} AND anon_id = ${anonId} RETURNING 1),
    ins AS (
      INSERT INTO topic_likes (topic_date, anon_id) SELECT ${topic.date}, ${anonId}
      WHERE NOT EXISTS (SELECT 1 FROM del) ON CONFLICT DO NOTHING RETURNING 1
    )
    SELECT EXISTS (SELECT 1 FROM ins) AS liked`
  const [c] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM topic_likes WHERE topic_date = ${topic.date}`
  return { liked: r.liked, likeCount: c.count }
}

async function myVoteToday(anonId: string, date: string) {
  const [v] = await sql<{ choice: Choice }[]>`SELECT choice FROM votes WHERE topic_date = ${date} AND anon_id = ${anonId}`
  return v?.choice ?? null
}

/** 댓글은 투표한 사람에게만 내려준다 (화면 숨김만으론 우회 가능하므로 API 단에서 차단) */
export async function listComments(anonId: string, sort: CommentSort, offset: number) {
  const topic = await getOpenTopic()
  if (!topic || !(await myVoteToday(anonId, topic.date))) return null
  const order =
    sort === 'new' ? sql`c.created_at DESC` : sort === 'old' ? sql`c.created_at ASC` : sql`c.like_count DESC, c.created_at DESC`
  const rows = await sql<(Omit<CommentItem, 'createdAt' | 'body'> & { body: string; created_at: Date })[]>`
    SELECT c.id::int AS id, c.nickname, c.side, c.body, c.like_count AS "likeCount", c.created_at,
      (c.status = 'deleted') AS deleted,
      (c.anon_id = ${anonId}) AS mine,
      EXISTS (SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.anon_id = ${anonId}) AS liked,
      EXISTS (SELECT 1 FROM reports r WHERE r.comment_id = c.id AND r.anon_id = ${anonId}) AS reported
    FROM comments c
    WHERE c.topic_date = ${topic.date} AND c.status <> 'hidden'
    ORDER BY ${order}
    LIMIT ${COMMENT_PAGE_SIZE + 1} OFFSET ${offset}`
  const items: CommentItem[] = rows.slice(0, COMMENT_PAGE_SIZE).map(({ created_at, ...r }) => ({
    ...r,
    body: r.deleted ? null : r.body,
    createdAt: created_at.toISOString(),
  }))
  const [{ total }] = await sql<{ total: number }[]>`SELECT count(*)::int AS total FROM comments WHERE topic_date = ${topic.date} AND status <> 'hidden'`
  return { items, hasMore: rows.length > COMMENT_PAGE_SIZE, total }
}

/** 닉네임: 그날 VS 안에서 같은 사람은 같은 닉네임 */
async function getOrCreateNickname(date: string, anonId: string) {
  const [existing] = await sql<{ nickname: string }[]>`SELECT nickname FROM nicknames WHERE topic_date = ${date} AND anon_id = ${anonId}`
  if (existing) return existing.nickname
  for (let i = 0; i < 5; i++) {
    const [row] = await sql<{ nickname: string }[]>`
      INSERT INTO nicknames (topic_date, anon_id, nickname) VALUES (${date}, ${anonId}, ${randomNickname()})
      ON CONFLICT DO NOTHING RETURNING nickname`
    if (row) return row.nickname
    // 같은 사람이 동시에 두 번 쓴 경우 → 먼저 생긴 닉네임 사용
    const [again] = await sql<{ nickname: string }[]>`SELECT nickname FROM nicknames WHERE topic_date = ${date} AND anon_id = ${anonId}`
    if (again) return again.nickname
  }
  throw new Error('nickname collision')
}

export async function addComment(anonId: string, body: string, ip: string) {
  const topic = await getOpenTopic()
  if (!topic) return { error: '오늘은 VS가 없어요' }
  const side = await myVoteToday(anonId, topic.date)
  if (!side) return { error: '투표 후에 댓글을 쓸 수 있어요' }
  const nickname = await getOrCreateNickname(topic.date, anonId)
  await sql`INSERT INTO comments (topic_date, anon_id, nickname, side, body, ip) VALUES (${topic.date}, ${anonId}, ${nickname}, ${side}, ${body}, ${ip})`
  return { ok: true }
}

/** 작성자 본인만 삭제. 원문·삭제시각은 DB에 보존(소프트 삭제) */
export async function deleteComment(anonId: string, id: number) {
  const [r] = await sql`
    UPDATE comments SET status = 'deleted', deleted_at = now()
    WHERE id = ${id} AND anon_id = ${anonId} AND status = 'visible' AND topic_date = ${kstDate()}
    RETURNING id`
  return !!r
}

/** 오늘 VS의 보이는 댓글에만 추천/신고 가능 */
async function isActiveComment(id: number) {
  const [c] = await sql<{ anon_id: string }[]>`SELECT anon_id FROM comments WHERE id = ${id} AND status = 'visible' AND topic_date = ${kstDate()}`
  return c ?? null
}

export async function toggleCommentLike(anonId: string, id: number) {
  if (!(await isActiveComment(id))) return null
  const [r] = await sql<{ liked: boolean; likeCount: number }[]>`
    WITH del AS (DELETE FROM comment_likes WHERE comment_id = ${id} AND anon_id = ${anonId} RETURNING 1),
    ins AS (
      INSERT INTO comment_likes (comment_id, anon_id) SELECT ${id}, ${anonId}
      WHERE NOT EXISTS (SELECT 1 FROM del) ON CONFLICT DO NOTHING RETURNING 1
    ),
    upd AS (
      UPDATE comments SET like_count = like_count + (SELECT count(*) FROM ins) - (SELECT count(*) FROM del)
      WHERE id = ${id} RETURNING like_count
    )
    SELECT EXISTS (SELECT 1 FROM ins) AS liked, (SELECT like_count FROM upd) AS "likeCount"`
  return r
}

/** 신고 1인 1회, 누적 5회면 자동 숨김 (관리자가 복구한 댓글은 다시 자동 숨김 안 함)
 *  쿠키만 지우면 anon_id가 새로 생기므로, 같은 IP의 신고는 1번만 센다 (혼자 5번 신고해 숨기기 방지) */
export async function reportComment(anonId: string, id: number, ip: string) {
  const c = await isActiveComment(id)
  if (!c) return { error: '신고할 수 없는 댓글이에요' }
  if (c.anon_id === anonId) return { error: '내 댓글은 신고할 수 없어요' }
  const [sameIp] = await sql`SELECT 1 FROM reports WHERE comment_id = ${id} AND ip = ${ip}`
  if (sameIp) return { error: '이미 신고한 댓글이에요' }
  const [ins] = await sql`INSERT INTO reports (comment_id, anon_id, ip) VALUES (${id}, ${anonId}, ${ip}) ON CONFLICT DO NOTHING RETURNING 1`
  if (!ins) return { error: '이미 신고한 댓글이에요' }
  await sql`
    UPDATE comments SET report_count = report_count + 1,
      status = CASE WHEN report_count + 1 >= ${REPORT_HIDE_THRESHOLD} AND reviewed_at IS NULL THEN 'hidden' ELSE status END
    WHERE id = ${id}`
  return { ok: true }
}

/** 건의: 같은 IP 하루 1회 (안내 문구는 없앴지만 도배 방지로 서버 제한은 유지) */
export async function addInquiry(body: string, email: string | null, ip: string) {
  const [recent] = await sql`SELECT 1 FROM inquiries WHERE ip = ${ip} AND created_at > now() - interval '1 day'`
  if (recent) return { error: '건의는 하루에 한 번만 보낼 수 있어요' }
  await sql`INSERT INTO inquiries (body, email, ip) VALUES (${body}, ${email}, ${ip})`
  return { ok: true }
}

export type RankItem = { date: string; question: string; option_a: string; option_b: string; likes: number; a: number; b: number }

/** 순위: 지난 VS 중 누적 추천 상위 3 */
export async function getRanking() {
  return sql<RankItem[]>`
    SELECT t.date, t.question, t.option_a, t.option_b,
      (SELECT count(*)::int FROM topic_likes l WHERE l.topic_date = t.date) AS likes,
      (SELECT count(*)::int FROM votes v WHERE v.topic_date = t.date AND v.choice = 'A') AS a,
      (SELECT count(*)::int FROM votes v WHERE v.topic_date = t.date AND v.choice = 'B') AS b
    FROM topics t
    WHERE t.date < ${kstDate()} AND NOT t.hidden
    ORDER BY likes DESC, t.date DESC
    LIMIT 3`
}
