import { useState, useEffect, useRef } from 'react'

const HEADLINE = 'Data Science Career Assessment'
const TYPING_SPEED = 75
const DELETE_SPEED = 38
const PAUSE_AFTER_TYPE = 2500
const PAUSE_AFTER_DELETE = 600

const TOPICS = [
  'SQL',
  'Python',
  'Pandas',
  'Data Visualization',
  'Applied Statistics',
  'Machine Learning',
  'A/B Testing',
]

const NAVY   = '#253860'
const ORANGE = '#E0662A'
const MUTED  = '#6B7280'
const DIM    = '#9AA0AC'
const LINE   = '#ECECE5'

export default function HeroSection({ onStartAssessment }) {
  const [displayText, setDisplayText] = useState('')
  const [phase, setPhase] = useState('typing')
  const indexRef = useRef(0)

  useEffect(() => {
    let timeout
    if (phase === 'typing') {
      if (indexRef.current < HEADLINE.length) {
        timeout = setTimeout(() => {
          setDisplayText(HEADLINE.slice(0, indexRef.current + 1))
          indexRef.current++
        }, TYPING_SPEED)
      } else {
        timeout = setTimeout(() => setPhase('deleting'), PAUSE_AFTER_TYPE)
      }
    } else if (phase === 'deleting') {
      if (indexRef.current > 0) {
        timeout = setTimeout(() => {
          indexRef.current--
          setDisplayText(HEADLINE.slice(0, indexRef.current))
        }, DELETE_SPEED)
      } else {
        timeout = setTimeout(() => setPhase('typing'), PAUSE_AFTER_DELETE)
      }
    }
    return () => clearTimeout(timeout)
  }, [phase, displayText])

  function scrollTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="hero" className="min-h-[calc(100vh-72px)] flex flex-col justify-between" style={{ background: '#F6F6F2' }}>
      {/* Hero content */}
      <div className="flex-1 flex items-center max-w-7xl mx-auto w-full px-6 lg:px-8 pt-16 pb-12">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-14 items-center w-full">

          {/* Left: Text & CTAs */}
          <div className="space-y-6">
            {/* Audience Pill */}
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold px-4 py-2 rounded-full border border-[rgba(224,102,42,0.25)] bg-[#FDF0E7] text-[#B4501A]">
              <span className="w-2 h-2 rounded-full animate-pulse bg-[#E0662A]" />
              For data scientists &amp; analysts
            </div>

            {/* Headline */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight"
              style={{ color: NAVY, letterSpacing: '-0.035em' }}
            >
              {displayText}
              <span className="animate-blink ml-0.5" style={{ color: ORANGE }}>|</span>
            </h1>

            {/* Supporting description */}
            <p className="text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: MUTED }}>
              An AI-driven assessment built for data scientists. Test yourself on the 7 skills data science interviews cover, find your blind spots, and get a detailed evaluation report with a personal study plan.
            </p>

            {/* CTA buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {/* Primary CTA: "Start Free Assessment →" with arrow AFTER text */}
              <button
                id="start-assessment-btn"
                type="button"
                onClick={onStartAssessment}
                className="group inline-flex items-center gap-2.5 px-7 py-4 rounded-xl text-white font-semibold text-base transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{
                  background: ORANGE,
                  boxShadow: '0 10px 28px rgba(224,102,42,0.28)',
                  '--tw-ring-color': ORANGE,
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#CC5720'}
                onMouseLeave={e => e.currentTarget.style.background = ORANGE}
              >
                <span>Start Free Assessment</span>
                <svg
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => scrollTo('skills')}
                className="inline-flex items-center gap-1.5 px-6 py-4 text-base font-semibold border rounded-xl transition-all duration-200 hover:shadow-sm focus:outline-none"
                style={{ color: NAVY, borderColor: '#E2E2DA', background: '#FFFFFF' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#CFCFC6' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E2DA' }}
              >
                See Skills Covered
              </button>
            </div>

            {/* CTA note */}
            <p className="text-xs sm:text-sm font-medium" style={{ color: DIM }}>
              Free · 35 questions · About 30 minutes · Report sent to your inbox
            </p>

            {/* Social proof stats */}
            <div
              className="flex items-center gap-8 sm:gap-12 pt-6 flex-wrap"
              style={{ borderTop: `1px solid ${LINE}` }}
            >
              {[
                { value: '5K+', label: 'Assessments Taken' },
                { value: '98%', label: 'Accuracy Rate' },
                { value: '35',  label: 'Questions Generated' },
              ].map(stat => (
                <div key={stat.label}>
                  <div className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight" style={{ color: NAVY }}>
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm mt-0.5" style={{ color: DIM }}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Frosted-Glass Assessment Preview Card */}
          <div className="relative hidden lg:flex items-center justify-center">
            <div className="relative z-10 w-full max-w-[390px]">
              {/*
                Genuine iOS Control Centre-inspired Milky Frosted Glass Card:
                - Multi-layer specular light reflection gradient (light hitting the glass)
                - Translucent milky body (allowing #F6F6F2 to show through with realistic dispersion)
                - backdrop-filter blur(22px) saturate(135%)
                - Inset specular highlights along top & left chamfer bevel edges
                - Delicate subsurface inner white glow
                - Subtle hairline perimeter definition against the warm off-white canvas
                - Balanced, ambient navy-tinted soft depth shadow
              */}
              <div
                className="hero-glass-card transition-all duration-300 hover:-translate-y-1.5 cursor-default"
                style={{
                  borderRadius: '22px',
                  padding: '28px',
                  background: [
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.40) 0%, rgba(255, 255, 255, 0) 50%)',
                    'linear-gradient(160deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.32) 55%, rgba(255, 255, 255, 0.45) 100%)',
                  ].join(', '),
                  backdropFilter: 'blur(22px) saturate(135%)',
                  WebkitBackdropFilter: 'blur(22px) saturate(135%)',
                  border: '1px solid rgba(255, 255, 255, 0.82)',
                  boxShadow: [
                    '0 20px 48px -12px rgba(37, 56, 96, 0.12)',
                    '0 4px 14px -2px rgba(37, 56, 96, 0.04)',
                    '0 0 0 1px rgba(37, 56, 96, 0.05)',
                    'inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.98)',
                    'inset 1px 0 1px 0 rgba(255, 255, 255, 0.75)',
                    'inset 0 0 20px 0 rgba(255, 255, 255, 0.25)',
                    'inset 0 -1px 1px 0 rgba(37, 56, 96, 0.03)',
                  ].join(', '),
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                  <span className="text-sm sm:text-base font-bold" style={{ color: NAVY }}>
                    Data Science Expert Assessment
                  </span>
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                    style={{ color: '#2F8A57', background: '#E6F4EC' }}
                  >
                    AI Generated
                  </span>
                </div>

                {/* 7 Domain Topics with Checkmarks */}
                <ul className="space-y-3 mb-6">
                  {TOPICS.map((topic, i) => (
                    <li key={topic} className="flex items-center gap-3">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: i < 2 ? ORANGE : '#E2E2DA' }}
                      />
                      <span
                        className="text-sm"
                        style={{
                          color: i < 2 ? NAVY : MUTED,
                          fontWeight: i < 2 ? '600' : '400',
                        }}
                      >
                        {topic}
                      </span>
                      {i < 2 && (
                        <span className="ml-auto text-xs font-bold" style={{ color: ORANGE }}>✓</span>
                      )}
                    </li>
                  ))}
                </ul>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs mb-2" style={{ color: DIM }}>
                    <span className="font-medium">Progress</span>
                    <span className="font-bold" style={{ color: NAVY }}>2 / 7 sections</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: '#E9E8E1' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: '28.6%',
                        background: 'linear-gradient(90deg, #EBC042 0%, #E38A35 55%, #D2582A 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Downward scroll cue */}
      <div className="flex justify-center pb-6">
        <button
          type="button"
          onClick={() => scrollTo('skills')}
          className="p-2 text-[#9AA0AC] hover:text-[#253860] transition-colors duration-200 animate-bounce focus:outline-none"
          aria-label="Scroll to skills covered"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </section>
  )
}
