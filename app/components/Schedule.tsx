'use client'

import { useEffect, useState } from 'react'
import { SCHEDULE, WEBSITE_URL } from '../lib/schedule'

const TONE = {
  marigold: { band: 'bg-marigold-soft', label: 'text-marigold-deep' },
  lotus: { band: 'bg-lotus-soft', label: 'text-lotus-deep' },
  sage: { band: 'bg-sage-soft', label: 'text-sage-deep' },
}

// "7:00 pm", shown in venue time whatever the phone's time zone
function timeOf(iso: string) {
  return new Date(iso)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    .replace('AM', 'am')
    .replace('PM', 'pm')
}

export default function Schedule() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])

  // The next event that hasn't started, so guests can see what's coming up
  const all = SCHEDULE.flatMap(d => d.events)
  const next = all.find(e => new Date(e.start).getTime() > now)

  return (
    <div className="space-y-5">
      <div className="text-center pt-2">
        <p className="font-display italic font-semibold text-[32px] leading-none text-ink tracking-tight">The weekend</p>
        <p className="text-muted text-[16px] mt-2">All times are local (IST).</p>
      </div>

      {SCHEDULE.map(day => {
        const tone = TONE[day.tone]
        return (
          <section key={day.date} className="card overflow-hidden">
            <div className={`${tone.band} px-4 py-3`}>
              <p className={`text-[15px] font-medium ${tone.label}`}>{day.label}</p>
              <p className="font-display italic font-semibold text-[24px] leading-tight text-ink tracking-tight">{day.date}</p>
            </div>
            <ol className="divide-y divide-line">
              {day.events.map(ev => {
                const isNext = next === ev
                return (
                  <li key={ev.name} className={`flex items-start gap-4 px-4 py-3.5 ${isNext ? 'bg-marigold-soft/60' : ''}`}>
                    <span className="w-20 shrink-0 text-[17px] font-semibold text-ink tabular-nums pt-0.5">{timeOf(ev.start)}</span>
                    <div className="min-w-0">
                      <p className="text-[19px] font-semibold text-ink leading-snug">
                        {ev.name}
                        {isNext && <span className="ml-2 align-middle text-[13px] font-normal bg-marigold text-card rounded-full px-2 py-0.5">Up next</span>}
                      </p>
                      {ev.venue && <p className="text-[15px] text-muted">{ev.venue}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}

      <a
        href={WEBSITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center w-full min-h-12 rounded-2xl border border-line bg-card text-ink text-[16px]"
      >
        Wedding website and wardrobe planner →
      </a>
    </div>
  )
}
