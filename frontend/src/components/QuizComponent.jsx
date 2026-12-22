import { useCallback, useEffect, useRef, useState } from 'react'
import Confetti from 'react-confetti'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import logoImg from '../assets/prepvector_logo.png'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const NAVY = '#253860'
const ORANGE = '#E0662A'
const ORANGE_HOVER = '#CC5720'
const BG_WARM = '#F6F6F2'
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

// ─── Screen 1: Assessment Loading Screen ──────────────────────────────────────

function RadarSpinner() {
  return (
    <div className="relative w-24 h-24 my-6 flex items-center justify-center">
      {/* Outer static thin circular outline */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="50"
          cy="50"
          r="44"
          stroke="#E2E2D8"
          strokeWidth="1.5"
          fill="none"
        />
      </svg>

      {/* Rotating radial sweep group */}
      <div
        className="absolute inset-0"
        style={{
          animation: 'spin 2.2s linear infinite',
          transformOrigin: '50% 50%',
        }}
      >
        <svg
          className="w-full h-full"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle translucent orange sector (~48 degrees) */}
          <path
            d="M 50 50 L 50 6 A 44 44 0 0 1 82.7 20.56 Z"
            fill="rgba(224, 102, 42, 0.18)"
          />

          {/* Orange trailing arc along perimeter from ~100° to ~180° */}
          <path
            d="M 93.33 57.64 A 44 44 0 0 1 50 94"
            stroke={ORANGE}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Radial sweep indicator arm */}
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="6"
            stroke={ORANGE}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Small refined orange tip detail at perimeter */}
          <circle cx="50" cy="6" r="3.5" fill={ORANGE} />

          {/* Center pivot dot */}
          <circle cx="50" cy="50" r="3.5" fill={ORANGE} />
        </svg>
      </div>
    </div>
  )
}

function LoadingScreen({ user }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 text-center"
      style={{ backgroundColor: BG_WARM }}
    >
      <div className="w-full max-w-xl flex flex-col items-center animate-[fadeInScale_0.25s_ease-out]">
        {/* Brand Logo integrated directly on warm off-white background */}
        <img
          src={logoImg}
          alt="PrepVector"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          className="w-44 sm:w-48 md:w-[195px] h-auto object-contain mb-5 select-none"
        />

        {/* Assessment Pill Badge */}
        <div className="inline-flex items-center px-4 py-1 rounded-full bg-[#FDF0E7] text-[#E0662A] text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase mb-4 border border-[#F5D5C0]/80">
          Data Science Expert Assessment
        </div>

        {/* Heading with dynamic candidate name */}
        <h1
          className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2.5"
          style={{ color: NAVY }}
        >
          Welcome, {user?.name || 'Candidate'}!
        </h1>

        {/* Subtitle */}
        <p className="text-[#6B7280] text-sm sm:text-base leading-relaxed mb-6 max-w-md mx-auto">
          Your personalized 35-question assessment is being prepared.
        </p>

        {/* Circular Radar-inspired Spinner */}
        <RadarSpinner />

        {/* Status text */}
        <h2
          className="text-lg sm:text-xl font-bold mb-1.5"
          style={{ color: NAVY }}
        >
          Preparing your assessment...
        </h2>

        {/* Description */}
        <p className="text-sm text-[#6B7280] mb-2">
          Fetching your customized Data Science Expert assessment.
        </p>

        {/* Footer disclaimer */}
        <p className="text-xs text-[#9AA0AC]">
          Powered by Gemini AI · Please don't close this tab.
        </p>
      </div>
    </div>
  )
}

// ─── Error Screen ─────────────────────────────────────────────────────────────

function ErrorScreen({ message, onRetry }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 text-center"
      style={{ backgroundColor: BG_WARM }}
    >
      <div className="bg-white border border-[#E2E2DA] rounded-3xl p-8 md:p-10 shadow-xl shadow-[#253860]/5 max-w-md w-full flex flex-col items-center animate-[fadeInScale_0.25s_ease-out]">
        <img
          src={logoImg}
          alt="PrepVector"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          className="h-9 mb-6 object-contain select-none"
        />

        <div className="w-14 h-14 rounded-2xl bg-[#FBEAE6] border border-[#C2412D]/30 flex items-center justify-center mb-4 text-[#C2412D]">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>

        <h2 className="text-2xl font-bold mb-2" style={{ color: NAVY }}>
          Failed to Load Assessment
        </h2>
        <p className="text-[#6B7280] text-sm max-w-sm mb-7 leading-relaxed">
          {message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="px-7 py-3 text-white font-semibold rounded-xl shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          style={{ background: ORANGE }}
          onMouseEnter={e => e.currentTarget.style.background = ORANGE_HOVER}
          onMouseLeave={e => e.currentTarget.style.background = ORANGE}
        >
          Try Again
        </button>
      </div>
    </div>
  )
}

// ─── Screen 3: Completion / Results Screen ───────────────────────────────────

// ─── Design Tokens & Helpers ──────────────────────────────────────────────────

const DIFFICULTY_WEIGHTS = { Easy: 1, Moderate: 2, Advanced: 4 }
const MAX_WEIGHTED_SCORE = 70

function getTierLabel(finalScore, maxScore) {
  const percentage = maxScore > 0 ? Math.round((finalScore / maxScore) * 100) : 0
  if (percentage >= 75) {
    return { text: 'Excellent Work!', color: '#2F8A57', percentage }
  }
  if (percentage >= 50) {
    return { text: 'Great Effort!', color: '#2563EB', percentage }
  }
  return { text: 'Keep Practicing', color: '#E0662A', percentage }
}

function BackToHomeButton({ onHome }) {
  function handleBackToHome() {
    if (onHome) onHome()
    else window.location.href = '/'
  }

  return (
    <div className="absolute top-6 left-6 md:top-8 md:left-8 z-40">
      <button
        type="button"
        onClick={handleBackToHome}
        className="relative group overflow-hidden inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[#6B7280] font-medium text-sm transition-all duration-300 ease-out hover:-translate-x-1 hover:text-[#253860] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E0662A] focus-visible:ring-offset-2"
        aria-label="Back to home"
      >
        <span
          className="absolute inset-0 bg-[#FDF0E7] border border-[#F3C4A6]/60 rounded-xl -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out pointer-events-none"
          aria-hidden="true"
        />
        <span className="relative z-10 tracking-wide font-medium group-hover:font-semibold transition-colors duration-200">
          &laquo; Back to Home
        </span>
        <div className="relative z-10 w-6 h-6 rounded-md border border-[#E2E2DA] bg-white flex items-center justify-center group-hover:border-[#E0662A]/50 group-hover:shadow-[0_0_8px_rgba(224,102,42,0.25)] transition-all duration-300 shadow-xs">
          <svg
            className="w-3.5 h-3.5 text-[#6B7280] group-hover:text-[#E0662A] transition-colors duration-200"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3z" />
          </svg>
        </div>
      </button>
    </div>
  )
}

// ─── Screen 3: Restored Assessment Completion Screen ─────────────────────────

