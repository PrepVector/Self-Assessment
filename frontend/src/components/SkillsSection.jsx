const ORANGE  = '#E0662A'
const NAVY    = '#253860'
const BG      = '#FFFFFF'
const CARD_BG = '#F6F6F2'
const BORDER  = '#E2E2DA'
const MUTED   = '#6B7280'

const SKILLS = [
  {
    label: 'SQL',
    desc: 'Joins, aggregation, filtering, window functions',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M4 7c0-1.657 3.582-3 8-3s8 1.343 8 3-3.582 3-8 3-8-1.343-8-3z" />
        <path d="M4 7v5c0 1.657 3.582 3 8 3s8-1.343 8-3V7" strokeLinecap="round" />
        <path d="M4 12v5c0 1.657 3.582 3 8 3s8-1.343 8-3v-5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Python',
    desc: 'Data structures, language behaviour, complexity',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M12 2C8 2 7 4 7 6v2h5v1H5a2 2 0 00-2 2v5c0 2 1.5 3 4 3h1v-2.5c0-1.5 1.5-2.5 4-2.5h4c2 0 4-1.5 4-3V8c0-3-2-6-8-6z" />
        <circle cx="9.5" cy="6.5" r="0.5" fill="currentColor" />
        <path d="M12 22c4 0 5-2 5-4v-2h-5v-1h7a2 2 0 002-2v-5c0-2-1.5-3-4-3h-1v2.5c0 1.5-1.5 2.5-4 2.5H8c-2 0-4 1.5-4 3v4c0 3 2 6 8 6z" />
        <circle cx="14.5" cy="17.5" r="0.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: 'Pandas',
    desc: 'Selecting, grouping, merging, safe assignment',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M3 3h18v18H3z" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Data Visualization',
    desc: 'Choosing charts, presenting data honestly',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M18 20V10M12 20V4M6 20v-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Applied Statistics',
    desc: 'Hypothesis testing, confidence intervals, probability',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M7 12l3-3 3 3 4-4M5 21v-4a2 2 0 012-2h10a2 2 0 012 2v4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Machine Learning',
    desc: 'Model evaluation, overfitting, preprocessing, leakage',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M12 2a10 10 0 100 20A10 10 0 0012 2z" />
        <path d="M12 8v4l3 3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'A/B Testing',
    desc: 'Experiment design, randomization, reading results',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M9 3H5L3 21h18L19 3h-4M9 3a3 3 0 006 0M9 3h6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
]

export default function SkillsSection({ onStartAssessment }) {
  return (
    <section id="skills" style={{ background: BG }}>
      <div className="max-w-7xl mx-auto px-6 py-20 lg:py-24">

        {/* Section Header */}
        <div className="text-center mb-14">
          <span
            className="inline-block text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full mb-3"
            style={{ color: ORANGE, background: '#FDF0E7', border: '1px solid rgba(224,102,42,0.25)' }}
          >
            Skills Covered
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight" style={{ color: NAVY }}>
            Seven Skills, Five Questions Each
          </h2>
          <p className="mt-3.5 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed" style={{ color: MUTED }}>
            The core areas data science interviews test. Each section runs from easy to hard, testing practical mastery over theoretical recall.
          </p>
        </div>

        {/* 8-Card Responsive Grid (4 col desktop, 2 col tablet, 1 col mobile) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SKILLS.map(skill => (
            <div
              key={skill.label}
              className="group flex flex-col justify-between p-6 rounded-2xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-default"
              style={{ background: CARD_BG, borderColor: BORDER }}
            >
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                    style={{ color: ORANGE, background: '#FFFFFF', border: `1px solid ${BORDER}` }}
                  >
                    {skill.icon}
                  </div>
                  <h3 className="text-lg font-bold" style={{ color: NAVY }}>
                    {skill.label}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: MUTED }}>
                  {skill.desc}
                </p>
              </div>
            </div>
          ))}

          {/* 8th Card: Dark Navy CTA Tile */}
          <div
            className="flex flex-col justify-between p-6 rounded-2xl cursor-default transition-all duration-200 hover:-translate-y-1 hover:shadow-lg sm:col-span-1"
            style={{ background: NAVY }}
          >
            <div>
              <span className="text-xs font-semibold text-white/60 uppercase tracking-widest">
                Assessment
              </span>
              <h3 className="text-white font-bold text-lg sm:text-xl mt-1 leading-snug">
                Ready to see where you stand?
              </h3>
              <p className="text-xs sm:text-sm mt-2 text-white/70">
                Free · 35 Questions · ~30 min
              </p>
            </div>
            <button
              type="button"
              onClick={onStartAssessment}
              className="mt-6 w-full text-sm font-bold py-3 px-4 rounded-xl text-white text-center transition-all duration-200 hover:scale-105 active:scale-95 shadow-md"
              style={{ background: ORANGE }}
              onMouseEnter={e => { e.currentTarget.style.background = '#CC5720' }}
              onMouseLeave={e => { e.currentTarget.style.background = ORANGE }}
            >
              Start Free Assessment →
            </button>
          </div>
        </div>

      </div>
    </section>
  )
}

