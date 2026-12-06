export interface Reward {
  id: string
  name: string
  description: string
  cost: number
  emoji: string
  category: 'Plants' | 'Clothes' | 'Eco gear'
}

/** Edit this list to change the prizes. Costs are in points. */
export const REWARDS: Reward[] = [
  { id: 'tree', name: 'A tree planted in your name', description: 'We plant a tree with a local reforestation partner.', cost: 100, emoji: '🌳', category: 'Plants' },
  { id: 'seeds', name: 'Herb seed kit', description: 'Basil, mint and parsley seeds with biodegradable pots.', cost: 80, emoji: '🌱', category: 'Plants' },
  { id: 'plant', name: 'Potted plant', description: 'A small indoor plant to green your home or desk.', cost: 200, emoji: '🪴', category: 'Plants' },
  { id: 'bottle', name: 'Reusable water bottle', description: 'Stainless steel bottle. Goodbye single-use plastic.', cost: 300, emoji: '🧴', category: 'Eco gear' },
  { id: 'tote', name: 'Organic cotton tote bag', description: 'A sturdy bag for shopping without plastic bags.', cost: 350, emoji: '👜', category: 'Clothes' },
  { id: 'tshirt', name: 'Recycled-cotton T-shirt', description: 'Soft T-shirt made from recycled cotton fibres.', cost: 700, emoji: '👕', category: 'Clothes' },
]

export function getReward(id: unknown): Reward | undefined {
  return REWARDS.find((r) => r.id === id)
}

export const POINTS_PER_SCAN = 10
export const SCAN_COOLDOWN_MIN = 30
export const MAX_SCANS_PER_DAY = 10