function AssessmentCompletionScreen({
  finalScore,
  maxScore = MAX_WEIGHTED_SCORE,
  totalCorrect,
  totalQuestions,
  assessmentId,
  user,
  onRetake,
  onHome,
}) {
  const [email, setEmail] = useState(user?.email || '')
  const [emailError, setEmailError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  // Celebration state — 10.5s active emission, graceful particle falloff, unmounts at 15.5s
  const [showConfetti, setShowConfetti] = useState(() => {
    if (typeof window === 'undefined') return false
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return !prefersReduced
  })
  const [recycleConfetti, setRecycleConfetti] = useState(true)
  const [confettiPieces, setConfettiPieces] = useState(160)
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  })

  // Keep window size in sync for confetti canvas
  useEffect(() => {
    function onResize() {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Celebration duration: 10.5s active emission, gradual density taper at 7.5s,
  // existing particles drift down naturally until ~15.5s before unmounting canvas cleanly.
  useEffect(() => {
    if (!showConfetti) return

    // Taper emission density near the end
    const taperId = setTimeout(() => {
      setConfettiPieces(70)
    }, 7500)

    // Stop emission at 10.5s (particles in flight continue downward naturally)
    const stopRecycleId = setTimeout(() => {
      setRecycleConfetti(false)
    }, 10500)

    // Clean unmount once all particles have floated off screen
    const cleanupId = setTimeout(() => {
      setShowConfetti(false)
    }, 15500)

    return () => {
      clearTimeout(taperId)
      clearTimeout(stopRecycleId)
      clearTimeout(cleanupId)
    }
  }, [showConfetti])

  const tier = getTierLabel(finalScore, maxScore)

  function handleBackToHome() {
    if (onHome) onHome()
    else window.location.href = '/'
  }

  async function handleSendReport(e) {
    if (e) e.preventDefault()
    if (isSubmitting || emailSent) return

    const trimEmail = email.trim()
    if (!trimEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimEmail)) {
      setEmailError('Please enter a valid email address.')
      return
    }

    setEmailError('')
    setIsSubmitting(true)

    try {
      const res = await fetch(`${API_BASE}/api/submit-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimEmail,
          assessment_id: assessmentId,
        }),
      })

      if (!res.ok) {
        // Detailed server response logged to console for debugging, but not leaked to candidate
        const errData = await res.json().catch(() => ({}))
        console.error('[submit_email error from backend]', res.status, errData)
        if (res.status === 404) {
          throw new Error('Your report is still being prepared. Please try again in a moment.')
        }
        throw new Error("We couldn't send your report right now. Please try again in a moment.")
      }

      setEmailSent(true)
    } catch (err) {
      console.error('[email delivery failure]', err)
      // User-friendly message without exposing raw SMTP details, ports, or server stack traces
      setEmailError(
        err.message && err.message.includes('still being prepared')
          ? err.message
          : "We couldn't send your report right now. Please try again in a moment."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 md:py-16 overflow-x-hidden select-none"
      style={{ backgroundColor: BG_WARM }}
    >
      {/* Confetti Animation (Tasteful celebration: ~10.5s emission, natural falloff, unmounts at 15.5s) */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          <Confetti
            width={windowSize.width}
            height={windowSize.height}
            recycle={recycleConfetti}
            numberOfPieces={confettiPieces}
            gravity={0.16}
          />
        </div>
      )}

      {/* Top Left Navigation: Back to Home outside the card, matching reference */}
      <BackToHomeButton onHome={onHome} />

      {/* Centered PrepVector Logo above the card (non-navigable: branding only) */}
      <div className="mb-5 flex justify-center">
        <img
          src={logoImg}
          alt="PrepVector"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          className="w-32 sm:w-36 h-auto object-contain select-none"
        />
      </div>

      {/* Restored Assessment Completion Card matching reference */}
      <div className="w-full max-w-[500px] sm:max-w-[520px] bg-white border border-[#E2E2DA] rounded-3xl p-6 sm:p-8 md:p-10 shadow-xl shadow-[#253860]/5 text-center relative animate-[fadeInScale_0.3s_ease-out]">
        {/* Continuous Graceful Party Popper Animation */}
        <div className="text-4xl mb-2 flex items-center justify-center select-none" role="img" aria-label="celebration">
          <span className="inline-block animate-popper-float motion-reduce:animate-none">🎉</span>
        </div>

        {/* Heading */}
        <h1
          className="text-2xl sm:text-3xl md:text-[32px] font-extrabold tracking-tight mb-1.5"
          style={{ color: NAVY }}
        >
          Assessment Complete!
        </h1>

        {/* Performance Tier Label (dynamic recovered colour mapping) */}
        <p
          className="font-semibold text-sm sm:text-base mb-6 transition-colors"
          style={{ color: tier.color }}
        >
          {tier.text}
        </p>

        {/* Two Score Cards Side-by-Side (Refined Glassmorphism & Hover Interaction) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6">
          {/* FINAL SCORE */}
          <div
            tabIndex={0}
            className="relative bg-[#FBFAF7]/80 backdrop-blur-[12px] border border-[#E2E2DA] rounded-2xl p-4 sm:p-5 text-center shadow-[0_2px_8px_-2px_rgba(37,56,96,0.04),inset_0_1px_1.5px_0_rgba(255,255,255,0.9)] transition-all duration-[250ms] ease-out hover:-translate-y-1 hover:border-[#D5D4CB] hover:bg-[#FAF9F5]/95 hover:shadow-[0_8px_20px_-4px_rgba(37,56,96,0.08),inset_0_1px_1.5px_0_rgba(255,255,255,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0662A]/40 focus-visible:-translate-y-1 focus-visible:shadow-[0_8px_20px_-4px_rgba(37,56,96,0.08),inset_0_1px_1.5px_0_rgba(255,255,255,1)] motion-reduce:hover:translate-y-0 motion-reduce:transition-none cursor-default"
          >
            <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-[0.14em] uppercase mb-1.5">
              FINAL SCORE
            </div>
            <div className="text-3xl sm:text-4xl md:text-[42px] font-extrabold leading-none my-1" style={{ color: NAVY }}>
              {finalScore}
              <span className="text-base sm:text-lg font-medium text-[#6B7280]"> / {maxScore}</span>
            </div>
            <div className="text-xs text-[#6B7280] mt-1.5">weighted points</div>
          </div>

          {/* CORRECT ANSWERS */}
          <div
            tabIndex={0}
            className="relative bg-[#FBFAF7]/80 backdrop-blur-[12px] border border-[#E2E2DA] rounded-2xl p-4 sm:p-5 text-center shadow-[0_2px_8px_-2px_rgba(37,56,96,0.04),inset_0_1px_1.5px_0_rgba(255,255,255,0.9)] transition-all duration-[250ms] ease-out hover:-translate-y-1 hover:border-[#D5D4CB] hover:bg-[#FAF9F5]/95 hover:shadow-[0_8px_20px_-4px_rgba(37,56,96,0.08),inset_0_1px_1.5px_0_rgba(255,255,255,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0662A]/40 focus-visible:-translate-y-1 focus-visible:shadow-[0_8px_20px_-4px_rgba(37,56,96,0.08),inset_0_1px_1.5px_0_rgba(255,255,255,1)] motion-reduce:hover:translate-y-0 motion-reduce:transition-none cursor-default"
          >
            <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-[0.14em] uppercase mb-1.5">
              CORRECT ANSWERS
            </div>
            <div className="text-3xl sm:text-4xl md:text-[42px] font-extrabold leading-none my-1" style={{ color: NAVY }}>
              {totalCorrect}
              <span className="text-base sm:text-lg font-medium text-[#6B7280]"> / {totalQuestions}</span>
            </div>
            <div className="text-xs text-[#6B7280] mt-1.5">questions answered correctly</div>
          </div>
        </div>

        {/* Score Progress Bar */}
        <div className="mb-6 text-left">
          <div className="flex justify-between text-xs text-[#6B7280] mb-2 font-medium">
            <span>Your score</span>
            <span className="font-bold" style={{ color: NAVY }}>{tier.percentage}%</span>
          </div>
          <div className="h-2 sm:h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.min(100, Math.max(tier.percentage, 0))}%`,
                background: 'linear-gradient(90deg, #E0662A 0%, #F58A4E 60%, #EBC042 100%)',
              }}
            />
          </div>
        </div>

        {/* Email Delivery Section */}
        {!emailSent ? (
          /* States A, B, D: Before submission / While sending / Failed delivery */
          <div>
            {/* Explanatory Copy */}
            <p className="text-xs sm:text-[13px] text-[#4B5563] sm:text-[#6B7280] leading-relaxed text-center mb-5 max-w-[420px] mx-auto">
              Enter your email below to receive your detailed{' '}
              <span className="text-[#E0662A] font-semibold underline underline-offset-2">
                AI Evaluation Report
              </span>{' '}
              highlighting your technical strengths, blind spots, and personalized learning recommendations.
            </p>

            {/* Email Form */}
            <form onSubmit={handleSendReport} className="space-y-3" noValidate>
              <div>
                <input
                  id="completion-email-input"
                  type="email"
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value)
                    setEmailError('')
                  }}
                  placeholder="you@example.com"
                  disabled={isSubmitting}
                  className={`w-full px-4 py-3 rounded-xl bg-white border text-[#1E2433] placeholder-gray-400 text-sm focus:outline-none transition-all duration-200 ${
                    emailError ? 'border-[#C2412D]' : 'border-[#D1D5DB]'
                  } ${isSubmitting ? 'opacity-70 bg-gray-50/80 cursor-not-allowed' : ''}`}
                  onFocus={e => {
                    if (!emailError) {
                      e.currentTarget.style.borderColor = ORANGE
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(224, 102, 42, 0.18)'
                    }
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = emailError ? '#C2412D' : '#D1D5DB'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
                {emailError && (
                  <p className="text-[#C2412D] text-xs mt-1.5 text-left font-medium pl-1">
                    {emailError}
                  </p>
                )}
              </div>

              {/* State B: Softer, translucent loading appearance while sending */}
              <button
                id="send-detailed-report-btn"
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base text-white transition-all duration-200 flex items-center justify-center gap-2.5 ${
                  isSubmitting
                    ? 'opacity-75 bg-[#E0662A]/80 cursor-not-allowed shadow-none'
                    : 'shadow-md shadow-[#E0662A]/20 hover:scale-[1.01] active:scale-[0.99] cursor-pointer'
                }`}
                style={!isSubmitting ? { background: ORANGE } : undefined}
                onMouseEnter={e => {
                  if (!isSubmitting) e.currentTarget.style.background = ORANGE_HOVER
                }}
                onMouseLeave={e => {
                  if (!isSubmitting) e.currentTarget.style.background = ORANGE
                }}
              >
                {isSubmitting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin flex-shrink-0 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    <span>Sending Report…</span>
                  </>
                ) : (
                  <span>Send My Detailed Report</span>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* State C: Successful Delivery Confirmation (Hides explanatory text, input, and button) */
          <div className="py-2 space-y-3 text-center animate-[fadeInScale_0.25s_ease-out]">
            <div className="w-14 h-14 rounded-2xl bg-[#E6F4EC] border border-[#2F8A57]/30 flex items-center justify-center mx-auto text-[#2F8A57] shadow-xs">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-[#2F8A57] font-bold text-base sm:text-lg">
                Report sent successfully!
              </p>
              <p className="text-[#6B7280] text-xs sm:text-sm mt-1 max-w-[380px] mx-auto leading-relaxed">
                Your personalised report has been sent to your email address. Please check your inbox shortly.
              </p>
            </div>
          </div>
        )}

        {/* Secondary Button: Take Assessment Again */}
        <div className="mt-3">
          <button
            id="retake-assessment-btn"
            type="button"
            onClick={onRetake}
            className="w-full py-3 px-6 rounded-xl font-semibold text-sm sm:text-base bg-white border border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB] hover:border-[#D1D5DB] transition-all duration-200 shadow-xs cursor-pointer"
          >
            Take Assessment Again
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── STATE 2: Dedicated Report Generation Components ──────────────────────────
const REPORT_NAVY = '#14264F'
const REPORT_ORANGE = '#FF8A00'
const REPORT_AMBER = '#F6B84A'
const REPORT_PEACH = '#FFF0DF'
const REPORT_BG_IVORY = '#F9F5F0'

function TimelineStep({
  number,
  title,
  description,
  status, // 'completed' | 'active' | 'upcoming'
  isLast = false,
  lineCompleted = false,
}) {
  return (
    <div className="relative flex items-start gap-4 sm:gap-5">
      {/* Indicator Circle + Vertical Connecting Line */}
      <div className="flex flex-col items-center flex-shrink-0">
        <div
          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm relative transition-all duration-300 ${
            status === 'completed'
              ? 'bg-[#14264F] text-white shadow-sm'
              : status === 'active'
                ? 'bg-white text-[#FF8A00] border-2 border-[#FF8A00] shadow-[0_0_12px_rgba(255,138,0,0.22)]'
                : 'bg-[#FAF8F5] text-[#9CA3AF] border border-[#E8E4DC]'
          }`}
        >
          {status === 'completed' ? (
            <svg className="w-4 h-4 text-white animate-[fadeInScale_0.2s_ease-out]" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <span>{number}</span>
          )}

          {/* Animated active circumferential ring with warm amber-to-orange highlight */}
          {status === 'active' && (
            <svg
              className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] animate-circumference-spin pointer-events-none"
              viewBox="0 0 44 44"
              fill="none"
            >
              <defs>
                <linearGradient id="activeRingGrad" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={REPORT_AMBER} />
                  <stop offset="100%" stopColor={REPORT_ORANGE} />
                </linearGradient>
              </defs>
              <circle
                cx="22"
                cy="22"
                r="19"
                stroke="url(#activeRingGrad)"
                strokeWidth="2.2"
                strokeDasharray="28 75"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>

        {/* Connecting Vertical Line */}
        {!isLast && (
          <div className="w-[2px] h-10 sm:h-12 my-1 bg-[#EBE7DF] relative overflow-hidden">
            <div
              className={`w-full h-full bg-[#14264F] transition-all duration-500 origin-top ${
                lineCompleted ? 'scale-y-100' : 'scale-y-0'
              }`}
            />
          </div>
        )}
      </div>

      {/* Step Content */}
      <div className="flex-1 pt-0.5 sm:pt-1 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4">
        <div>
          <h3
            className={`font-bold text-sm sm:text-base leading-snug transition-colors ${
              status === 'upcoming' ? 'text-[#9AA0AC]' : 'text-[#14264F]'
            }`}
          >
            {title}
          </h3>
          <p
            className={`text-xs sm:text-[13px] leading-relaxed mt-0.5 transition-colors ${
              status === 'upcoming' ? 'text-[#B8BAC2]' : 'text-[#646A78]'
            }`}
          >
            {description}
          </p>
        </div>

        {/* Status Badge */}
        <div className="flex-shrink-0 self-start sm:self-center">
          {status === 'completed' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF2FB] text-[#14264F] text-xs font-semibold border border-[#D2E3F8] shadow-xs">
              <svg className="w-3.5 h-3.5 text-[#14264F]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Completed
            </span>
          )}
          {status === 'active' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0DF] text-[#FF8A00] text-xs font-semibold border border-[#FADECF] shadow-xs">
              <span className="w-2 h-2 rounded-full border-[2px] border-[#FF8A00] animate-pulse" />
              In progress
            </span>
          )}
          {status === 'upcoming' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6F4EE] text-[#6B7280] text-xs font-medium border border-[#E5E1D7]">
              <svg className="w-3.5 h-3.5 text-[#9AA0AC]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 7v5l3 2" />
              </svg>
              Up next
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function DecorativeCornerElements() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0" aria-hidden="true">
      {/* Top-Left Organic Curved Flow */}
      <div className="absolute -top-4 -left-4 w-72 sm:w-96 md:w-[480px] aspect-[500/340] pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 500 340" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="tlGrad1" x1="0" y1="0" x2="380" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F9D0BA" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#FCE8DC" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="tlGrad2" x1="0" y1="0" x2="320" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58A4E" stopOpacity="0.30" />
              <stop offset="50%" stopColor="#FADECF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="tlGrad3" x1="0" y1="0" x2="260" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0662A" stopOpacity="0.20" />
              <stop offset="60%" stopColor="#F8BA98" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 0 L0 300 C110 300 210 210 290 150 C370 90 430 40 490 0 Z"
            fill="url(#tlGrad1)"
          />
          <path
            d="M0 0 L0 210 C90 220 170 150 250 100 C315 60 375 25 430 0 Z"
            fill="url(#tlGrad2)"
          />
          <path
            d="M0 0 L0 130 C75 140 135 95 195 60 C245 30 295 10 340 0 Z"
            fill="url(#tlGrad3)"
          />
        </svg>
      </div>

      {/* Bottom-Right Organic Curved Flow */}
      <div className="absolute -bottom-4 -right-4 w-72 sm:w-96 md:w-[480px] aspect-[500/340] pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 500 340" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="brGrad1" x1="500" y1="340" x2="120" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F9D0BA" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#FCE8DC" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="brGrad2" x1="500" y1="340" x2="180" y2="140" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58A4E" stopOpacity="0.30" />
              <stop offset="50%" stopColor="#FADECF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="brGrad3" x1="500" y1="340" x2="240" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0662A" stopOpacity="0.20" />
              <stop offset="60%" stopColor="#F8BA98" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M500 340 L500 40 C390 40 290 130 210 190 C130 250 70 300 10 340 Z"
            fill="url(#brGrad1)"
          />
          <path
            d="M500 340 L500 130 C410 120 330 190 250 240 C185 280 125 315 70 340 Z"
            fill="url(#brGrad2)"
          />
          <path
            d="M500 340 L500 210 C425 200 365 245 305 280 C255 310 205 330 160 340 Z"
            fill="url(#brGrad3)"
          />
        </svg>
      </div>
    </div>
  )
}

function AnalyticsGraphic() {
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    // Play drawing animation once on initial mount
    const timer = setTimeout(() => setDrawn(true), 60)
    return () => clearTimeout(timer)
  }, [])

  const dataPoints = [
    { cx: 15, cy: 82, delay: 0 },
    { cx: 45, cy: 72, delay: 420 },
    { cx: 70, cy: 82, delay: 820 },
    { cx: 95, cy: 62, delay: 1320 },
    { cx: 120, cy: 44, delay: 1800 },
    { cx: 145, cy: 46, delay: 2220 },
  ]

  return (
    <div className="relative w-full max-w-[280px] sm:max-w-[310px] aspect-[4/3] mx-auto flex items-center justify-center select-none">
      {/* Decorative Warm Orbital Ring with breathing glow */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <svg
          className="w-full h-full animate-orbit-glow"
          viewBox="0 0 320 240"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <ellipse
            cx="160"
            cy="120"
            rx="145"
            ry="48"
            stroke="url(#orbitGradient)"
            strokeWidth="3.5"
            strokeLinecap="round"
            transform="rotate(-22 160 120)"
          />
          <defs>
            <linearGradient id="orbitGradient" x1="0" y1="0" x2="320" y2="240" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.1" />
              <stop offset="40%" stopColor="#F6B84A" stopOpacity="0.88" />
              <stop offset="70%" stopColor="#FF8A00" stopOpacity="0.80" />
              <stop offset="100%" stopColor="#FF8A00" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Decorative Ambient Sparkles */}
      <span className="absolute -top-1 right-6 text-[#FF8A00] text-lg select-none opacity-80 animate-pulse">✦</span>
      <span className="absolute top-1/2 -left-3 text-[#FF8A00] text-sm select-none opacity-70 animate-pulse" style={{ animationDelay: '1.2s' }}>✦</span>

      {/* Background Floating Sheets with subtle ambient floating motion */}
      <div className="absolute w-[195px] sm:w-[215px] h-[155px] bg-[#FFF0DF] border border-[#FADCC7]/70 rounded-2xl shadow-sm rotate-6 translate-x-3 -translate-y-2 pointer-events-none animate-sheet-float" />

      {/* Foreground Main Report Card */}
      <div className="relative z-10 w-[205px] sm:w-[225px] h-[160px] bg-white border border-[#EDE7DE] rounded-2xl shadow-lg shadow-[#14264F]/7 p-3 flex flex-col justify-between overflow-hidden">
        {/* Card Header Strip */}
        <div className="flex items-center gap-1.5 pb-2 border-b border-[#F7F3EB]">
          <div className="w-10 h-2 bg-[#FCD8BE] rounded-full" />
          <div className="w-16 h-1.5 bg-[#F1ECE3] rounded-full" />
        </div>

        {/* Chart Canvas */}
        <div className="relative flex-1 w-full mt-1.5 flex items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 200 110" fill="none">
            <defs>
              <linearGradient id="chartFillGrad" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#F6B84A" stopOpacity="0.0" />
              </linearGradient>
              {/* Synchronized clipPath revealing area gradient in lockstep with the drawn line */}
              <clipPath id="chartAreaClip">
                <rect
                  x="0"
                  y="0"
                  width={drawn ? 200 : 0}
                  height="110"
                  style={{
                    transition: 'width 2.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
                  }}
                />
              </clipPath>
            </defs>

            {/* Faint Grid Lines */}
            <line x1="10" y1="20" x2="190" y2="20" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="10" y1="45" x2="190" y2="45" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="10" y1="70" x2="190" y2="70" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="10" y1="95" x2="190" y2="95" stroke="#EDE6DA" strokeWidth="1" />

            <line x1="55" y1="15" x2="55" y2="95" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="100" y1="15" x2="100" y2="95" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="145" y1="15" x2="145" y2="95" stroke="#F6F3EB" strokeWidth="1" strokeDasharray="3 3" />

            {/* Area Fill beneath Plotted Line — clipped to sync with progressive line draw */}
            <g clipPath="url(#chartAreaClip)">
              <polygon
                points="15,82 45,72 70,82 95,62 120,44 145,46 175,20 175,95 15,95"
                fill="url(#chartFillGrad)"
                className={`transition-opacity duration-1000 ease-out ${drawn ? 'opacity-100' : 'opacity-0'}`}
              />
            </g>

            {/* Stylized Plotted Line with upward rise, dip, recovery, climb, plateau & final peak */}
            <path
              d="M 15 82 L 45 72 L 70 82 L 95 62 L 120 44 L 145 46 L 175 20"
              stroke="#FF8A00"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 200,
                strokeDashoffset: drawn ? 0 : 200,
                transition: 'stroke-dashoffset 2.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
              }}
            />

            {/* Synchronized Anchored Circular Data Points (Scale in-place with subtle glow, NO flying/meteors) */}
            {dataPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.cx}
                cy={pt.cy}
                r="3.2"
                fill="#FF8A00"
                style={{
                  transformOrigin: `${pt.cx}px ${pt.cy}px`,
                  transform: drawn ? 'scale(1)' : 'scale(0)',
                  opacity: drawn ? 1 : 0,
                  filter: drawn ? 'drop-shadow(0 0 2px rgba(255, 138, 0, 0.6))' : 'none',
                  transition: `transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${pt.delay}ms, opacity 0.35s ease-out ${pt.delay}ms`,
                }}
              />
            ))}

            {/* Final Highlighted Peak Data Point with Double-Ring Glow (Synchronized at peak arrival) */}
            <g
              style={{
                transformOrigin: '175px 20px',
                transform: drawn ? 'scale(1)' : 'scale(0)',
                opacity: drawn ? 1 : 0,
                transition: 'transform 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) 2750ms, opacity 0.45s ease-out 2750ms',
              }}
            >
              <circle cx="175" cy="20" r="9" fill="rgba(255, 138, 0, 0.2)" />
              <circle cx="175" cy="20" r="5" fill="#FFFFFF" stroke="#FF8A00" strokeWidth="2" />
              <circle cx="175" cy="20" r="2.5" fill="#FF8A00" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}

