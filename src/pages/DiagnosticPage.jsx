import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext'
import Navbar from '../components/Navbar'
import { diagnosticQuestions, calculateLevel } from '../data/diagnosticQuestions'
import { loadCustomDiagnostic } from '../services/api'
import {
  ClipboardText,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Sparkle,
  Trophy,
  BookOpenText,
  Timer,
  Target,
  Check,
  ShieldCheck,
  ArrowsClockwise,
  Play,
  Clock,
  Warning,
  ListNumbers,
} from '@phosphor-icons/react'

const SECS_PER_QUESTION = 60 // 1 menit per soal

function formatTime(secs) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function DiagnosticPage() {
  const [phase, setPhase] = useState('intro') // 'intro' | 'running' | 'result'
  const [questions, setQuestions] = useState(() => {
    const custom = localStorage.getItem('numeracy_custom_diagnostic')
    return custom ? [...JSON.parse(custom)] : [...diagnosticQuestions]
  })
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  // Timers
  const [questionSecsLeft, setQuestionSecsLeft] = useState(SECS_PER_QUESTION)
  const [totalSecsLeft, setTotalSecsLeft] = useState(0)

  const questionTimerRef = useRef(null)
  const totalTimerRef = useRef(null)

  const { user, saveDiagnosticResult } = useUser()
  const navigate = useNavigate()

  // Load fresh questions from server on mount
  useEffect(() => {
    loadCustomDiagnostic().then((serverQuestions) => {
      if (serverQuestions && serverQuestions.length > 0) {
        setQuestions([...serverQuestions])
      }
    })
  }, [])

  // ---------------------------------------------------------------------------
  const stopTimers = useCallback(() => {
    clearInterval(questionTimerRef.current)
    clearInterval(totalTimerRef.current)
  }, [])

  const submitAnswers = useCallback(async (qs, ans) => {
    stopTimers()
    if (qs.length === 0) return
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

  const goNextQuestion = useCallback((qs, curIdx, ans) => {
    if (curIdx < qs.length - 1) {
      setCurrentIndex(curIdx + 1)
      setQuestionSecsLeft(SECS_PER_QUESTION)
    } else {
      submitAnswers(qs, ans)
    }
  }, [submitAnswers])

  // ---------------------------------------------------------------------------
  const startTryout = () => {
    setAnswers({})
    setCurrentIndex(0)
    setQuestionSecsLeft(SECS_PER_QUESTION)
    setTotalSecsLeft(questions.length * SECS_PER_QUESTION)
    setPhase('running')
  }

  // Run timers while phase === 'running'
  useEffect(() => {
    if (phase !== 'running') return
    questionTimerRef.current = setInterval(() => {
      setQuestionSecsLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    totalTimerRef.current = setInterval(() => {
      setTotalSecsLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return stopTimers
  }, [phase, stopTimers])

  // Per-question = 0 → auto-advance
  useEffect(() => {
    if (phase !== 'running' || questionSecsLeft !== 0) return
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
  }, [questionSecsLeft, phase, goNextQuestion])

  // Total = 0 → force submit
  useEffect(() => {
    if (phase !== 'running' || totalSecsLeft !== 0) return
    setAnswers((currentAnswers) => {
      setQuestions((currentQs) => {
        submitAnswers(currentQs, currentAnswers)
        return currentQs
      })
      return currentAnswers
    })
  }, [totalSecsLeft, phase, submitAnswers])

  useEffect(() => stopTimers, [stopTimers])

  // ---------------------------------------------------------------------------
  const handleSelect = (label) => {
    const q = questions[currentIndex]
    if (!q) return
    setAnswers((prev) => ({ ...prev, [q.id]: label }))
  }

  const handleRetake = () => {
    stopTimers()
    setResult(null)
    setAnswers({})
    setCurrentIndex(0)
    setPhase('intro')
  }

  const total = questions.length
  const question = questions[currentIndex] || questions[0]
  const allAnswered = total > 0 && questions.every((q) => answers[q.id])

  // Timer color helpers
  const questionTimerColor =
    questionSecsLeft > 30 ? 'text-green-600' : questionSecsLeft > 10 ? 'text-amber-500' : 'text-edupink animate-pulse'
  const totalTimerColor =
    totalSecsLeft > questions.length * 30 ? 'text-edutext' : totalSecsLeft > questions.length * 10 ? 'text-amber-500' : 'text-edupink animate-pulse'

  // ===========================================================================
  // INTRO SCREEN
  // ===========================================================================
  if (phase === 'intro') {
    const totalMins = questions.length
    return (
      <div className="min-h-screen bg-edubg text-edutext pb-28 selection:bg-edupink selection:text-white">
        <Navbar />

        <main className="max-w-3xl mx-auto px-4 pt-10 sm:pt-16 space-y-6">
          {/* Intro Hero Card */}
          <div className="raised p-8 sm:p-12 text-center space-y-6">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl inset text-edupink mx-auto">
              <ClipboardText size={44} weight="bold" />
            </div>

            <div className="space-y-2">
              <span className="badge-chip">
                <Sparkle size={12} weight="fill" className="text-edupink" /> Tryout Gratis
              </span>
              <h1 className="text-2xl sm:text-3xl font-black font-display text-edutext">
                Siap Mulai Tryout Gratis?
              </h1>
              <p className="text-edutext-muted text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                Uji kemampuan numerasimu dengan{' '}
                <strong className="text-edutext">{questions.length} soal</strong> pilihan ganda.
                Total waktu <strong className="text-edutext">{totalMins} menit</strong> —
                setiap soal diberi waktu <strong className="text-edutext">1 menit</strong>, setelah itu
                otomatis lanjut ke soal berikutnya.
              </p>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="inset p-4 space-y-1 text-center">
                <p className="text-2xl font-black font-display text-edupink tabular-nums">
                  {questions.length}
                </p>
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">
                  Soal
                </p>
              </div>
              <div className="inset p-4 space-y-1 text-center">
                <p className="text-2xl font-black font-display text-edupink">1m</p>
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">
                  Per Soal
                </p>
              </div>
              <div className="inset p-4 space-y-1 text-center">
                <p className="text-2xl font-black font-display text-edupink tabular-nums">
                  {totalMins}m
                </p>
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">
                  Total Waktu
                </p>
              </div>
            </div>

            {/* Rules */}
            <div className="inset p-5 text-left space-y-3 max-w-md mx-auto">
              <div className="flex items-center gap-2 text-xs font-black text-edupink uppercase tracking-wider">
                <Warning size={16} weight="bold" />
                <span>Peraturan Tryout:</span>
              </div>
              <ul className="space-y-2 text-xs text-edutext-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle size={15} weight="fill" className="text-edupink shrink-0 mt-0.5" />
                  Setiap soal punya timer <strong className="text-edutext">1 menit</strong>. Timer berjalan otomatis setelah kamu klik "Mulai".
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle size={15} weight="fill" className="text-edupink shrink-0 mt-0.5" />
                  Waktu per soal habis → otomatis lanjut ke soal berikutnya.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle size={15} weight="fill" className="text-edupink shrink-0 mt-0.5" />
                  Jika semua soal sudah dijawab sebelum waktu habis, klik "Selesai & Lihat Skor".
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle size={15} weight="fill" className="text-edupink shrink-0 mt-0.5" />
                  Tidak ada pengurangan poin. Jawab semua soal!
                </li>
              </ul>
            </div>

            {/* CTA */}
            {questions.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-edutext-muted">
                  Belum ada soal tryout. Hubungi admin untuk mengisi bank soal.
                </p>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="btn-secondary text-xs sm:text-sm py-3 px-6"
                >
                  <span>Kembali ke Dashboard</span>
                </button>
              </div>
            ) : (
              <button
                onClick={startTryout}
                className="btn-accent text-sm sm:text-base py-4 px-10 font-black"
              >
                <Play size={20} weight="fill" />
                <span>Mulai Tryout Gratis</span>
              </button>
            )}

            <p className="text-[11px] text-edutext-muted">
              Pastikan kamu siap — timer langsung berjalan setelah klik Mulai!
            </p>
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
      <div className="min-h-screen bg-edubg text-edutext pb-28 selection:bg-edupink selection:text-white">
        <Navbar />

        <main className="max-w-4xl mx-auto px-4 pt-6 sm:pt-10 space-y-8">
          {/* Result Card */}
          <div className="raised p-6 sm:p-10 space-y-8 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl inset text-edupink">
              <Trophy size={44} weight="bold" />
            </div>

            <div className="space-y-2">
              <span className="badge-chip">
                <Sparkle size={12} weight="fill" className="text-edupink" /> Tryout Gratis Selesai
              </span>
              <h1 className="text-3xl sm:text-4xl font-black font-display text-edutext">
                Hasil Tryout Gratis
              </h1>
              <p className="text-edutext-muted text-xs sm:text-sm max-w-md mx-auto">
                Skormu otomatis tersimpan. Berikut rincian capaian dan rekomendasi belajarmu:
              </p>
            </div>

            {/* Score & Level Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl mx-auto">
              <div className="inset p-4 space-y-1">
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">Skor Akhir</p>
                <p className="text-3xl font-black font-display text-edupink tabular-nums">
                  {result.score}<span className="text-base text-edutext-muted">/100</span>
                </p>
              </div>
              <div className="inset p-4 space-y-1">
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">Jawaban Benar</p>
                <p className="text-3xl font-black font-display text-edupink tabular-nums">
                  {result.correct}<span className="text-base text-edutext-muted">/{result.total}</span>
                </p>
              </div>
              <div className="inset p-4 space-y-1">
                <p className="text-[11px] font-bold text-edutext-muted uppercase tracking-wider">Level Kamu</p>
                <div className="pt-1">
                  <span className={result.levelInfo?.badgeClass || 'badge-accent'}>
                    {result.levelInfo?.level}
                  </span>
                </div>
              </div>
            </div>

            {/* Recommendation */}
            <div className="inset p-5 max-w-xl mx-auto text-left space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-edupink uppercase tracking-wider">
                <ShieldCheck size={18} weight="bold" />
                <span>Rekomendasi Belajar:</span>
              </div>
              <p className="text-xs sm:text-sm text-edutext leading-relaxed font-medium">
                {result.levelInfo?.recommendation}
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                onClick={() => navigate('/materi')}
                className="btn-accent text-xs sm:text-sm py-3 px-6"
              >
                <BookOpenText size={18} weight="bold" />
                <span>Buka Materi Pembahasan</span>
              </button>

              <button
                onClick={() => navigate('/tryout')}
                className="btn-secondary text-xs sm:text-sm py-3 px-6"
              >
                <Timer size={18} weight="bold" className="text-edupink" />
                <span>Lanjut ke Try Out Ber-Timer</span>
              </button>

              <button
                onClick={handleRetake}
                className="btn-secondary text-xs sm:text-sm py-3 px-4 text-edutext-muted"
                title="Ulangi Tryout"
              >
                <ArrowsClockwise size={18} weight="bold" />
                <span>Ulangi Tryout</span>
              </button>
            </div>
          </div>

          {/* Detailed Review */}
          <div className="raised p-6 sm:p-8 space-y-6">
            <h3 className="text-lg font-black font-display text-edutext">
              Pembahasan Soal Tryout
            </h3>

            <div className="space-y-4">
              {questions.map((q, idx) => {
                const userChoice = answers[q.id]
                const correctOpt = q.options?.find((o) => o.correct)
                const isCorrect = userChoice === correctOpt?.label

                return (
                  <div key={q.id} className="inset p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="badge-chip text-[11px]">
                        Soal #{idx + 1} &bull; {q.topic}
                      </span>
                      {isCorrect ? (
                        <span className="badge-accent text-[11px] flex items-center gap-1">
                          <CheckCircle size={14} weight="fill" /> Tepat
                        </span>
                      ) : (
                        <span className="badge-chip text-edupink text-[11px] flex items-center gap-1">
                          <XCircle size={14} weight="fill" /> Belum Tepat
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-edutext">{q.question}</p>

                    <div className="text-xs space-y-1 text-edutext-muted">
                      <p>
                        Jawabanmu: <strong>{userChoice || 'Tidak dijawab'}</strong> &bull; Kunci Jawaban:{' '}
                        <strong className="text-edupink">{correctOpt?.label}. {correctOpt?.text}</strong>
                      </p>
                      {q.explanation && (
                        <p className="p-3 raised-sm rounded-xl mt-2 text-edutext font-medium">
                          <strong>Pembahasan:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </main>
      </div>
    )
  }

  // ===========================================================================
  // EMPTY STATE (no questions configured)
  // ===========================================================================
  if (phase === 'running' && total === 0) {
    return (
      <div className="min-h-screen bg-edubg text-edutext pb-28 selection:bg-edupink selection:text-white">
        <Navbar />
        <main className="max-w-3xl mx-auto px-4 pt-10 sm:pt-16 space-y-6">
          <div className="raised p-8 sm:p-12 text-center space-y-5">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl inset text-edupink mx-auto">
              <ClipboardText size={44} weight="bold" />
            </div>
            <div className="space-y-2">
              <span className="badge-chip">
                <Sparkle size={12} weight="fill" className="text-edupink" /> Tryout Gratis
              </span>
              <h1 className="text-2xl sm:text-3xl font-black font-display text-edutext">
                Belum Ada Soal Tryout
              </h1>
              <p className="text-edutext-muted text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                Bank soal tryout belum diisi. Silakan hubungi admin.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button onClick={() => navigate('/materi')} className="btn-accent text-xs sm:text-sm py-3 px-6 font-bold">
                <BookOpenText size={18} weight="bold" />
                <span>Pelajari Materi</span>
              </button>
              <button onClick={() => navigate('/dashboard')} className="btn-secondary text-xs sm:text-sm py-3 px-6 font-bold">
                <span>Ke Dashboard</span>
              </button>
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
    <div className="min-h-screen bg-edubg text-edutext pb-28 selection:bg-edupink selection:text-white">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 pt-6 sm:pt-10 space-y-6">

        {/* Total Timer Banner */}
        <div className={`raised-sm p-3 px-5 flex items-center justify-between rounded-2xl ${totalSecsLeft <= 60 ? 'border-edupink/40' : ''}`}>
          <div className="flex items-center gap-2 text-sm font-bold text-edutext-muted">
            <Timer size={18} weight="bold" className="text-edupink" />
            <span>Waktu Total Tersisa</span>
          </div>
          <span className={`font-mono font-black text-xl tabular-nums ${totalTimerColor}`}>
            {formatTime(totalSecsLeft)}
          </span>
        </div>

        {/* Header Bar */}
        <div className="raised p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="badge-chip text-[11px] uppercase tracking-wider mb-2 inline-flex">
              <ClipboardText size={13} weight="bold" className="text-edupink" /> Tryout Gratis
            </span>
            <h1 className="text-2xl font-black font-display text-edutext">
              Soal {currentIndex + 1} dari {total}
            </h1>
            <p className="text-xs text-edutext-muted font-medium mt-0.5">
              Topik: {question?.topic}
              {question?.subtest ? ` · ${question?.subtest}` : ''}
            </p>
          </div>

          {/* Question Nav Dots */}
          <div className="flex items-center gap-2 flex-wrap">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                onClick={() => {
                  setCurrentIndex(idx)
                  setQuestionSecsLeft(SECS_PER_QUESTION)
                }}
                className={`w-9 h-9 rounded-xl font-black text-xs transition-all ${
                  currentIndex === idx
                    ? 'raised text-edupink border-2 border-edupink'
                    : answers[q.id]
                    ? 'inset text-edupink'
                    : 'raised-sm text-edutext-muted'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Question Card */}
        <div className="raised p-6 sm:p-8 space-y-6">
          {/* Per-question Timer */}
          <div className="flex items-center justify-between">
            <p className="text-base sm:text-lg font-bold text-edutext leading-relaxed flex-1 pr-4">
              {question?.question}
            </p>
            <div className={`flex flex-col items-center shrink-0 ${questionTimerColor}`}>
              <div className={`font-mono font-black text-2xl tabular-nums`}>
                {formatTime(questionSecsLeft)}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold opacity-70">
                <Clock size={11} weight="bold" />
                <span>sisa waktu</span>
              </div>
              {/* Mini bar */}
              <div className="mt-1.5 w-14 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    questionSecsLeft > 30 ? 'bg-green-500' : questionSecsLeft > 10 ? 'bg-amber-400' : 'bg-edupink'
                  }`}
                  style={{ width: `${(questionSecsLeft / SECS_PER_QUESTION) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            {question?.options?.map((opt) => {
              const isSelected = answers[question.id] === opt.label
              return (
                <button
                  key={opt.label}
                  onClick={() => handleSelect(opt.label)}
                  className={`w-full p-4 rounded-2xl text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? 'inset border-2 border-edupink text-edupink font-bold'
                      : 'raised-sm hover:border-edupink text-edutext font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${
                        isSelected ? 'bg-edupink text-white' : 'inset text-edutext'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-sm">{opt.text}</span>
                  </div>
                  {isSelected && <CheckCircle size={20} weight="fill" className="text-edupink" />}
                </button>
              )
            })}
          </div>

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-white/60 flex items-center justify-between">
            <button
              onClick={() => {
                setCurrentIndex((prev) => Math.max(0, prev - 1))
                setQuestionSecsLeft(SECS_PER_QUESTION)
              }}
              disabled={currentIndex === 0}
              className="btn-secondary text-xs py-2.5 px-4 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={16} weight="bold" />
              <span>Sebelumnya</span>
            </button>

            {currentIndex < total - 1 ? (
              <button
                onClick={() => {
                  setCurrentIndex((prev) => Math.min(total - 1, prev + 1))
                  setQuestionSecsLeft(SECS_PER_QUESTION)
                }}
                className="btn-accent text-xs py-2.5 px-5"
              >
                <span>Berikutnya</span>
                <ArrowRight size={16} weight="bold" />
              </button>
            ) : (
              <button
                onClick={() => submitAnswers(questions, answers)}
                disabled={!allAnswered}
                className="btn-accent text-xs py-2.5 px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check size={16} weight="bold" />
                <span>Selesai &amp; Lihat Skor</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
