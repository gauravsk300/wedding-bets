// Wedding weekend schedule. Times are local to the venue (India, IST).
export interface ScheduleEvent {
  name: string
  start: string // ISO with +05:30
  venue?: string
}

export interface ScheduleDay {
  label: string
  date: string
  tone: 'marigold' | 'lotus' | 'sage'
  events: ScheduleEvent[]
}

export const SCHEDULE: ScheduleDay[] = [
  {
    label: 'Thursday',
    date: '7 January 2027',
    tone: 'marigold',
    events: [{ name: 'Welcome Dinner', start: '2027-01-07T19:00:00+05:30', venue: 'Theme Deck Lawn' }],
  },
  {
    label: 'Friday',
    date: '8 January 2027',
    tone: 'lotus',
    events: [
      { name: 'Haldi', start: '2027-01-08T12:00:00+05:30', venue: 'Arravali Terrace' },
      { name: 'Sangeet', start: '2027-01-08T19:00:00+05:30', venue: 'Crocquet Lawn' },
    ],
  },
  {
    label: 'Saturday',
    date: '9 January 2027',
    tone: 'sage',
    events: [
      { name: 'Baraat', start: '2027-01-09T10:00:00+05:30' },
      { name: 'Wedding Ceremony', start: '2027-01-09T11:30:00+05:30', venue: 'Central Lawn' },
      { name: 'Reception', start: '2027-01-09T19:00:00+05:30', venue: 'Crocquet Lawn' },
    ],
  },
]

export const WEBSITE_URL = 'https://roshnigaurav2027.com'
