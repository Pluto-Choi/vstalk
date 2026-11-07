import type { NextRequest } from 'next/server'
import { isIP } from 'node:net'
import { sql } from '@/lib/db'
import { logAdmin } from '@/lib/admin'
import { getIp, json } from '@/lib/request'

export async function POST(req: NextRequest) {
  const { ip, reason, action } = await req.json().catch(() => ({}))
  const target = typeof ip === 'string' ? ip.trim() : ''
  if (!isIP(target) || (action !== 'block' && action !== 'unblock')) return json({ error: 'IP 형식을 확인해주세요' }, 400)
  if (action === 'block')
    await sql`INSERT INTO blocked_ips (ip, reason) VALUES (${target}, ${typeof reason === 'string' && reason ? reason.slice(0, 100) : null}) ON CONFLICT DO NOTHING`
  else await sql`DELETE FROM blocked_ips WHERE ip = ${target}`
  await logAdmin(req.headers.get('x-admin-email'), getIp(req), `ip.${action}`, target)
  return json({ ok: true })
}
