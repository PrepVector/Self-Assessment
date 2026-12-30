import prepvectorLogo from '../assets/prepvector_logo.png'

const NAVY   = '#253860'
const ORANGE = '#E0662A'
const BG     = '#F6F6F2'
const LINE   = '#ECECE5'
const BORDER = '#E2E2DA'
const MUTED  = '#6B7280'
const DIM    = '#9AA0AC'

export default function Footer({ onStartAssessment }) {
  const year = new Date().getFullYear()

  function handleInternalLink(e, href) {
    e.preventDefault()
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
      if (id === 'contact') {
        window.dispatchEvent(new CustomEvent('prepvector:highlight-contact'))
      }
    }
  }

  return (
    <footer style={{ background: BG, borderTop: `1px solid ${LINE}` }}>
      {/* ─── 2.A: About PrepVector Strip ─────────────────────────────────── */}
      <div className="border-b" style={{ borderColor: LINE }}>
        <div className="max-w-7xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm sm:text-[15px] leading-relaxed max-w-3xl" style={{ color: MUTED }}>
            <strong className="font-semibold" style={{ color: NAVY }}>About PrepVector.</strong>{' '}
            This assessment is built by PrepVector, where industry mentors help data professionals prepare for interviews through courses, live workshops and free resources.
          </p>
          <a
            href="https://www.prepvector.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-semibold transition-colors duration-200"
            style={{ color: ORANGE }}
            onMouseEnter={e => { e.currentTarget.style.color = '#CC5720' }}
            onMouseLeave={e => { e.currentTarget.style.color = ORANGE }}
          >
            <span>Visit PrepVector</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5 11l6-6M6 5h5v5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>

      {/* ─── 2.B & 2.C: Main Four-Column Footer Grid ──────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 items-start">

          {/* Column 1 — Brand */}
          <div className="space-y-4">
            <a
              href="#hero"
              onClick={e => handleInternalLink(e, '#hero')}
              className="inline-flex items-center select-none"
              aria-label="PrepVector home"
            >
              <img
                src={prepvectorLogo}
                alt="PrepVector Logo"
                className="h-10 w-auto object-contain transition-opacity duration-200 hover:opacity-90"
              />
            </a>
            <p className="text-sm sm:text-[15px] leading-relaxed max-w-sm" style={{ color: MUTED }}>
              AI-powered technical assessments and career evaluation reports — built for data professionals.
            </p>
          </div>

          {/* Column 2 — Platform */}
          <div>
            <h4
              className="text-xs font-bold uppercase tracking-widest mb-4"
              style={{ color: NAVY, letterSpacing: '0.12em' }}
            >
              Platform
            </h4>
            <ul className="space-y-3">
              <li>
                <button
                  type="button"
                  onClick={onStartAssessment}
                  className="text-sm sm:text-[15px] text-left transition-colors duration-200 hover:underline"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Start Assessment
                </button>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={e => handleInternalLink(e, '#how-it-works')}
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={e => handleInternalLink(e, '#features')}
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#faqs"
                  onClick={e => handleInternalLink(e, '#faqs')}
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3 — Legal */}
          <div>
            <h4
              className="text-xs font-bold uppercase tracking-widest mb-4"
              style={{ color: NAVY, letterSpacing: '0.12em' }}
            >
              Legal
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="https://www.prepvector.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="https://www.prepvector.com/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  href="https://www.prepvector.com/cookies"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4 — Connect */}
          <div>
            <h4
              className="text-xs font-bold uppercase tracking-widest mb-4"
              style={{ color: NAVY, letterSpacing: '0.12em' }}
            >
              Connect
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="#contact"
                  onClick={e => handleInternalLink(e, '#contact')}
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Contact Us
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/company/prepvector/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/prepvector?igshid=YmMyMTA2M2Y%3D"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://www.prepvector.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm sm:text-[15px] transition-colors duration-200 block"
                  style={{ color: MUTED }}
                  onMouseEnter={e => { e.currentTarget.style.color = ORANGE }}
                  onMouseLeave={e => { e.currentTarget.style.color = MUTED }}
                >
                  PrepVector.com
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* ─── 2.D: Bottom Footer Bar ───────────────────────────────────────── */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-8 mt-12 text-sm"
          style={{ borderTop: `1px solid ${BORDER}`, color: DIM }}
        >
          <p>© {year} PrepVector. All rights reserved.</p>
          <p>Powered by Google Gemini AI &amp; FastAPI</p>
        </div>
      </div>
    </footer>
  )
}
