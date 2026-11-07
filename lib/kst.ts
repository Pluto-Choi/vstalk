// 모든 "오늘"은 한국 시간 기준
export function kstDate(offsetDays = 0): string {
  return new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 10)
}
