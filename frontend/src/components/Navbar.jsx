import { useState, useEffect } from 'react'
import prepvectorLogo from '../assets/prepvector_logo.png'

const navLinks = [
  { label: 'Home',         href: '#hero' },
  { label: 'Skills',       href: '#skills' },
  { label: 'Features',     href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'FAQs',         href: '#faqs' },
  { label: 'Contact',      href: '#contact' },
]

const sectionIds = ['hero', 'skills', 'features', 'how-it-works', 'faqs', 'contact']

const NAVY = '#253860'
const ORANGE = '#E0662A'
const MUTED = '#6B7280'

export default function Navbar({ user, onStartAssessment }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('hero')

  // Intersection Observer for scroll tracking
  useEffect(() => {
    const observers = []
    const sectionMap = {}

    sectionIds.forEach(id => {
      const el = document.getElementById(id)
      if (!el) return

      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            sectionMap[id] = entry.intersectionRatio
            const best = Object.entries(sectionMap).sort((a, b) => b[1] - a[1])[0]
            if (best) setActiveSection(best[0])
          } else {
            delete sectionMap[id]
          }
        },
        { threshold: [0.15, 0.45], rootMargin: '-72px 0px -25% 0px' }
      )
      obs.observe(el)
      observers.push(obs)
    })

    // Scroll listener fallback for top and bottom of page
    const handleScroll = () => {
      const scrollY = window.scrollY
      const windowHeight = window.innerHeight
      const docHeight = document.documentElement.scrollHeight

      if (scrollY < 80) {
        setActiveSection('hero')
      } else if (windowHeight + scrollY >= docHeight - 80) {
        setActiveSection('contact')
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      observers.forEach(obs => obs.disconnect())
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  function handleNavLinkClick(e, href) {
    e.preventDefault()
    const id = href.replace('#', '')
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' })
      setActiveSection(id)
      if (id === 'contact') {
        window.dispatchEvent(new CustomEvent('prepvector:highlight-contact'))
      }
    }
    setMenuOpen(false)
  }

  return (
    <nav className="sticky top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#ECECE5] shadow-xs">
      <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between">

        {/* Official PrepVector Logo */}
        <a
          href="#hero"
          className="flex items-center select-none cursor-pointer py-1"
          aria-label="PrepVector home"
          onClick={(e) => handleNavLinkClick(e, '#hero')}
        >
          <img
            src={prepvectorLogo}
            alt="PrepVector Logo"
            className="h-9 sm:h-10 w-auto object-contain transition-opacity duration-200 hover:opacity-90"
          />
        </a>

        {/* Desktop nav links */}
        <ul className="hidden md:flex items-center gap-7">
          {navLinks.map(link => {
            const linkId = link.href.replace('#', '')
            const isActive = activeSection === linkId
            return (
              <li key={link.label}>
                <a
                  href={link.href}
                  onClick={(e) => handleNavLinkClick(e, link.href)}
                  className="relative text-sm font-semibold py-1.5 transition-colors duration-200"
                  style={{
                    color: isActive ? NAVY : MUTED,
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = NAVY }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = MUTED }}
                >
                  {link.label}
                  {/* CRITICAL: Active underline is NAVY/DARK BLUE (#253860), never orange, 2.5px height */}
                  <span
                    className="absolute -bottom-1 left-0 h-[2.5px] rounded-full transition-all"
                    style={{
                      width: isActive ? '100%' : '0%',
                      background: NAVY,
                      transitionDuration: '250ms',
                      transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  />
                </a>
              </li>
            )
          })}
        </ul>

        {/* CTA — desktop */}
        <div className="hidden md:flex items-center gap-3">
          {user?.name ? (
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-full text-white text-sm font-bold flex items-center justify-center select-none shadow-sm"
                style={{ background: ORANGE }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium" style={{ color: '#1E2433' }}>{user.name}</span>
            </div>
          ) : (
            <button
              id="navbar-get-started-btn"
              onClick={onStartAssessment}
              className="text-sm font-semibold text-white px-5 py-2.5 rounded-xl shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{
                background: ORANGE,
                boxShadow: '0 6px 18px rgba(224,102,42,.22)',
                '--tw-ring-color': ORANGE,
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#CC5720'}
              onMouseLeave={e => e.currentTarget.style.background = ORANGE}
            >
              Start Free Assessment
            </button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          className="md:hidden p-2 rounded-lg transition-colors duration-200 focus:outline-none"
          style={{ color: NAVY }}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          onMouseEnter={e => e.currentTarget.style.background = '#F6F6F2'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2">
            {menuOpen
              ? <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              : <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" />
            }
          </svg>
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t px-6 py-4 space-y-2 shadow-lg" style={{ borderColor: '#ECECE5' }}>
          {navLinks.map(link => {
            const linkId = link.href.replace('#', '')
            const isActive = activeSection === linkId
            return (
              <a
                key={link.label}
                href={link.href}
                className="block text-sm font-semibold py-2.5 transition-colors duration-200 border-l-[3px] pl-3 rounded-r-lg"
                style={{
                  color: isActive ? NAVY : MUTED,
                  borderLeftColor: isActive ? NAVY : 'transparent',
                  background: isActive ? '#F6F6F2' : 'transparent',
                }}
                onClick={(e) => handleNavLinkClick(e, link.href)}
              >
                {link.label}
              </a>
            )
          })}
          <div className="pt-3 border-t" style={{ borderColor: '#ECECE5' }}>
            {user?.name ? (
              <div className="flex items-center gap-2.5 py-1">
                <div
                  className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center"
                  style={{ background: ORANGE }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm font-medium" style={{ color: '#1E2433' }}>{user.name}</span>
              </div>
            ) : (
              <button
                id="navbar-get-started-mobile-btn"
                onClick={() => { onStartAssessment(); setMenuOpen(false) }}
                className="w-full text-sm font-semibold text-white px-4 py-3 rounded-xl text-center transition-colors duration-200"
                style={{ background: ORANGE }}
                onMouseEnter={e => e.currentTarget.style.background = '#CC5720'}
                onMouseLeave={e => e.currentTarget.style.background = ORANGE}
              >
                Start Free Assessment
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
