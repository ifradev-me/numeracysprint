import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext'
import Navbar from '../components/Navbar'
import { diagnosticQuestions as defaultQuestions, calculateLevel } from '../data/diagnosticQuestions'
import {
  Stethoscope,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Sparkle,
  Trophy,
  BookOpenText,
  House,
  Target,
  CheckFat,
  Lightning,
  Check,
  Clock,
  Lightbulb,
  Fire,
  ArrowsClockwise,
  GraduationCap,
  Star,
  ListNumbers,
  Compass,
  Timer,
  Play,
  Warning,
} from '@phosphor-icons/react'

const STORAGE_KEY = 'numeracy_custom_diagnostic'
const SECS_PER_QUESTION = 60 // 1 menit per soal

function loadTryoutQuestions() {
  try {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (custom.length > 0) return custom
  } catch (_) {}
  return defaultQuestions
}

function formatTime(secs) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function DiagnosticPage() {
  const [phase, setPhase] = useState('intro') // 'intro' | 'running' | 'result'
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  // Per-question timer (counts down from SECS_PER_QUESTION)
  const [questionSecsLeft, setQuestionSecsLeft] = useState(SECS_PER_QUESTION)
  // Total timer (counts down from total questions × SECS_PER_QUESTION)
  const [totalSecsLeft, setTotalSecsLeft] = useState(0)

  const questionTimerRef = useRef(null)
  const totalTimerRef = useRef(null)

  const { user, saveDiagnosticResult } = useUser()
  const navigate = useNavigate()

  // ---------------------------------------------------------------------------
  // Timer helpers
  // ---------------------------------------------------------------------------
  const stopTimers = useCallback(() => {
    clearInterval(questionTimerRef.current)
    clearInterval(totalTimerRef.current)
  }, [])

  // ---------------------------------------------------------------------------
  // Auto-advance when per-question timer hits 0
  // ---------------------------------------------------------------------------
  const goNextQuestion = useCallback((qs, curIdx, ans) => {
    if (curIdx < qs.length - 1) {
      setCurrentIndex(curIdx + 1)
      setQuestionSecsLeft(SECS_PER_QUESTION)
    } else {
      // Last question — submit
      submitAnswers(qs, ans)
    }
  }, []) // eslint-disable-line

  // ---------------------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------------------
  const submitAnswers = useCallback(async (qs, ans) => {
    stopTimers()
    let correct = 0
    qs.forEach((q) => {
      const chosen = ans[q.id]
      const correctOption = q.options?.find((o) => o.correct)
      if (chosen && correctOption && chosen === correctOption.label) correct++
    })
    const total = qs.length
    const score = Math.round((correct / total) * 100)
    const levelInfo = calculateLevel(score)
    const data = { score, correct, total, levelInfo }
    setResult(data)
    await saveDiagnosticResult(data)
    setPhase('result')
  }, [stopTimers, saveDiagnosticResult])

  // ---------------------------------------------------------------------------
  // Start tryout
  // ---------------------------------------------------------------------------
  const startTryout = () => {
    const qs = loadTryoutQuestions()
    setQuestions(qs)
    setAnswers({})
    setCurrentIndex(0)
    setQuestionSecsLeft(SECS_PER_QUESTION)
    setTotalSecsLeft(qs.length * SECS_PER_QUESTION)
    setPhase('running')
  }

  // ---------------------------------------------------------------------------
  // Run timers while phase === 'running'
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'running') return

    // Per-question countdown
    questionTimerRef.current = setInterval(() => {
      setQuestionSecsLeft((prev) => {
        if (prev <= 1) {
          // Will trigger auto-advance in a separate effect to access latest state
          return 0
        }
        return prev - 1
      })
    }, 1000)

    // Total countdown
    totalTimerRef.current = setInterval(() => {
      setTotalSecsLeft((prev) => {
        if (prev <= 1) {
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return stopTimers
  }, [phase, stopTimers])

  // Per-question = 0 → auto-advance
  useEffect(() => {
    if (phase !== 'running') return
    if (questionSecsLeft === 0) {
      setAnswers((currentAnswers) => {
        setQuestions((currentQs) => {
          setCurrentIndex((curIdx) => {
            goNextQuestion(currentQs, curIdx, currentAnswers)
            return curIdx
          })
          return currentQs
        })
        return currentAnswers
      })
    }
  }, [questionSecsLeft, phase, goNextQuestion])

  // Total = 0 → force submit
  useEffect(() => {
    if (phase !== 'running') return
    if (totalSecsLeft === 0) {
      setAnswers((currentAnswers) => {
        setQuestions((currentQs) => {
          submitAnswers(currentQs, currentAnswers)
          return currentQs
        })
        return currentAnswers
      })
    }
  }, [totalSecsLeft, phase, submitAnswers])

  // ---------------------------------------------------------------------------
  // Cleanup on unmount
  // ---------------------------------------------------------------------------
  useEffect(() => stopTimers, [stopTimers])

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const handleSelect = (label) => {
    const q = questions[currentIndex]
    if (!q) return
    setAnswers((prev) => ({ ...prev, [q.id]: label }))
  }

  const handleManualSubmit = () => {
    submitAnswers(questions, answers)
  }

  const handleRetake = () => {
    stopTimers()
    setResult(null)
    setAnswers({})
    setCurrentIndex(0)
    setPhase('intro')
  }

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id])
  const question = questions[currentIndex]
  const total = questions.length

  // Question-timer color: green → yellow → red
  const questionTimerColor =
    questionSecsLeft > 30
      ? 'text-emerald-300'
      : questionSecsLeft > 10
      ? 'text-yellow-300'
      : 'text-pink-300 animate-pulse'

  const totalTimerColor =
    totalSecsLeft > 60
      ? 'text-white/90'
      : totalSecsLeft > 30
      ? 'text-yellow-300'
      : 'text-pink-300 animate-pulse'

  // ===========================================================================
  // INTRO SCREEN
  // ===========================================================================
  if (phase === 'intro') {
    const qs = loadTryoutQuestions()
    const totalMins = qs.length
    return (
      <div className="min-h-screen bg-white pb-28">
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 pt-6 sm:pt-10">

          {/* Desktop Status Bar */}
          <div className="hidden lg:grid grid-cols-3 gap-3.5 mb-6 p-2 rounded-3xl bg-white border-2 border-turquoise/25 shadow-soft">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-turquoise-surface/80 to-white border border-turquoise/15">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft shrink-0">
                <ListNumbers size={20} weight="bold" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Total Soal</p>
                <p className="text-xs font-black text-turquoise-deep">{qs.length} Soal Pilihan Ganda</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-light/60 to-white border border-pink-soft/20 animate-pink-breathe">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-soft to-pink-hover text-white flex items-center justify-center shadow-pink shrink-0">
                <Clock size={20} weight="fill" />
              </div>
              <div>
                <p className="text-[10px] text-pink-hover font-black uppercase tracking-wider">Waktu Per Soal</p>
                <p className="text-xs font-black text-gray-900">1 Menit / Soal</p>
              </div>
            </div>
            <div className="shimmer-card flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-turquoise-surface/60 via-white to-turquoise-surface/40 border border-turquoise/15">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft shrink-0">
                <Timer size={20} weight="bold" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Total Waktu</p>
                <p className="text-xs font-black text-turquoise-deep">{totalMins} Menit</p>
              </div>
            </div>
          </div>

          {/* Intro Card */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
            <div className="lg:col-span-8">
              <div className="card-blue-vibrant text-center relative overflow-hidden border-2 border-white/30 shadow-2xl">
                <div className="hidden md:block absolute -right-6 -bottom-6 text-white/[0.07] text-9xl font-mono font-black select-none pointer-events-none">
                  ⏱
                </div>
                <div className="hidden md:flex absolute top-6 right-6 w-12 h-12 rounded-2xl bg-pink-soft items-center justify-center text-white shadow-pink rotate-12">
                  <Sparkle size={24} weight="fill" />
                </div>

                <div className="w-20 h-20 rounded-3xl bg-white text-turquoise-dark flex items-center justify-center mx-auto mb-4 shadow-card">
                  <Stethoscope size={44} weight="bold" className="text-turquoise-dark" />
                </div>

                <span className="badge-pink mb-3 shadow-pink">
                  <Sparkle size={13} weight="fill" /> Tryout Gratis NumeracySprint
                </span>

                <h1 className="text-2xl sm:text-3xl font-black font-roboto text-white tracking-tight mb-2">
                  Siap Tryout Gratis?
                </h1>
                <p className="text-white/85 text-sm font-medium max-w-md mx-auto leading-relaxed mb-6">
                  Uji kemampuan numerasimu dengan <strong className="text-white">{qs.length} soal</strong> pilihan ganda.
                  Total waktu <strong className="text-white">{totalMins} menit</strong> —
                  setiap soal diberi waktu <strong className="text-white">1 menit</strong>, setelah itu otomatis lanjut ke soal berikutnya.
                </p>

                {/* Info Strips */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-sm">
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20 text-white">
                    <div className="font-black text-lg tabular-nums">{qs.length}</div>
                    <div className="text-xs text-white/80 font-bold">Soal Pilihan Ganda</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20 text-white">
                    <div className="font-black text-lg">1 Menit</div>
                    <div className="text-xs text-white/80 font-bold">Per Soal</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20 text-white">
                    <div className="font-black text-lg tabular-nums">{totalMins} Menit</div>
                    <div className="text-xs text-white/80 font-bold">Total Waktu</div>
                  </div>
                </div>

                {/* Rules */}
                <div className="card-inner-white text-left text-gray-800 mb-6">
                  <div className="flex items-center gap-2 text-turquoise-deep font-extrabold text-sm mb-3">
                    <Warning size={18} weight="bold" />
                    Peraturan Tryout:
                  </div>
                  <ul className="space-y-2 text-xs text-gray-600 font-medium">
                    <li className="flex items-start gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise shrink-0 mt-0.5" />
                      Setiap soal memiliki waktu <strong>1 menit</strong>. Timer berjalan otomatis.
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise shrink-0 mt-0.5" />
                      Jika waktu per soal habis, sistem otomatis pindah ke soal berikutnya.
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise shrink-0 mt-0.5" />
                      Jika semua soal sudah dijawab, kamu bisa langsung klik "Lihat Hasil".
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise shrink-0 mt-0.5" />
                      Hasil tryout akan digunakan untuk rekomendasi materi belajarmu.
                    </li>
                  </ul>
                </div>

                {/* CTA */}
                <button
                  onClick={startTryout}
                  className="btn-accent text-base py-4 px-10 font-black shadow-pink flex items-center gap-3 mx-auto cursor-pointer"
                >
                  <Play size={22} weight="fill" />
                  Mulai Tryout Gratis
                </button>

                <p className="text-white/60 text-xs mt-4 font-medium">
                  Pastikan kamu siap sebelum memulai — timer langsung berjalan!
                </p>
              </div>
            </div>

            {/* Desktop Sidebar */}
            <div className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-24 self-start">
              <div className="p-5 rounded-3xl bg-gradient-to-br from-turquoise-surface via-white to-pink-light/30 border-2 border-turquoise/30 shadow-card">
                <div className="flex items-center gap-2.5 mb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft">
                    <Lightbulb size={20} weight="fill" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-gray-900 font-roboto">Tips Tryout</h4>
                    <p className="text-[10px] text-gray-400 font-bold">Strategi Jawab Cepat</p>
                  </div>
                </div>
                <div className="space-y-2.5 text-xs text-gray-600">
                  <div className="p-2.5 rounded-xl bg-turquoise-surface border border-turquoise/20">
                    <p className="font-bold text-turquoise-deep">1. Eliminasi Dulu</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Coret pilihan yang jelas salah, kurangi opsi dari 4 ke 2.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-pink-light/40 border border-pink-soft/20">
                    <p className="font-bold text-pink-hover">2. Perkiraan Cepat</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Kalau bingung, pilih jawaban terdekat dengan estimasimu.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                    <p className="font-bold text-gray-700">3. Jangan Skip</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Semua soal harus dijawab. Tidak ada pengurangan nilai.</p>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white border-2 border-turquoise/30 shadow-card">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-soft to-pink-hover text-white flex items-center justify-center shadow-pink">
                    <Star size={20} weight="fill" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-gray-900 font-roboto">Reward Tryout</h4>
                    <p className="text-[10px] text-gray-400 font-bold">Hadiah Setelah Selesai</p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-turquoise-surface/70 text-turquoise-deep font-bold">
                    <div className="flex items-center gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise" />
                      <span>Selesaikan Tryout</span>
                    </div>
                    <span className="badge-pink !py-0.5 !px-2 text-[10px] font-black">+100 XP</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-turquoise-surface/70 text-turquoise-deep font-bold">
                    <div className="flex items-center gap-2">
                      <CheckCircle size={15} weight="fill" className="text-turquoise" />
                      <span>Rekomendasi Materi</span>
                    </div>
                    <span className="badge-turquoise !py-0.5 !px-2 text-[10px] font-black">Unlocked</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </main>
      </div>
    )
  }

  // ===========================================================================
  // RESULT SCREEN
  // ===========================================================================
  if (phase === 'result' && result) {
    return (
      <div className="min-h-screen bg-white pb-28">
        <Navbar />

        <main className="max-w-6xl mx-auto px-4 pt-6 sm:pt-10">

          {/* Desktop Status Bar */}
          <div className="hidden lg:grid grid-cols-3 gap-3.5 mb-6 p-2 rounded-3xl bg-white border-2 border-turquoise/25 shadow-soft">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-turquoise-surface/80 to-white border border-turquoise/15">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft shrink-0">
                <Trophy size={20} weight="fill" className="text-yellow-300" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Status</p>
                <p className="text-xs font-black text-turquoise-deep">Tryout Gratis Selesai</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-light/60 to-white border border-pink-soft/20 animate-pink-breathe">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-soft to-pink-hover text-white flex items-center justify-center shadow-pink shrink-0">
                <Star size={20} weight="fill" />
              </div>
              <div>
                <p className="text-[10px] text-pink-hover font-black uppercase tracking-wider">Reward</p>
                <p className="text-xs font-black text-gray-900">+100 XP Tryout 🔥</p>
              </div>
            </div>
            <div className="shimmer-card flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-turquoise-surface/60 via-white to-turquoise-surface/40 border border-turquoise/15">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft shrink-0">
                <Compass size={20} weight="bold" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Rute Sprint</p>
                <p className="text-xs font-black text-turquoise-deep">Modul Rekomendasi Terbuka</p>
              </div>
            </div>
          </div>

          {/* Result Layout */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
            <div className="lg:col-span-8">
              <div className="card-blue-vibrant text-center relative overflow-hidden border-2 border-white/30 shadow-2xl">
                <div className="hidden md:block absolute -right-6 -bottom-6 text-white/[0.08] text-9xl font-mono font-black select-none pointer-events-none">★</div>
                <div className="hidden md:flex absolute top-6 right-6 w-12 h-12 rounded-2xl bg-pink-soft items-center justify-center text-white shadow-pink rotate-12">
                  <Sparkle size={24} weight="fill" />
                </div>

                <div className="w-20 h-20 rounded-3xl bg-white text-turquoise-dark flex items-center justify-center mx-auto mb-4 shadow-card">
                  <Trophy size={44} weight="fill" className="text-yellow-400" />
                </div>

                <span className="badge-pink mb-2 shadow-pink">
                  <Sparkle size={13} weight="fill" /> Hasil Tryout Gratis Selesai
                </span>

                <h2 className="text-2xl sm:text-3xl font-black font-roboto text-white tracking-tight">
                  Level {result.levelInfo.level}
                </h2>

                <div className="my-6 inline-block bg-white/20 backdrop-blur-md border border-white/30 rounded-3xl px-8 py-5 shadow-soft">
                  <p className="text-[11px] uppercase font-extrabold tracking-wider text-white/80">
                    Skor Tryout Gratis
                  </p>
                  <div className="text-4xl sm:text-5xl font-black text-white mt-1 tabular-nums">
                    {result.score}
                    <span className="text-xl text-white/60 font-medium"> / 100</span>
                  </div>
                  <p className="text-xs text-white/95 mt-1.5 font-bold flex items-center justify-center gap-1.5">
                    <CheckFat size={14} weight="fill" className="text-emerald-300" />
                    <span>{result.correct} dari {result.total} soal terjawab tepat</span>
                  </p>
                </div>

                {/* Recommendation */}
                <div className="card-inner-white text-left text-gray-800 mb-6">
                  <div className="flex items-center gap-2 text-turquoise-deep font-extrabold text-sm mb-1.5">
                    <Target size={18} weight="bold" /> Rekomendasi Belajarmu:
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-medium">
                    {result.levelInfo.recommendation}
                  </p>
                </div>

                {/* Questions breakdown */}
                <div className="space-y-3 text-left mb-6">
                  <div className="flex items-center justify-between text-xs font-black text-white/80 px-1">
                    <span>Pembahasan Soal &amp; Jawaban:</span>
                    <span className="tabular-nums">{result.correct}/{result.total} Benar</span>
                  </div>
                  {questions.map((q) => {
                    const chosen = answers[q.id]
                    const correct = q.options?.find((o) => o.correct)
                    const isCorrect = chosen && correct && chosen === correct.label
                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl bg-white/15 border border-white/25 text-white shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            {isCorrect ? (
                              <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-emerald-600 shrink-0 shadow-sm">
                                <CheckCircle size={15} weight="fill" />
                              </span>
                            ) : (
                              <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-pink-soft shrink-0 shadow-sm">
                                <XCircle size={15} weight="fill" />
                              </span>
                            )}
                            <span className="font-extrabold text-xs uppercase tracking-wider text-white">
                              {q.topic}
                            </span>
                          </div>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isCorrect ? 'bg-emerald-400/20 text-emerald-200' : 'bg-pink-soft/30 text-pink-200'}`}>
                            {isCorrect ? 'Tepat' : `Jawabanmu: ${chosen || '-'}`}
                          </span>
                        </div>
                        <p className="text-xs text-white/90 leading-relaxed font-normal mt-1">
                          {q.explanation || (correct ? `Jawaban benar: Pilihan ${correct.label} — ${correct.text}` : '')}
                        </p>
                      </div>
                    )
                  })}
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <button
                    onClick={() => navigate('/microlearning')}
                    className="btn-accent text-sm py-3 px-6 font-extrabold cursor-pointer"
                  >
                    <BookOpenText size={20} weight="bold" />
                    <span>Buka Materi Belajar</span>
                  </button>
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="btn-outline-white text-sm py-3 px-6 cursor-pointer"
                  >
                    <House size={20} weight="bold" />
                    <span>Kembali ke Dashboard</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Result Sidebar */}
            <div className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-24 self-start">
              <div className="p-5 rounded-3xl bg-gradient-to-br from-turquoise-surface via-white to-pink-light/30 border-2 border-turquoise/30 shadow-card">
                <div className="flex items-center gap-2.5 mb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft">
                    <GraduationCap size={20} weight="bold" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-gray-900 font-roboto">Paspor Prestasi</h4>
                    <p className="text-[10px] text-gray-400 font-bold">Kartu Hasil Tryout</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-turquoise/20 shadow-sm space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="text-gray-400 font-bold">Nama Siswa:</span>
                    <span className="font-black text-gray-800">{user?.name || 'Sobat Numerasi'}</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="text-gray-400 font-bold">Level Capaian:</span>
                    <span className="badge-pink !py-0.5 !px-2 text-[10px] font-black">Level {result.levelInfo.level}</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="text-gray-400 font-bold">Total Nilai:</span>
                    <span className="font-mono font-black text-turquoise-deep text-sm tabular-nums">{result.score} / 100</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 font-bold">Reward XP:</span>
                    <span className="font-black text-pink-hover">+100 XP 🔥</span>
                  </div>
                </div>
                <button
                  onClick={handleRetake}
                  className="btn-outline-turquoise w-full text-xs py-2.5 mt-3.5 font-black flex items-center justify-center gap-1.5"
                >
                  <ArrowsClockwise size={16} weight="bold" />
                  <span>Ulangi Tryout Gratis</span>
                </button>
              </div>

              <div className="p-5 rounded-3xl bg-white border-2 border-turquoise/30 shadow-card">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-soft to-pink-hover text-white flex items-center justify-center shadow-pink">
                    <Compass size={20} weight="fill" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-gray-900 font-roboto">Langkah Berikutnya</h4>
                    <p className="text-[10px] text-gray-400 font-bold">Rute Belajar Rekomendasi</p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-emerald-50 text-emerald-800">
                    <CheckCircle size={16} weight="fill" className="text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">1. Tryout Gratis</span>
                      <p className="text-[10px] text-emerald-600">Selesai! Skor: {result.score}/100</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-turquoise-surface text-turquoise-deep font-bold">
                    <div className="w-4 h-4 rounded-full bg-turquoise text-white flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5">2</div>
                    <div>
                      <span>Baca Modul Rekomendasi</span>
                      <p className="text-[10px] text-turquoise font-medium">Buka materi 3 menit</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-gray-50 text-gray-400">
                    <div className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">3</div>
                    <div>
                      <span>Latihan Soal Adaptif</span>
                      <p className="text-[10px] text-gray-400">Uji ketepatan waktu</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  // ===========================================================================
  // RUNNING SCREEN
  // ===========================================================================
  return (
    <div className="min-h-screen bg-white pb-28">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 pt-6 sm:pt-10">

        {/* Total Timer Banner */}
        <div className={`flex items-center justify-between mb-5 px-4 py-3 rounded-2xl border-2 ${totalSecsLeft <= 60 ? 'border-pink-soft/60 bg-pink-light/40' : 'border-turquoise/25 bg-turquoise-surface/60'}`}>
          <div className="flex items-center gap-2 text-sm font-black text-gray-700">
            <Timer size={18} weight="bold" className={totalSecsLeft <= 60 ? 'text-pink-soft' : 'text-turquoise'} />
            <span>Waktu Total Tersisa:</span>
          </div>
          <span className={`font-mono font-black text-xl tabular-nums ${totalTimerColor}`}>
            {formatTime(totalSecsLeft)}
          </span>
        </div>

        {/* Question step bar */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex
              const isAnswered = !!answers[q.id]
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setCurrentIndex(idx)
                    setQuestionSecsLeft(SECS_PER_QUESTION)
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-turquoise-deep text-white shadow-soft scale-105'
                      : isAnswered
                      ? 'bg-turquoise-light text-turquoise-deep border border-turquoise/30'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  <span>Soal {idx + 1}</span>
                  {isAnswered && <Check size={12} weight="bold" className="text-turquoise-deep" />}
                </button>
              )
            })}
          </div>
          <span className="badge-pink text-xs font-black shadow-pink shrink-0">
            {question?.topic}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-full bg-gray-100 rounded-full mb-6 overflow-hidden p-0.5 border border-gray-200/50">
          <div
            className="h-full bg-gradient-to-r from-turquoise via-[#209ba5] to-pink-soft transition-all duration-300 rounded-full"
            style={{ width: `${((currentIndex + 1) / total) * 100}%` }}
          />
        </div>

        {/* Quiz layout */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">

          {/* Question Card */}
          <div className="lg:col-span-8">
            <div className="card-blue relative border-2 border-white/25 shadow-2xl overflow-hidden">
              <div className="hidden sm:block absolute right-4 bottom-4 text-white/[0.08] text-8xl font-mono font-black pointer-events-none select-none">?</div>

              {/* Per-question timer inside card */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="badge-glass text-[11px] font-bold">
                    Pertanyaan #{currentIndex + 1} dari {total}
                  </span>
                  <span className="badge-glass text-[11px] font-bold">
                    {question?.topic}
                  </span>
                </div>
                {/* Per-question timer */}
                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-2xl bg-white/20 border border-white/30 ${questionTimerColor}`}>
                  <Clock size={15} weight="fill" />
                  <span className="font-mono font-black text-sm tabular-nums">
                    {formatTime(questionSecsLeft)}
                  </span>
                </div>
              </div>

              {/* Per-question progress micro-bar */}
              <div className="h-1.5 w-full bg-white/20 rounded-full mb-5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    questionSecsLeft > 30 ? 'bg-emerald-400' : questionSecsLeft > 10 ? 'bg-yellow-400' : 'bg-pink-400'
                  }`}
                  style={{ width: `${(questionSecsLeft / SECS_PER_QUESTION) * 100}%` }}
                />
              </div>

              <h2 className="text-lg sm:text-xl font-bold font-roboto text-white mb-6 leading-relaxed relative z-10">
                {question?.question}
              </h2>

              {/* Options */}
              <div className="space-y-3 relative z-10">
                {question?.options?.map((opt) => {
                  const isSelected = answers[question.id] === opt.label
                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleSelect(opt.label)}
                      className={`w-full text-left flex items-center justify-between p-4 rounded-2xl border-2 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'border-pink-soft bg-white text-gray-900 shadow-pink font-bold'
                          : 'border-white/30 bg-white/10 hover:bg-white/20 text-white font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 transition-colors shadow-sm ${
                            isSelected ? 'bg-pink-soft text-white' : 'bg-white/20 text-white'
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span className="text-sm leading-snug">{opt.text}</span>
                      </div>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-pink-soft text-white flex items-center justify-center shrink-0 shadow-sm">
                          <Check size={14} weight="bold" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Nav */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/20 relative z-10">
                <button
                  onClick={() => {
                    setCurrentIndex((i) => i - 1)
                    setQuestionSecsLeft(SECS_PER_QUESTION)
                  }}
                  disabled={currentIndex === 0}
                  className="btn-outline-white text-xs py-2.5 px-4 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  <ArrowLeft size={16} weight="bold" />
                  <span>Sebelumnya</span>
                </button>

                {currentIndex < total - 1 ? (
                  <button
                    onClick={() => {
                      setCurrentIndex((i) => i + 1)
                      setQuestionSecsLeft(SECS_PER_QUESTION)
                    }}
                    disabled={!answers[question?.id]}
                    className="btn-white text-xs py-2.5 px-5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Selanjutnya</span>
                    <ArrowRight size={16} weight="bold" />
                  </button>
                ) : (
                  <button
                    onClick={handleManualSubmit}
                    disabled={!allAnswered}
                    className="btn-accent text-xs py-3 px-6 font-extrabold disabled:opacity-40 disabled:pointer-events-none shadow-pink cursor-pointer flex items-center gap-2"
                  >
                    <span>Lihat Hasil Tryout</span>
                    <Sparkle size={18} weight="fill" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Sidebar: Question Map */}
          <div className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-24 self-start">
            <div className="p-5 rounded-3xl bg-gradient-to-br from-turquoise-surface via-white to-pink-light/30 border-2 border-turquoise/30 shadow-card">
              <div className="flex items-center gap-2.5 mb-3.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-turquoise to-turquoise-dark text-white flex items-center justify-center shadow-soft">
                  <ListNumbers size={20} weight="bold" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-gray-900 font-roboto">Peta Soal</h4>
                  <p className="text-[10px] text-gray-400 font-bold">Status Jawabanmu</p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex
                  const isAnswered = !!answers[q.id]
                  return (
                    <div
                      key={q.id}
                      onClick={() => {
                        setCurrentIndex(idx)
                        setQuestionSecsLeft(SECS_PER_QUESTION)
                      }}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        isCurrent
                          ? 'border-turquoise bg-turquoise-surface text-turquoise-deep font-black shadow-sm'
                          : isAnswered
                          ? 'border-gray-200 bg-white text-gray-800 font-bold hover:border-turquoise/50'
                          : 'border-gray-100 bg-gray-50/70 text-gray-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                          isCurrent ? 'bg-turquoise text-white' : isAnswered ? 'bg-turquoise-light text-turquoise-deep' : 'bg-gray-200 text-gray-500'
                        }`}>
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-xs leading-none">{q.topic}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5 font-normal">
                            {isAnswered ? `Pilihan: ${answers[q.id]}` : 'Belum dijawab'}
                          </p>
                        </div>
                      </div>
                      {isAnswered ? (
                        <CheckCircle size={18} weight="fill" className="text-turquoise" />
                      ) : (
                        <span className="text-[10px] font-bold text-gray-400">Kosong</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Timer card */}
            <div className="p-5 rounded-3xl bg-white border-2 border-turquoise/30 shadow-card">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-soft to-pink-hover text-white flex items-center justify-center shadow-pink">
                  <Timer size={20} weight="fill" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-gray-900 font-roboto">Timer Tryout</h4>
                  <p className="text-[10px] text-gray-400 font-bold">Countdown Waktu Total</p>
                </div>
              </div>
              <div className="text-center py-3">
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Sisa Waktu Total</p>
                <div className={`text-3xl font-black font-mono tabular-nums ${totalTimerColor}`}>
                  {formatTime(totalSecsLeft)}
                </div>
                <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      totalSecsLeft > questions.length * 30 ? 'bg-turquoise' : totalSecsLeft > questions.length * 10 ? 'bg-yellow-400' : 'bg-pink-soft'
                    }`}
                    style={{ width: `${(totalSecsLeft / (questions.length * SECS_PER_QUESTION)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
