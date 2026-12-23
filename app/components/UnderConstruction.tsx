'use client'

interface Props {
  signedInAs?: string
  onOwnerLogin?: () => void
  onLogout?: () => void
}

export default function UnderConstruction({ signedInAs, onOwnerLogin, onLogout }: Props) {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <div className="garland" aria-hidden="true" />
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="crest.webp" alt="R & G wedding crest, January 2027" className="w-48 max-w-[60%] h-auto mx-auto" />
          <h1 className="font-display italic font-semibold text-[40px] leading-tight text-ink mt-4 tracking-tight">Under construction</h1>
          <p className="text-muted text-[18px] mt-3">
            We&apos;re putting the finishing touches on the app. Check back soon for bets, the schedule and the photo album.
          </p>
          <p className="text-ink text-[17px] mt-5">See you 7–9 January 2027</p>
          {signedInAs && onLogout ? (
            <button onClick={onLogout} className="mt-10 text-[14px] text-muted underline underline-offset-4 min-h-11">
              Signed in as {signedInAs}. Log out
            </button>
          ) : onOwnerLogin ? (
            <button onClick={onOwnerLogin} className="mt-10 text-[14px] text-muted underline underline-offset-4 min-h-11">
              Roshni or Gaurav? Log in
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
