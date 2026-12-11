/** Navigation categories describe the configured package, not a route audit. */
export const LINE_CATEGORIES = ['精品线路', '优化线路', '普通线路'] as const
export type LineCategory = typeof LINE_CATEGORIES[number]

const DESCRIPTIONS: Record<string, LineCategory> = {
  '精品线路': '精品线路', '三网精品线路': '精品线路', '三网9929': '精品线路', '9929': '精品线路',
  '优化线路': '优化线路', '中国优化线路': '优化线路', '三网优化线路': '优化线路',
  '普通线路': '普通线路', '普通线路-BGP': '普通线路',
}

export function lineCategory(description: string): LineCategory | '待分类' {
  return DESCRIPTIONS[String(description || '').replace(/\s+/g, '')] || '待分类'
}

export function lineCategoryRank(group?: string): number {
  const rank = LINE_CATEGORIES.indexOf(group as LineCategory)
  return rank < 0 ? LINE_CATEGORIES.length : rank
}

export function orderedLineGroups(groups: string[]): string[] {
  return [...groups].sort((a, b) => lineCategoryRank(a) - lineCategoryRank(b))
}