function ThreeOrangeBars() {
  const bars = [
    { delay: '0s' },
    { delay: '0.22s' },
    { delay: '0.44s' },
  ]

  return (
    <div className="flex flex-col items-center justify-center" aria-label="Loading report">
      {/* Upper Bars — Fixed Bottom Baseline with Left-to-Right Sequential Expansion Wave */}
      <div className="flex items-end justify-center gap-2.5 h-[44px]">
        {bars.map((bar, i) => (
          <div
            key={i}
            className="w-[11px] h-[40px] rounded-full animate-bar-height-wave"
            style={{
              background: 'linear-gradient(180deg, #FEA34D 0%, #FD881E 50%, #FA7505 100%)',
              boxShadow: 'inset 0 1px 1.5px rgba(255, 255, 255, 0.65), 0 2px 8px rgba(253, 130, 8, 0.20)',
              transformOrigin: 'bottom',
              animationDelay: bar.delay,
            }}
          />
        ))}
      </div>

      {/* Mirrored Reflections — Fixed Top Baseline fading downwards into warm background */}
      <div className="flex items-start justify-center gap-2.5 h-[18px] mt-1 overflow-hidden pointer-events-none">
        {bars.map((bar, i) => (
          <div
            key={i}
            className="w-[11px] h-[18px] rounded-full animate-bar-reflection-wave blur-[0.4px]"
            style={{
              background: 'linear-gradient(180deg, rgba(253, 136, 30, 0.26) 0%, rgba(253, 136, 30, 0) 100%)',
              transformOrigin: 'top',
              animationDelay: bar.delay,
            }}
          />
        ))}
      </div>
    </div>
  )
}

