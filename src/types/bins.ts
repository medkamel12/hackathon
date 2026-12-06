export type BinStatus = 'empty' | 'half' | 'full'

export interface Bin {
  id: string
  name: string
  address?: string
  lat: number
  lng: number
  /** Fill level (0-100) at `updatedAt` */
  fill: number
  updatedAt: number
  /** Demo bins slowly fill up. Real sensor bins use 0 (the sensor reports the truth). */
  fillRatePerHour: number
  hasSensor: boolean
  battery?: number
  lastDepositAt?: number
  lastCollectedAt?: number
}

/** A bin as the browser sees it, with the live fill level worked out. */
export interface BinView extends Bin {
  level: number
  status: BinStatus
}
