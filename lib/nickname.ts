const ADJECTIVES = ['졸린', '배고픈', '신난', '수줍은', '용감한', '느긋한', '엉뚱한', '부지런한', '심심한', '똑똑한', '행복한', '날쌘', '귀여운', '당당한', '조용한', '씩씩한', '궁금한', '상냥한', '포근한', '깜찍한']
const ANIMALS = ['판다', '고양이', '강아지', '수달', '펭귄', '다람쥐', '토끼', '여우', '너구리', '코알라', '햄스터', '오리', '고래', '부엉이', '사막여우', '알파카', '해달', '거북이', '미어캣', '카피바라']

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomNickname(): string {
  return pick(ADJECTIVES) + pick(ANIMALS) + String(Math.floor(Math.random() * 10000)).padStart(4, '0')
}
