// Blocks bad words in bets. Matching ignores case, spacing tricks and common
// letter swaps (sh1t, f*ck), but only whole words, so "Scunthorpe" or "class" pass.
const WORDS = [
  // English
  'fuck', 'fucker', 'fucking', 'motherfucker', 'shit', 'shitty', 'bullshit', 'bitch', 'bitches', 'cunt', 'dick', 'dickhead',
  'cock', 'pussy', 'asshole', 'arsehole', 'bastard', 'slut', 'whore', 'wanker', 'twat', 'prick', 'douche', 'douchebag',
  'retard', 'retarded', 'fag', 'faggot', 'nigger', 'nigga', 'chink', 'spic', 'kike', 'tranny', 'dyke', 'paki',
  'rape', 'rapist', 'porn', 'boobs', 'tits', 'dildo', 'blowjob', 'handjob', 'cum', 'jizz', 'horny',
  // Hindi / Hinglish
  'chutiya', 'chutiye', 'chut', 'madarchod', 'maderchod', 'behenchod', 'bhenchod', 'bhosdi', 'bhosdike',
  'bhosda', 'bhosdiwala', 'gaand', 'gand', 'gandu', 'lund', 'lauda', 'loda', 'lavda', 'randi', 'raand', 'harami',
  'haramzada', 'haramkhor', 'kutta', 'kutti', 'kamina', 'kamine', 'jhaat', 'tatte', 'chod', 'chodu',
]
const SET = new Set(WORDS)

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '*': 'u' }

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/[01!34@5$7*]/g, c => LEET[c])
    .replace(/(.)\1{2,}/g, '$1$1') // fuuuuck -> fuuck
}

export function findBadWord(text: string): string | null {
  const t = normalise(text)
  const words = t.split(/[^a-z]+/).filter(Boolean)
  for (const w of words) {
    if (SET.has(w) || SET.has(w.replace(/(.)\1+/g, '$1'))) return w
  }
  // "f u c k" or "f.u.c.k": join runs of single letters
  const joined = t.replace(/\b([a-z])[\s._-]+(?=[a-z]\b)/g, '$1')
  for (const w of joined.split(/[^a-z]+/)) if (w.length > 2 && SET.has(w)) return w
  return null
}

// Words that are never innocent inside a longer word, so usernames like
// "fuckboi" or "bigchutiya" are caught. Short or ambiguous words (cock, dick,
// lund, gand…) are left out here so "cocktailqueen" or "Lundgren" still pass.
const STEMS = [
  'fuck', 'fuk', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigg', 'fagg', 'faggot', 'retard', 'rapist', 'porn',
  'pussy', 'asshole', 'wanker', 'dildo', 'blowjob', 'jizz', 'motherf',
  'chutiya', 'chutiye', 'madarchod', 'maderchod', 'behenchod', 'bhenchod', 'bhosd', 'gandu', 'randi', 'haramzad', 'haramkhor', 'lauda', 'lavda', 'jhaat',
]

// Stricter check for usernames: whole words plus the stems above anywhere
export function findBadUsername(text: string): string | null {
  const word = findBadWord(text)
  if (word) return word
  const squashed = normalise(text).replace(/[^a-z]/g, '')
  return STEMS.find(s => squashed.includes(s)) ?? null
}