function DedicatedReportGenerationScreen({
  assessmentId,
  user,
  onReportReady,
  onRetake,
}) {
  const [stage, setStage] = useState('received') // 'received' | 'analysing' | 'generating' | 'completed' | 'failed'
  const [errorMsg, setErrorMsg] = useState('')
  const [isRetrying, setIsRetrying] = useState(false)
  const [progress, setProgress] = useState(0)
  const pollTimerRef = useRef(null)
  const isCompletedRef = useRef(false)
  const consecutiveErrorsRef = useRef(0)

  // Stage-synchronised horizontal progress mapping:
  // Evaluating strengths (Step 1 active) -> ~33%
  // Preparing report (Step 2 active) -> ~66%
  // Final completion (Step 3 active) -> 100%
  useEffect(() => {
    const target =
      stage === 'completed'
        ? 100
        : stage === 'generating'
          ? 66
          : stage === 'failed'
            ? progress
            : 33

    const timer = setTimeout(() => {
      setProgress(target)
    }, 100)
    return () => clearTimeout(timer)
  }, [stage]) // Only re-runs when backend stage changes, never on repeated polling responses

  const fetchStatus = useCallback(async () => {
    if (!assessmentId || isCompletedRef.current) return

    try {
      const res = await fetch(`${API_BASE}/api/report-status/${assessmentId}`)
      if (!res.ok) {
        if (res.status === 404) {
          consecutiveErrorsRef.current++
          if (consecutiveErrorsRef.current > 5) {
            setStage('failed')
            setErrorMsg('Assessment job could not be found.')
          }
          return
        }
        throw new Error(`HTTP ${res.status}`)
      }

      consecutiveErrorsRef.current = 0
      const data = await res.json()

      if (data.stage) {
        setStage(data.stage)
      }

      if (data.status === 'completed' || data.stage === 'completed') {
        isCompletedRef.current = true
        if (pollTimerRef.current) clearInterval(pollTimerRef.current)

        // Give candidate 1.2s to visually see all 3 checkmarks complete
        setTimeout(() => {
          onReportReady({
            downloadUrl: data.download_url,
            filename: data.filename,
          })
        }, 1200)
      } else if (data.status === 'failed' || data.stage === 'failed') {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current)
        setStage('failed')
        setErrorMsg(data.error || data.message || 'Report generation failed.')
      }
    } catch (err) {
      console.warn('Report status polling error:', err)
      consecutiveErrorsRef.current++
      if (consecutiveErrorsRef.current > 6) {
        setStage('failed')
        setErrorMsg('Network connection lost while checking report status. Please retry.')
      }
    }
  }, [assessmentId, onReportReady])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }, [])

  useEffect(() => {
    if (!assessmentId) return
    fetchStatus()
    pollTimerRef.current = setInterval(fetchStatus, 1800)
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
    }
  }, [assessmentId, fetchStatus])

  async function handleRetry() {
    if (!assessmentId || isRetrying) return
    setIsRetrying(true)
    setErrorMsg('')
    try {
      const res = await fetch(`${API_BASE}/api/retry-report/${assessmentId}`, {
        method: 'POST',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setStage('received')
      isCompletedRef.current = false
      consecutiveErrorsRef.current = 0
      pollTimerRef.current = setInterval(fetchStatus, 1800)
    } catch (err) {
      setErrorMsg(`Retry failed: ${err.message}`)
    } finally {
      setIsRetrying(false)
    }
  }

  // Determine timeline step statuses
  const step1Status = 'completed' // Responses are logged & acknowledged before reaching this state
  const step2Status =
    stage === 'generating' || stage === 'completed'
      ? 'completed'
      : stage === 'analysing'
        ? 'active'
        : 'upcoming'
  const step3Status =
    stage === 'completed'
      ? 'completed'
      : stage === 'generating'
        ? 'active'
        : 'upcoming'

  const line1Completed = step2Status === 'completed' || step2Status === 'active'
  const line2Completed = step3Status === 'completed' || step3Status === 'active'

  const displaySubMessage =
    stage === 'generating'
      ? 'Bringing your personalised career insights and recommendations together.'
      : stage === 'analysing'
        ? "We're analysing your performance across key skill domains."
        : 'Your personalised report is being generated. This usually takes a short while.'

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 md:p-10 overflow-x-hidden select-none"
      style={{ backgroundColor: REPORT_BG_IVORY }}
    >
      {/* Flowing Organic Corner Elements matching visual reference */}
      <DecorativeCornerElements />

      {/* Top Brand Logo (non-navigable: user remains focused on report generation, reserved dimensions) */}
      <div className="relative z-10 mb-6 flex justify-center h-[60px] sm:h-[65px] md:h-[66px] w-full">
        <img
          src={logoImg}
          alt="PrepVector"
          width="195"
          height="66"
          className="w-44 sm:w-48 md:w-[195px] h-auto object-contain select-none"
          style={{ aspectRatio: '1920 / 648' }}
        />
      </div>

      {/* Main Container Card with smooth entrance transition (700-900ms) */}
      <div className="relative z-10 w-full max-w-[940px] bg-white border border-[#EDE8DF] rounded-3xl md:rounded-[32px] p-6 sm:p-8 md:p-12 shadow-xl shadow-[#14264F]/5 animate-fade-in-scale-slow">
        {/* Card Header */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center px-4 py-1 rounded-full bg-[#FFF0DF] text-[#FF8A00] text-xs font-bold tracking-[0.14em] uppercase mb-3 border border-[#FADECF] shadow-xs">
            REPORT GENERATION
          </div>

          <h1
            className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight"
            style={{ color: REPORT_NAVY }}
          >
            Your report is taking shape!
          </h1>

          {/* Stage-Synchronised Horizontal Progress Bar (Milestones: 33% -> 66% -> 100%) */}
          <div className="flex justify-center my-3" aria-label="Report generation progress">
            <div className="w-28 sm:w-36 md:w-44 h-1.5 rounded-full bg-[#EDE8DE] overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out motion-reduce:transition-none"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #F6B84A 0%, #FF8A00 50%, #FA7505 100%)',
                }}
              />
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#646A78] max-w-xl mx-auto mt-2 leading-relaxed">
            We're analysing your assessment responses to prepare your personalised career evaluation.
          </p>
        </div>

        {/* Normal Processing State */}
        {stage !== 'failed' ? (
          <div>
            {/* Two-Column Grid: Timeline on Left, Illustration on Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-6 sm:pb-8">
              {/* Left Column — 3-Step Timeline (col-span-7) */}
              <div className="lg:col-span-7 space-y-2 sm:space-y-1">
                <TimelineStep
                  number="1"
                  title="Assessment responses received"
                  description="Your responses have been securely processed."
                  status={step1Status}
                  lineCompleted={line1Completed}
                />
                <TimelineStep
                  number="2"
                  title="Evaluating your strengths and knowledge gaps"
                  description="Analysing your performance across key domains..."
                  status={step2Status}
                  lineCompleted={line2Completed}
                />
                <TimelineStep
                  number="3"
                  title="Preparing your personalised career report"
                  description="Generating actionable insights and personalised recommendations."
                  status={step3Status}
                  isLast={true}
                />
              </div>

              {/* Right Column — Stylized Analytics Graphic (col-span-5) with reserved min-height */}
              <div className="lg:col-span-5 flex items-center justify-center min-h-[200px] sm:min-h-[220px]">
                <AnalyticsGraphic />
              </div>
            </div>

            {/* Bottom Message & Three Orange Loading Bars */}
            <div className="pt-6 border-t border-[#F2ECE3] text-center">
              <div className="inline-flex items-center gap-2 mb-1.5">
                <span className="w-5 h-5 rounded-full border border-[#FF8A00] text-[#FF8A00] text-xs font-bold flex items-center justify-center">
                  i
                </span>
                <span className="font-bold text-base sm:text-lg" style={{ color: REPORT_NAVY }}>
                  Please stay with us!
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#646A78] max-w-md mx-auto mb-3 sm:mb-4">
                {displaySubMessage}
              </p>

              {/* Dedicated wrapper with controlled vertical clearance */}
              <div className="pt-2 pb-1">
                <ThreeOrangeBars />
              </div>
            </div>
          </div>
        ) : (
          /* Failure Fallback State */
          <div className="py-6 text-center space-y-4 animate-[fadeInScale_0.25s_ease-out]">
            <div className="w-14 h-14 rounded-2xl bg-[#FBEAE6] border border-[#C2412D]/30 flex items-center justify-center mx-auto text-[#C2412D]">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold" style={{ color: REPORT_NAVY }}>
              Unable to Generate Assessment Report
            </h2>
            <p className="text-sm text-[#646A78] max-w-md mx-auto leading-relaxed">
              {errorMsg || 'We encountered an unexpected issue while generating your report PDF.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRetry}
                disabled={isRetrying}
                className="px-6 py-3 rounded-xl text-white font-semibold text-sm shadow-md transition-all duration-200 hover:scale-[1.02]"
                style={{ background: REPORT_ORANGE }}
              >
                {isRetrying ? 'Retrying Report Generation…' : 'Retry Report Generation'}
              </button>
              <button
                type="button"
                onClick={onRetake}
                className="px-6 py-3 rounded-xl font-semibold text-sm border border-[#EDE8DF] bg-white text-[#14264F] hover:bg-[#FAF8F5]"
              >
                Take Assessment Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Screen 2: Sidebar Component ──────────────────────────────────────────────

function Sidebar({ sections, activeSectionIdx, completedSections, onSectionClick, onHome }) {
  return (
    <aside className="hidden lg:flex flex-col w-[280px] bg-white border-r border-[#ECECE5] min-h-screen pt-6 pb-8 px-4 flex-shrink-0">
      {/* Brand Logo (non-navigable: branding only, increased to match Mam's reference) */}
      <div className="px-2 mb-7">
        <img
          src={logoImg}
          alt="PrepVector"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          className="h-10 w-auto object-contain select-none"
        />
      </div>

      {/* Sections Header */}
      <div className="mb-3 px-2.5">
        <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-[0.14em]">
          SECTIONS
        </span>
      </div>

      {/* Section List */}
      <nav className="flex flex-col gap-1.5" role="navigation" aria-label="Assessment sections">
        {sections.map((section, idx) => {
          const isCompleted = completedSections.has(idx)
          const isActive = idx === activeSectionIdx
          const isLocked = idx > 0 && !completedSections.has(idx - 1)

          return (
            <button
              key={idx}
              type="button"
              onClick={() => !isLocked && onSectionClick(idx)}
              disabled={isLocked}
              className={`
                flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-all duration-150 w-full text-[15px]
                ${isActive
                  ? 'bg-[#FDF0E7] border border-[rgba(224,102,42,0.45)] text-[#253860] font-semibold shadow-xs'
                  : isCompleted
                    ? 'text-[#2F8A57] font-medium hover:bg-[#FBFAF7] border border-transparent'
                    : isLocked
                      ? 'text-[#9AA0AC] font-medium cursor-not-allowed border border-transparent'
                      : 'text-[#9AA0AC] font-medium hover:bg-[#FBFAF7] hover:text-[#1E2433] border border-transparent'
                }
              `}
            >
              {/* Status indicator icon / dot */}
              <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                {isCompleted ? (
                  /* Green outlined circular checkmark matching Mam's reference */
                  <svg className="w-5 h-5 text-[#2F8A57]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="10" cy="10" r="8.5" />
                    <path d="M6.3 10.2l2.5 2.5 5-5.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : isLocked ? (
                  /* Muted grey lock icon matching Mam's reference */
                  <svg className="w-[18px] h-[18px] text-[#9AA0AC]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="9" width="12" height="8.5" rx="2" />
                    <path d="M6.8 9V6.5a3.2 3.2 0 016.4 0V9" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="10" cy="13.2" r="0.9" fill="currentColor" />
                  </svg>
                ) : isActive ? (
                  /* Orange dot for active section */
                  <span className="w-2 h-2 rounded-full bg-[#E0662A]" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-[#DCDBD3]" />
                )}
              </span>

              {/* Section name */}
              <span className="truncate leading-tight">{section.section_name}</span>

              {/* Active right bar pill indicator */}
              {isActive && (
                <span className="ml-auto flex-shrink-0 w-1 h-5 rounded-full bg-[#E0662A]" />
              )}
            </button>
          )
        })}
      </nav>

      {/* Overall progress pinned to bottom */}
      <div className="mt-auto pt-6 border-t border-[#ECECE5]">
        <div className="flex justify-between items-center text-xs text-[#6B7280] mb-2 font-medium">
          <span className="text-[13px] text-[#6B7280] font-medium">Overall Progress</span>
          <span className="text-[13px] font-bold" style={{ color: NAVY }}>
            {completedSections.size} / {sections.length}
          </span>
        </div>
        <div className="h-1.5 bg-[#E9E8E1] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${(completedSections.size / sections.length) * 100}%`,
              background: 'linear-gradient(90deg, #EBC042 0%, #E38A35 55%, #D2582A 100%)',
            }}
          />
        </div>
      </div>
    </aside>
  )
}

// ─── Mobile section progress bar ─────────────────────────────────────────────

function MobileProgressBar({ sections, activeSectionIdx, completedSections }) {
  return (
    <div className="lg:hidden flex items-center gap-2 px-4 py-3 bg-white border-b border-[#ECECE5] overflow-x-auto">
      {sections.map((s, idx) => {
        const isCompleted = completedSections.has(idx)
        const isActive = idx === activeSectionIdx
        return (
          <div key={idx} className="flex flex-col items-center gap-1 flex-shrink-0">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                isCompleted
                  ? 'bg-[#E6F4EC] text-[#2F8A57] border border-[#2F8A57]/30'
                  : isActive
                    ? 'bg-[#E0662A] text-white shadow-xs'
                    : 'bg-[#F0EFEA] text-[#9AA0AC]'
              }`}
            >
              {isCompleted ? (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                idx + 1
              )}
            </div>
            <span
              className={`text-[10px] font-medium text-center max-w-[56px] truncate leading-tight ${
                isActive ? 'text-[#E0662A] font-bold' : isCompleted ? 'text-[#2F8A57]' : 'text-[#9AA0AC]'
              }`}
            >
              {s.section_name.split(' ')[0]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Markdown Component Renderers (PrepVector Light Theme) ───────────────────

const markdownComponents = {
  // Fenced code blocks
  pre({ children }) {
    return (
      <pre className="my-3 max-w-full bg-[#FBFAF7] border border-[#E2E2DA] border-l-[3px] border-l-[#E0662A] rounded-xl p-4 text-sm font-mono text-[#253860] overflow-x-auto whitespace-pre leading-relaxed shadow-xs select-none">
        {children}
      </pre>
    )
  },
  // Inline code
  code({ inline, children }) {
    if (inline) {
      return (
        <code className="bg-[#FDF0E7] text-[#B4501A] font-mono text-[0.88em] px-1.5 py-0.5 rounded border border-[#E0662A]/20 select-none">
          {children}
        </code>
      )
    }
    return <code className="font-mono text-[#B4501A] select-none">{children}</code>
  },
  // Bold
  strong({ children }) {
    return <strong className="font-bold text-[#253860]">{children}</strong>
  },
  // Paragraphs
  p({ children }) {
    return <p className="mb-2.5 last:mb-0 leading-relaxed text-[#253860]">{children}</p>
  },
  // Unordered lists
  ul({ children }) {
    return <ul className="list-disc list-inside mb-2.5 space-y-1 text-[#1E2433]">{children}</ul>
  },
  // Ordered lists
  ol({ children }) {
    return <ol className="list-decimal list-inside mb-2.5 space-y-1 text-[#1E2433]">{children}</ol>
  },
  li({ children }) {
    return <li className="leading-relaxed">{children}</li>
  },
  // Tables (DataFrames)
  table({ children }) {
    return (
      <div className="overflow-x-auto my-4 border border-[#E2E2DA] rounded-xl shadow-xs">
        <table className="w-full text-left border-collapse text-sm bg-white">{children}</table>
      </div>
    )
  },
  thead({ children }) {
    return <thead className="bg-[#FBFAF7] border-b border-[#E2E2DA]">{children}</thead>
  },
  th({ children }) {
    return <th className="border-r border-[#E2E2DA] last:border-r-0 px-3.5 py-2 font-semibold text-[#253860]">{children}</th>
  },
  td({ children }) {
    return <td className="border-t border-r border-[#E2E2DA] last:border-r-0 px-3.5 py-2 text-[#1E2433]">{children}</td>
  },
}

const optionMarkdownComponents = {
  code({ inline, children }) {
    if (inline) {
      return (
        <code className="bg-[#FDF0E7] text-[#B4501A] font-mono text-[0.88em] px-1.5 py-0.5 rounded border border-[#E0662A]/20 select-none">
          {children}
        </code>
      )
    }
    return <code className="font-mono text-[#B4501A] select-none">{children}</code>
  },
  strong({ children }) {
    return <strong className="font-bold">{children}</strong>
  },
  p({ children }) {
    return <span>{children}</span>
  },
  table({ children }) {
    return (
      <div className="w-full mt-2 mb-1 overflow-x-auto border border-[#E2E2DA] rounded-lg">
        <table className="w-full text-left border-collapse text-xs bg-white">{children}</table>
      </div>
    )
  },
  thead({ children }) {
    return <thead className="bg-[#FBFAF7] border-b border-[#E2E2DA]">{children}</thead>
  },
  th({ children }) {
    return <th className="border-r border-[#E2E2DA] last:border-r-0 px-2.5 py-1.5 font-semibold text-[#253860]">{children}</th>
  },
  td({ children }) {
    return <td className="border-t border-r border-[#E2E2DA] last:border-r-0 px-2.5 py-1.5 text-[#1E2433]">{children}</td>
  },
}

// ─── Screen 2: Question Card Component ────────────────────────────────────────

function QuestionCard({
  section,
  questionIdx,
  selectedOption,
  onSelectOption,
  onNext,
  onSkip,
  onSubmit,
  isLastQuestion,
  isLastSection,
  sectionProgress,
}) {
  const question = section.questions[questionIdx]
  const isSubmitBtn = isLastQuestion && isLastSection
  const canProceed = selectedOption !== null

  // Difficulty badge colors matching Ma'am's reference
  const difficultyBadge = {
    Easy: 'bg-[#E6F4EC] text-[#2F8A57] border-[#2F8A57]/30',
    Moderate: 'bg-[#FBF3D9] text-[#9A7104] border-[#EBC042]/50',
    Advanced: 'bg-[#FBEAE6] text-[#C2412D] border-[#C2412D]/30',
  }[question.difficulty] || 'bg-gray-100 text-[#6B7280] border-gray-200'

  const points = question.difficulty === 'Easy' ? 1 : question.difficulty === 'Moderate' ? 2 : 4
  const pointLabel = points === 1 ? 'Point' : 'Points'

  return (
    <div className="bg-white border border-[#E2E2DA] rounded-3xl p-6 md:p-10 shadow-sm flex flex-col h-full select-none">
      {/* Section meta header */}
      <div className="mb-5 flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-[#ECECE5]">
        <div>
          <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-[0.14em] mb-1.5">
            {section.section_name}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[15px] font-semibold" style={{ color: NAVY }}>
              Question {sectionProgress.current} of {sectionProgress.total}
            </span>
            <span className={`text-[13px] font-semibold px-2.5 py-0.5 rounded-full border ${difficultyBadge}`}>
              {question.difficulty}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-[#1E2433] border border-[#E2E2DA] shadow-xs">
              <span className="text-[#EBC042]">★</span>
              {points} {pointLabel}
            </span>
          </div>
        </div>

        {/* Mini progress dots */}
        <div className="flex gap-1.5" aria-hidden="true">
          {section.questions.map((_, i) => (
            <span
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i < questionIdx
                  ? 'bg-[#E0662A]/40'
                  : i === questionIdx
                    ? 'bg-[#E0662A]'
                    : 'bg-[#DCDBD3]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Question text */}
      <div className="mb-6 flex-1 min-w-0 max-w-full">
        <div className="text-base sm:text-[17px] md:text-[19px] lg:text-[20px] font-medium leading-[1.65] prose-question" style={{ color: NAVY }}>
          <ReactMarkdown
            components={markdownComponents}
            rehypePlugins={[rehypeKatex]}
            remarkPlugins={[remarkMath, remarkGfm]}
          >
            {question.text}
          </ReactMarkdown>
        </div>
      </div>

      {/* Reference image if present */}
      {question.image_path && (
        <div className="flex justify-center mb-6">
          <img
            src={`/images/${question.image_path}`}
            alt="Reference visualization for question"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            className="mt-2 max-w-full h-auto max-h-80 object-contain rounded-xl border border-[#E2E2DA] shadow-sm select-none"
          />
        </div>
      )}

      {/* Options */}
      <div className="space-y-3 mb-8" role="radiogroup" aria-label="Answer options">
        {question.options.map((option, i) => {
          const isSelected = selectedOption === option
          const letters = ['A', 'B', 'C', 'D']
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectOption(option)}
              className={`
                w-full flex items-start gap-3.5 px-4 py-3.5 rounded-xl border text-left
                transition-all duration-150 group cursor-pointer
                ${isSelected
                  ? 'border-2 border-[#E0662A] bg-[#FDF0E7] shadow-xs'
                  : 'border border-[#E2E2DA] bg-white hover:bg-[#FBFAF7] hover:border-[#CFCFC6]'
                }
              `}
            >
              {/* Option letter badge */}
              <span
                className={`
                  flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold mt-0.5
                  transition-colors duration-150
                  ${isSelected
                    ? 'bg-[#E0662A] text-white'
                    : 'bg-[#F0EFEA] text-[#6B7280] group-hover:bg-[#E5E4DE] group-hover:text-[#1E2433]'
                  }
                `}
              >
                {letters[i]}
              </span>

              {/* Option text */}
              <span
                className={`text-sm leading-relaxed flex-1 ${
                  isSelected ? 'text-[#253860] font-medium' : 'text-[#1E2433]'
                } option-markdown`}
              >
                <ReactMarkdown
                  components={optionMarkdownComponents}
                  rehypePlugins={[rehypeKatex]}
                  remarkPlugins={[remarkMath, remarkGfm]}
                >
                  {option}
                </ReactMarkdown>
              </span>

              {/* Checkmark icon when selected — Solid orange circle with central white checkmark */}
              {isSelected && (
                <span className="ml-auto flex-shrink-0 mt-0.5 text-[#E0662A]" aria-hidden="true">
                  <svg className="w-5 h-5" viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="9" fill="currentColor" />
                    <path
                      d="M6.2 10.2l2.5 2.4 5-5"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Action footer */}
      <div className="flex items-center justify-between pt-4 border-t border-[#ECECE5]">
        {/* Skip action */}
        {!isSubmitBtn ? (
          <button
            type="button"
            onClick={onSkip}
            className="text-[#6B7280] hover:text-[#253860] text-sm font-medium transition-colors focus:outline-none"
          >
            Skip
          </button>
        ) : (
          <span />
        )}

        {/* Primary navigation action — Refined shape (52–54px height, 13px border radius, balanced padding) */}
        {isSubmitBtn ? (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canProceed}
            className={`
              inline-flex items-center justify-center gap-2.5 px-7 min-h-[52px] h-[52px] rounded-[13px] font-bold text-sm sm:text-[15px]
              transition-all duration-200
              ${canProceed
                ? 'text-white shadow-lg shadow-[#E0662A]/25 hover:scale-[1.02] active:scale-[0.98]'
                : 'bg-[#ECEBE5] text-[#A3A8B2] cursor-not-allowed'
              }
            `}
            style={canProceed ? { background: ORANGE } : undefined}
            onMouseEnter={e => {
              if (canProceed) e.currentTarget.style.background = ORANGE_HOVER
            }}
            onMouseLeave={e => {
              if (canProceed) e.currentTarget.style.background = ORANGE
            }}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <span>Submit Assessment</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            disabled={!canProceed}
            className={`
              inline-flex items-center justify-center gap-2.5 px-7 min-h-[52px] h-[52px] rounded-[13px] font-semibold text-sm sm:text-[15px]
              transition-all duration-200
              ${canProceed
                ? 'text-white shadow-md shadow-[#E0662A]/20 hover:scale-[1.02] active:scale-[0.98]'
                : 'bg-[#ECEBE5] text-[#A3A8B2] cursor-not-allowed'
              }
            `}
            style={canProceed ? { background: ORANGE } : undefined}
            onMouseEnter={e => {
              if (canProceed) e.currentTarget.style.background = ORANGE_HOVER
            }}
            onMouseLeave={e => {
              if (canProceed) e.currentTarget.style.background = ORANGE
            }}
          >
            <span>{isLastQuestion ? 'Next Section' : 'Next Question'}</span>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Main QuizComponent ───────────────────────────────────────────────────────

export default function QuizComponent({ user, onHome }) {
  // Fetch state
  const [quizData, setQuizData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [dots, setDots] = useState('.')

  // Quiz navigation state
  const [activeSectionIdx, setActiveSectionIdx] = useState(0)
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0)
  const [selectedOption, setSelectedOption] = useState(null)
  const [completedSections, setCompletedSections] = useState(new Set())

  // Completion state
  const [quizState, setQuizState] = useState('in_progress') // 'in_progress' | 'report_generation' | 'assessment_complete'
  const [isComplete, setIsComplete] = useState(false)
  const [finalScore, setFinalScore] = useState(0)
  const [totalCorrect, setTotalCorrect] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [reportStatus, setReportStatus] = useState('loading')
  const [assessmentId, setAssessmentId] = useState(null)

  // Track all answers
  const answersRef = useRef({})
  const fetchIdRef = useRef(0)

  // ── Animated ellipsis ──────────────────────────────────────────────
  useEffect(() => {
    if (!loading) return
    const id = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 500)
    return () => clearInterval(id)
  }, [loading])

  // ── Fetch quiz data ────────────────────────────────────────────────
  async function fetchQuiz() {
    const currentId = ++fetchIdRef.current
    setLoading(true)
    setFetchError(null)
    setQuizData(null)
    setActiveSectionIdx(0)
    setActiveQuestionIdx(0)
    setSelectedOption(null)
    setCompletedSections(new Set())
    setQuizState('in_progress')
    setIsComplete(false)
    setFinalScore(0)
    setTotalCorrect(0)
    setTotalQuestions(0)
    setDownloadUrl(null)
    setReportStatus('loading')
    setAssessmentId(null)
    answersRef.current = {}

    try {
      // Minimum loading screen display duration of ~2.2 seconds for smooth branded transition
      const minDelayPromise = new Promise(resolve => setTimeout(resolve, 2200))

      // Start assessment generation request immediately
      const apiPromise = fetch(`${API_BASE}/api/generate-quiz`, {
        method: 'POST',
      }).then(async res => {
        if (!res.ok) throw new Error(`Server responded with status ${res.status}: ${res.statusText}`)
        return res.json()
      })

      // Ensure both the API response is ready and the minimum display duration has elapsed
      const [data] = await Promise.all([apiPromise, minDelayPromise])

      if (currentId !== fetchIdRef.current) return

      if (!data.sections || data.sections.length === 0) {
        throw new Error('The server returned an empty quiz. Please try again.')
      }
      setQuizData(data)
    } catch (err) {
      if (currentId !== fetchIdRef.current) return
      setFetchError(err.message || 'An unknown error occurred while fetching the assessment.')
    } finally {
      if (currentId === fetchIdRef.current) setLoading(false)
    }
  }

  useEffect(() => { fetchQuiz() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Event handlers ─────────────────────────────────────────────────

  function handleSelectOption(option) {
    setSelectedOption(option)
  }

  function goToQuestion(newSectionIdx, newQuestionIdx, saveAnswer = true) {
    if (!quizData) return

    if (saveAnswer && selectedOption !== null) {
      const section = quizData.sections[activeSectionIdx]
      const question = section.questions[activeQuestionIdx]
      answersRef.current[`${activeSectionIdx}-${activeQuestionIdx}`] = {
        section_name: section.section_name,
        question_text: question.text,
        user_answer: selectedOption,
        correct_answer: question.correct_answer,
        difficulty: question.difficulty,
        explanation: question.explanation,
      }
    }

    setActiveSectionIdx(newSectionIdx)
    setActiveQuestionIdx(newQuestionIdx)

    const saved = answersRef.current[`${newSectionIdx}-${newQuestionIdx}`]
    setSelectedOption(saved ? saved.user_answer : null)
  }

  function handleNext() {
    if (!quizData || selectedOption === null) return

    const section = quizData.sections[activeSectionIdx]
    const isLastQuestion = activeQuestionIdx === section.questions.length - 1

    if (isLastQuestion) {
      setCompletedSections(prev => new Set([...prev, activeSectionIdx]))
      goToQuestion(activeSectionIdx + 1, 0, true)
    } else {
      goToQuestion(activeSectionIdx, activeQuestionIdx + 1, true)
    }
  }

  function handleSkip() {
    if (!quizData) return

    const section = quizData.sections[activeSectionIdx]
    const isLastQuestion = activeQuestionIdx === section.questions.length - 1

    if (isLastQuestion) {
      setCompletedSections(prev => new Set([...prev, activeSectionIdx]))
      goToQuestion(activeSectionIdx + 1, 0, false)
    } else {
      goToQuestion(activeSectionIdx, activeQuestionIdx + 1, false)
    }
  }

  function handleSubmit() {
    if (!quizData || selectedOption === null) return

    const section = quizData.sections[activeSectionIdx]
    const question = section.questions[activeQuestionIdx]

    answersRef.current[`${activeSectionIdx}-${activeQuestionIdx}`] = {
      section_name: section.section_name,
      question_text: question.text,
      user_answer: selectedOption,
      correct_answer: question.correct_answer,
      difficulty: question.difficulty,
      explanation: question.explanation,
    }

    setCompletedSections(prev => new Set([...prev, activeSectionIdx]))

    let totalQuestionsCount = 0
    let correctCount = 0
    let weighted = 0
    const wrongAnswers = []
    const sectionScores = {}

    quizData.sections.forEach((sec, sIdx) => {
      let sectionCorrect = 0

      sec.questions.forEach((q, qIdx) => {
        totalQuestionsCount++
        const recorded = answersRef.current[`${sIdx}-${qIdx}`]

        if (recorded && recorded.user_answer === q.correct_answer) {
          correctCount++
          weighted += (DIFFICULTY_WEIGHTS[q.difficulty] ?? 1)
          sectionCorrect++
        } else {
          wrongAnswers.push({
            section_name:   sec.section_name,
            question_text:  q.text,
            user_answer:    recorded ? recorded.user_answer : '',
            correct_answer: q.correct_answer,
            difficulty:     q.difficulty,
            explanation:    q.explanation,
          })
        }
      })

      sectionScores[sec.section_name] = sectionCorrect
    })

    setFinalScore(weighted)
    setTotalCorrect(correctCount)
    setTotalQuestions(totalQuestionsCount)
    setIsComplete(false)
    setQuizState('report_generation') // Transition directly to Dedicated Report Generation Page
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }

    // Immediate non-blocking submission to backend
    fetch(`${API_BASE}/api/submit-answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:            user?.name  || 'Anonymous',
        email:           user?.email || '',
        score:           weighted,
        total_questions: totalQuestionsCount,
        wrong_answers:   wrongAnswers,
        section_scores:  sectionScores,
      }),
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => {
        if (data.assessment_id) {
          setAssessmentId(data.assessment_id)
        }
        if (data.download_url) {
          setDownloadUrl(data.download_url)
        }
      })
      .catch(err => {
        console.warn('Report submission error:', err)
      })
  }

  function handleSectionClick(idx) {
    goToQuestion(idx, 0, true)
  }

  // ── Render states ──────────────────────────────────────────────────

  if (loading) {
    return <LoadingScreen user={user} />
  }

  if (fetchError) {
    return <ErrorScreen message={fetchError} onRetry={fetchQuiz} />
  }

  if (!quizData) return null

  // ── 1. Dedicated Report Generation Screen (Displayed Immediately on Submit) ──
  if (quizState === 'report_generation') {
    return (
      <DedicatedReportGenerationScreen
        assessmentId={assessmentId}
        user={user}
        onReportReady={({ downloadUrl: readyUrl }) => {
          if (readyUrl) setDownloadUrl(readyUrl)
          setIsComplete(true)
          setQuizState('assessment_complete')
        }}
        onRetake={fetchQuiz}
      />
    )
  }

  // ── 2. Restored Assessment Completion Screen (Displayed after PDF Generation) ──
  if (quizState === 'assessment_complete' || isComplete) {
    return (
      <AssessmentCompletionScreen
        finalScore={finalScore}
        maxScore={MAX_WEIGHTED_SCORE}
        totalCorrect={totalCorrect}
        totalQuestions={totalQuestions}
        assessmentId={assessmentId}
        user={user}
        onRetake={fetchQuiz}
        onHome={onHome}
      />
    )
  }

  const sections = quizData.sections
  const activeSection = sections[activeSectionIdx]
  const isLastSection = activeSectionIdx === sections.length - 1
  const isLastQuestion = activeQuestionIdx === activeSection.questions.length - 1

  return (
    <div
      className="flex min-h-screen select-none"
      style={{
        backgroundColor: BG_WARM,
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
        userSelect: 'none',
      }}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
    >
      {/* Desktop Sidebar */}
      <Sidebar
        sections={sections}
        activeSectionIdx={activeSectionIdx}
        completedSections={completedSections}
        onSectionClick={handleSectionClick}
        onHome={onHome}
      />

      {/* Main assessment area */}
      <div className="flex flex-col flex-1 min-h-screen min-w-0">
        {/* Mobile top bar */}
        <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-[#ECECE5] lg:hidden">
          <img
            src={logoImg}
            alt="PrepVector"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            className="h-6 object-contain select-none"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6B7280]">
              Hi, <b className="font-semibold" style={{ color: NAVY }}>{user?.name || 'Guest'}</b>
            </span>
            <div
              className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-xs"
              style={{ background: ORANGE }}
            >
              {user?.name?.charAt(0).toUpperCase() || '?'}
            </div>
          </div>
        </header>

        {/* Desktop top bar matching Ma'am's reference */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 bg-white border-b border-[#ECECE5] min-h-[70px]">
          <div>
            <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-[0.14em]">
              {activeSection.section_name}
            </span>
            <p className="text-[15px] font-semibold mt-0.5" style={{ color: NAVY }}>
              Q{activeQuestionIdx + 1} of {activeSection.questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[15px] text-[#6B7280]">
              Hi, <b className="font-semibold" style={{ color: NAVY }}>{user?.name || 'Guest'}</b>
            </span>
            <div
              className="w-[34px] h-[34px] rounded-full text-white text-[14px] font-bold flex items-center justify-center shadow-xs"
              style={{ background: ORANGE }}
            >
              {user?.name?.charAt(0).toUpperCase() || '?'}
            </div>
          </div>
        </header>

        {/* Mobile section progress */}
        <MobileProgressBar
          sections={sections}
          activeSectionIdx={activeSectionIdx}
          completedSections={completedSections}
        />

        {/* Question Stage */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-10 lg:px-12 py-8 max-w-3xl w-full mx-auto">
          <QuestionCard
            key={`${activeSectionIdx}-${activeQuestionIdx}`}
            section={activeSection}
            questionIdx={activeQuestionIdx}
            selectedOption={selectedOption}
            onSelectOption={handleSelectOption}
            onNext={handleNext}
            onSkip={handleSkip}
            onSubmit={handleSubmit}
            isLastQuestion={isLastQuestion}
            isLastSection={isLastSection}
            sectionProgress={{
              current: activeQuestionIdx + 1,
              total: activeSection.questions.length,
            }}
          />
        </main>
      </div>
    </div>
  )
}
