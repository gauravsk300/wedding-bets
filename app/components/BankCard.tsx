'use client'

import { formatShort, REFILL_AMOUNT } from '../lib/utils'

export default function BankCard({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="card p-4 border-marigold! bg-marigold-soft!">
      <p className="font-display italic font-semibold text-[22px] leading-tight text-ink">You&apos;re out of rupees</p>
      <p className="text-[15px] text-ink/80 mt-1 mb-3">
        Take a shot and send the bank a photo of it to get {formatShort(REFILL_AMOUNT)}. As many times as you like.
      </p>
      <button
        onClick={onOpen}
        className="w-full min-h-12 rounded-2xl bg-lotus-deep hover:bg-[#8f2a41] text-card text-[17px] font-medium"
      >
        Take a shot for {formatShort(REFILL_AMOUNT)}
      </button>
    </div>
  )
}
