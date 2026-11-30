import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Stethoscope,
  Plus,
  Trash,
  PencilSimple,
  ArrowLeft,
  FloppyDisk,
  X,
  CheckCircle,
  Sparkle,
  ListNumbers,
  Timer,
  Warning,
} from '@phosphor-icons/react'

const MAX_QUESTIONS = 10
const STORAGE_KEY = 'numeracy_custom_diagnostic'

const emptyForm = {
  topic: '',
  question: '',
  options: [
    { label: 'A', text: '', correct: false },
    { label: 'B', text: '', correct: false },
    { label: 'C', text: '', correct: false },
    { label: 'D', text: '', correct: false },
  ],
  explanation: '',
}

export default function AdminDiagnostic() {
  const [questions, setQuestions] = useState(() => {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  })
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2500)
  }

  const persist = (updated) => {
    setQuestions(updated)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  }

  const setCorrect = (optIdx) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => ({ ...o, correct: i === optIdx })),
    }))
  }

  const setOptionText = (optIdx, text) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => (i === optIdx ? { ...o, text } : o)),
    }))
  }

  const save = () => {
    if (!form.topic.trim() || !form.question.trim()) {
      showToast('Topik dan pertanyaan wajib diisi!', 'error')
      return
    }
    if (form.options.some((o) => !o.text.trim())) {
      showToast('Semua pilihan jawaban harus diisi!', 'error')
      return
    }
    if (!form.options.some((o) => o.correct)) {
      showToast('Pilih satu jawaban yang benar!', 'error')
      return
    }

    let updated
    if (editId !== null) {
      updated = questions.map((q) => (q.id === editId ? { ...form, id: editId } : q))
      showToast('Soal berhasil diperbarui!')
    } else {
      if (questions.length >= MAX_QUESTIONS) {
        showToast(`Maksimal ${MAX_QUESTIONS} soal diagnostik!`, 'error')
        return
      }
      updated = [...questions, { ...form, id: Date.now() }]
      showToast('Soal berhasil ditambahkan!')
    }

    persist(updated)
    setForm(emptyForm)
    setEditId(null)
    setShowForm(false)
  }

  const startEdit = (q) => {
    setForm({
      topic: q.topic || '',
      question: q.question || '',
      options: q.options.map((o) => ({ ...o })),
      explanation: q.explanation || '',
    })
    setEditId(q.id)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = (id) => {
    if (!confirm('Hapus soal ini dari tryout gratis?')) return
    persist(questions.filter((q) => q.id !== id))
    showToast('Soal dihapus!')
  }

  const cancelForm = () => {
    setForm(emptyForm)
    setEditId(null)
    setShowForm(false)
  }

  const totalTime = questions.length * 60

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Admin Navbar */}
      <nav className="bg-white border-b border-gray-100 shadow-soft sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-turquoise text-white flex items-center justify-center shadow-soft">
              <Stethoscope size={20} weight="bold" />
            </div>
            <div>
              <span className="font-black text-gray-900 font-roboto text-sm sm:text-base">
                Kelola <span className="text-turquoise">Tryout Gratis</span>
              </span>
            </div>
          </div>
          <Link
            to="/admin"
            className="text-xs font-bold text-gray-500 hover:text-turquoise flex items-center gap-1.5 bg-gray-50 hover:bg-turquoise-light/50 px-3 py-1.5 rounded-xl border border-gray-100 transition-colors"
          >
            <ArrowLeft size={16} weight="bold" />
            <span>Kembali</span>
          </Link>
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl text-white text-sm font-bold shadow-xl animate-pop-in flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-pink-soft' : 'bg-turquoise-dark'
          }`}
        >
          {toast.type === 'error' ? (
            <Warning size={18} weight="fill" />
          ) : (
            <CheckCircle size={18} weight="fill" />
          )}
          {toast.msg}
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 pt-6 sm:pt-8">
        {/* Header */}
        <div className="mb-6">
          <span className="badge-pink mb-1">
            <Sparkle size={13} weight="fill" /> Tryout Gratis
          </span>
          <h1 className="text-2xl sm:text-3xl font-black font-roboto text-gray-900 tracking-tight">
            Soal Tryout Gratis
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Kelola hingga <strong>10 soal</strong> pilihan ganda untuk tryout gratis siswa. Setiap soal diberi waktu <strong>1 menit</strong>.
          </p>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="p-4 rounded-2xl bg-turquoise-surface border border-turquoise/20 text-center">
            <div className="text-2xl font-black text-turquoise-deep tabular-nums">
              {questions.length}
            </div>
            <div className="text-[11px] font-bold text-gray-500 mt-0.5">Soal Aktif</div>
          </div>
          <div className="p-4 rounded-2xl bg-pink-light/50 border border-pink-soft/20 text-center">
            <div className="text-2xl font-black text-pink-hover tabular-nums">
              {MAX_QUESTIONS - questions.length}
            </div>
            <div className="text-[11px] font-bold text-gray-500 mt-0.5">Slot Tersisa</div>
          </div>
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-center">
            <div className="text-2xl font-black text-gray-800 tabular-nums">
              {questions.length}m
            </div>
            <div className="text-[11px] font-bold text-gray-500 mt-0.5">Total Waktu</div>
          </div>
        </div>

        {/* Form */}
        {showForm && (
          <div className="card-blue mb-6 border border-white/20 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-black text-white font-roboto flex items-center gap-2">
                <ListNumbers size={20} weight="bold" />
                {editId !== null ? 'Edit Soal' : 'Tambah Soal Baru'}
              </h2>
              <button
                onClick={cancelForm}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Topik */}
              <div>
                <label className="block text-xs font-black text-white/80 uppercase tracking-wider mb-1.5">
                  Topik / Kategori *
                </label>
                <input
                  className="input-field-dark text-sm font-semibold w-full"
                  placeholder="cth: Persentase & Diskon, Rata-rata Data, Rasio..."
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                />
              </div>

              {/* Pertanyaan */}
              <div>
                <label className="block text-xs font-black text-white/80 uppercase tracking-wider mb-1.5">
                  Pertanyaan *
                </label>
                <textarea
                  className="input-field-dark text-sm font-semibold w-full min-h-[80px] resize-none"
                  placeholder="Tulis soal di sini..."
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                />
              </div>

              {/* Pilihan Jawaban */}
              <div>
                <label className="block text-xs font-black text-white/80 uppercase tracking-wider mb-2">
                  Pilihan Jawaban * — klik radio untuk tandai jawaban benar
                </label>
                <div className="space-y-2.5">
                  {form.options.map((opt, idx) => (
                    <div key={opt.label} className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setCorrect(idx)}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border-2 transition-all cursor-pointer ${
                          opt.correct
                            ? 'bg-pink-soft border-pink-soft text-white shadow-pink'
                            : 'bg-white/15 border-white/30 text-white hover:border-white/60'
                        }`}
                        title="Klik untuk tandai sebagai jawaban benar"
                      >
                        {opt.label}
                      </button>
                      <input
                        className="input-field-dark text-sm flex-1"
                        placeholder={`Pilihan ${opt.label}...`}
                        value={opt.text}
                        onChange={(e) => setOptionText(idx, e.target.value)}
                      />
                      {opt.correct && (
                        <CheckCircle size={18} weight="fill" className="text-emerald-300 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
                {form.options.some((o) => o.correct) && (
                  <p className="text-[11px] text-emerald-300 font-bold mt-2 flex items-center gap-1">
                    <CheckCircle size={13} weight="fill" />
                    Jawaban benar: Pilihan {form.options.find((o) => o.correct)?.label}
                  </p>
                )}
              </div>

              {/* Penjelasan */}
              <div>
                <label className="block text-xs font-black text-white/80 uppercase tracking-wider mb-1.5">
                  Penjelasan / Pembahasan (opsional)
                </label>
                <textarea
                  className="input-field-dark text-sm w-full min-h-[64px] resize-none"
                  placeholder="Penjelasan cara mengerjakan soal ini..."
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={save}
                  className="btn-accent text-sm py-2.5 px-6 font-black shadow-pink flex items-center gap-2 cursor-pointer"
                >
                  <FloppyDisk size={18} weight="bold" />
                  {editId !== null ? 'Perbarui Soal' : 'Simpan Soal'}
                </button>
                <button
                  onClick={cancelForm}
                  className="btn-outline-white text-sm py-2.5 px-5 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Button */}
        {!showForm && (
          <button
            onClick={() => {
              if (questions.length >= MAX_QUESTIONS) {
                showToast(`Maksimal ${MAX_QUESTIONS} soal tryout!`, 'error')
                return
              }
              setForm(emptyForm)
              setEditId(null)
              setShowForm(true)
            }}
            className="w-full mb-6 py-3.5 px-5 rounded-2xl border-2 border-dashed border-turquoise/40 hover:border-turquoise text-turquoise-deep font-black text-sm flex items-center justify-center gap-2 hover:bg-turquoise-surface/60 transition-all cursor-pointer"
          >
            <Plus size={20} weight="bold" />
            Tambah Soal Tryout
            <span className="text-xs font-bold text-gray-400">
              ({questions.length}/{MAX_QUESTIONS})
            </span>
          </button>
        )}

        {/* Question List */}
        {questions.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-3xl border-2 border-dashed border-gray-200">
            <Stethoscope size={40} className="text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-500">Belum ada soal tryout gratis.</p>
            <p className="text-xs text-gray-400 mt-1">
              Klik tombol di atas untuk mulai menambahkan soal.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2 px-1">
              <h3 className="text-sm font-black text-gray-700 flex items-center gap-2">
                <ListNumbers size={18} weight="bold" className="text-turquoise" />
                Daftar Soal Tryout ({questions.length} soal · {questions.length} menit)
              </h3>
            </div>

            {questions.map((q, idx) => {
              const correctOpt = q.options?.find((o) => o.correct)
              return (
                <div
                  key={q.id}
                  className="p-4 sm:p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-turquoise/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-turquoise-surface text-turquoise-deep flex items-center justify-center text-xs font-black shrink-0 border border-turquoise/20 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="badge-turquoise text-[11px] font-black">{q.topic}</span>
                          <span className="flex items-center gap-1 text-[11px] text-gray-400 font-bold">
                            <Timer size={12} weight="bold" />
                            1 menit
                          </span>
                        </div>
                        <p className="text-sm font-bold text-gray-900 leading-snug mb-2">
                          {q.question}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 text-xs">
                          {q.options?.map((o) => (
                            <div
                              key={o.label}
                              className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 ${
                                o.correct
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold'
                                  : 'bg-gray-50 text-gray-600 border border-gray-100'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-lg flex items-center justify-center font-black text-[10px] shrink-0 ${
                                  o.correct
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-gray-200 text-gray-500'
                                }`}
                              >
                                {o.label}
                              </span>
                              <span className="truncate">{o.text}</span>
                              {o.correct && (
                                <CheckCircle size={13} weight="fill" className="text-emerald-500 shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>
                        {q.explanation && (
                          <p className="text-[11px] text-gray-400 mt-2 italic leading-relaxed">
                            💡 {q.explanation}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => startEdit(q)}
                        className="w-8 h-8 rounded-xl bg-turquoise-surface text-turquoise-deep hover:bg-turquoise hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <PencilSimple size={15} weight="bold" />
                      </button>
                      <button
                        onClick={() => remove(q.id)}
                        className="w-8 h-8 rounded-xl bg-pink-light text-pink-soft hover:bg-pink-soft hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash size={15} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Info box */}
        {questions.length > 0 && (
          <div className="mt-6 p-4 rounded-2xl bg-turquoise-surface border border-turquoise/20 text-xs text-turquoise-deep">
            <p className="font-black mb-1 flex items-center gap-1.5">
              <Timer size={14} weight="bold" />
              Info Tryout Gratis:
            </p>
            <ul className="space-y-1 font-medium text-gray-600">
              <li>• Total soal: <strong>{questions.length} soal</strong></li>
              <li>• Waktu per soal: <strong>1 menit</strong></li>
              <li>• Total waktu tryout: <strong>{questions.length} menit</strong></li>
              <li>• Waktu habis per soal → otomatis ke soal berikutnya</li>
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}
