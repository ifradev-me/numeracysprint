import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { defaultExercises } from '../../data/exercises'
import { saveCustomExercises, loadCustomExercises } from '../../services/api'
import { parseExercisesCSV } from '../../utils/csvParser'
import {
  Timer,
  Plus,
  Trash,
  PencilSimple,
  ArrowLeft,
  FileCsv,
  Sparkle,
  X,
  CheckCircle,
  Check,
  ListNumbers,
  Question,
  DownloadSimple,
} from '@phosphor-icons/react'

const emptyForm = {
  topic: 'Pengetahuan Kuantitatif',
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
  explanation: '',
  hint: '',
}

export default function AdminExercises() {
  const [exercises, setExercises] = useState(() => {
    return JSON.parse(localStorage.getItem('numeracy_custom_exercises') || '[]')
  })
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const fileRef = useRef(null)

  // Load fresh data from server on mount
  useEffect(() => {
    loadCustomExercises().then((serverExercises) => {
      if (serverExercises) setExercises(serverExercises)
    })
  }, [])

  const persistExercises = async (updated) => {
    setExercises(updated)
    await saveCustomExercises(updated)
  }

  const save = async () => {
    if (!form.question.trim()) {
      alert('Teks pertanyaan wajib diisi!')
      return
    }
    if (!form.optionA.trim() || !form.optionB.trim() || !form.optionC.trim() || !form.optionD.trim()) {
      alert('Semua 4 opsi pilihan jawaban (A, B, C, D) wajib diisi!')
      return
    }

    const questionObj = {
      id: editId || Date.now(),
      topic: form.topic.trim() || 'Pengetahuan Kuantitatif',
      question: form.question.trim(),
      type: 'multiple_choice',
      options: [
        { label: 'A', text: form.optionA.trim(), correct: form.correctOption === 'A' },
        { label: 'B', text: form.optionB.trim(), correct: form.correctOption === 'B' },
        { label: 'C', text: form.optionC.trim(), correct: form.correctOption === 'C' },
        { label: 'D', text: form.optionD.trim(), correct: form.correctOption === 'D' },
      ],
      explanation: form.explanation.trim() || 'Pembahasan telah disediakan oleh pengajar.',
      hint: form.hint.trim(),
    }

    let updated
    if (editId) {
      updated = exercises.map((e) => (e.id === editId ? questionObj : e))
    } else {
      updated = [...exercises, questionObj]
    }

    await persistExercises(updated)
    setForm(emptyForm)
    setEditId(null)
    setShowForm(false)
  }

  const remove = async (id) => {
    if (window.confirm('Yakin ingin menghapus soal ini?')) {
      const updated = exercises.filter((e) => e.id !== id)
      await persistExercises(updated)
    }
  }

  const startEdit = (ex) => {
    const optA = ex.options?.find((o) => o.label === 'A')?.text || ex.answerDisplay || ex.answer || ''
    const optB = ex.options?.find((o) => o.label === 'B')?.text || ''
    const optC = ex.options?.find((o) => o.label === 'C')?.text || ''
    const optD = ex.options?.find((o) => o.label === 'D')?.text || ''
    const correctOpt = ex.options?.find((o) => o.correct)?.label || 'A'

    setForm({
      topic: ex.topic || 'Pengetahuan Kuantitatif',
      question: ex.question || '',
      optionA: optA,
      optionB: optB,
      optionC: optC,
      optionD: optD,
      correctOption: correctOpt,
      explanation: ex.explanation || '',
      hint: ex.hint || '',
    })
    setEditId(ex.id)
    setShowForm(true)
  }

  const handleCSVImport = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const parsed = parseExercisesCSV(evt.target.result)
        if (parsed.length === 0) {
          alert('File CSV tidak memiliki baris data soal yang valid atau format header tidak sesuai.')
          return
        }

        const updated = [...exercises, ...parsed]
        await persistExercises(updated)
        alert(`Berhasil mengimpor ${parsed.length} soal pilihan ganda baru dari CSV!`)
      } catch (err) {
        alert('Gagal membaca file CSV: ' + err.message)
      } finally {
        if (fileRef.current) fileRef.current.value = ''
      }
    }
    reader.readAsText(file)
  }

  const clearAllCustomExercises = async () => {
    if (
      window.confirm(
        `Yakin ingin menghapus seluruh ${exercises.length} soal tambahan kustom? (Soal bawaan sistem tidak akan terhapus)`
      )
    ) {
      await persistExercises([])
      alert('Semua soal tambahan kustom berhasil dibersihkan.')
    }
  }

  const allExercises = [...defaultExercises, ...exercises]

  return (
    <div className="min-h-screen bg-edubg text-edutext pb-24 selection:bg-edupink selection:text-white">
      {/* Top Navbar */}
      <nav className="bg-edubg/95 backdrop-blur-md border-b border-white/60 shadow-raised-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            to="/admin"
            className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
          >
            <ArrowLeft size={16} weight="bold" />
            <span>Dashboard Admin</span>
          </Link>
          <span className="badge-chip text-xs font-bold">Kelola Soal Try Out (Pilihan Ganda)</span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 pt-6 sm:pt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-display text-edutext tracking-tight">
              Kelola Soal Try Out & Import CSV
            </h1>
            <p className="text-edutext-muted text-xs sm:text-sm mt-1">
              Total {allExercises.length} soal{defaultExercises.length > 0 ? ` (${defaultExercises.length} bawaan + ${exercises.length} kustom)` : ''} siap dikerjakan dalam Try Out.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {exercises.length > 0 && (
              <button
                onClick={clearAllCustomExercises}
                className="btn-secondary text-xs py-2 px-3 text-edudanger hover:bg-red-50 flex items-center gap-1.5"
                title="Hapus semua soal kustom"
              >
                <Trash size={16} weight="bold" />
                <span>Bersihkan ({exercises.length})</span>
              </button>
            )}

            <a
              href="/template_soal.csv"
              download="template_soal.csv"
              className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
              title="Download file template CSV pilihan ganda untuk diisi di Excel"
            >
              <DownloadSimple size={16} weight="bold" className="text-edupink" />
              <span>Template CSV</span>
            </a>

            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              onChange={handleCSVImport}
              className="hidden"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5"
            >
              <FileCsv size={16} weight="bold" className="text-edupink" />
              <span>Import CSV</span>
            </button>

            <button
              onClick={() => {
                setShowForm(true)
                setEditId(null)
                setForm(emptyForm)
              }}
              className="btn-accent text-xs py-2.5 px-4 font-bold flex items-center gap-1.5"
            >
              <Plus size={16} weight="bold" />
              <span>Tambah Soal</span>
            </button>
          </div>
        </div>

        {/* CSV Format Guide */}
        <div className="raised p-4 sm:p-5 space-y-2">
          <div className="flex items-center gap-2 font-black text-edutext text-xs">
            <FileCsv size={20} weight="bold" className="text-edupink" />
            <span>Format Kolom CSV Soal Pilihan Ganda:</span>
          </div>
          <code className="block inset p-3 font-mono text-[11px] text-edutext overflow-x-auto whitespace-nowrap">
            topic,question,optionA,optionB,optionC,optionD,correctOption,explanation,hint
          </code>
          <p className="text-[11px] text-edutext-muted leading-relaxed">
            Format 100% Pilihan Ganda (A, B, C, D). Kolom <code>correctOption</code> diisi huruf kunci (misal <strong>A</strong>, <strong>B</strong>, <strong>C</strong>, atau <strong>D</strong>). Unduh <strong>Template CSV</strong> di atas untuk contoh lengkap.
          </p>
        </div>

        {/* Form Modal/Card */}
        {showForm && (
          <div className="raised p-6 sm:p-8 space-y-5 animate-pop-in border-2 border-edupink/40">
            <div className="flex items-center justify-between pb-3 border-b border-white/60">
              <div className="flex items-center gap-2">
                <span className="badge-chip">
                  <Sparkle size={12} weight="fill" className="text-edupink" /> Form Soal Latihan
                </span>
                <h2 className="text-lg font-black font-display text-edutext">
                  {editId ? 'Edit Soal Pilihan Ganda' : 'Tambah Soal Pilihan Ganda Baru'}
                </h2>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-full raised-sm flex items-center justify-center text-edutext hover:text-edudanger"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1">
                  Subtes / Topik
                </label>
                <select
                  className="input-inset text-sm font-bold"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                >
                  <option value="Pengetahuan Kuantitatif">Pengetahuan Kuantitatif (PK)</option>
                  <option value="Penalaran Matematika">Penalaran Matematika (PM)</option>
                  <option value="Penalaran Kuantitatif">Penalaran Kuantitatif (PKu)</option>
                  <option value="Persentase & Diskon">Persentase & Diskon</option>
                  <option value="Rata-rata Data">Rata-rata Data</option>
                  <option value="Perbandingan & Rasio">Perbandingan & Rasio</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1">
                  Teks Pertanyaan Soal
                </label>
                <textarea
                  rows={3}
                  className="input-inset text-sm font-medium w-full resize-y"
                  placeholder="Ketik narasi soal cerita atau permasalahan matematika di sini..."
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                />
              </div>

              {/* 4 Multiple Choice Options with Correct Answer Selector */}
              <div className="space-y-3 pt-1">
                <label className="block text-xs font-black uppercase tracking-wider">
                  Pilihan Jawaban (Pilih salah satu lingkaran untuk Kunci Jawaban Benar)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['A', 'B', 'C', 'D'].map((label) => {
                    const isCorrect = form.correctOption === label
                    const fieldKey = `option${label}`
                    return (
                      <div
                        key={label}
                        className={`p-3 rounded-2xl transition-all ${
                          isCorrect ? 'inset border-2 border-edupink' : 'raised-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center ${
                              isCorrect ? 'bg-edupink text-white' : 'inset text-edutext'
                            }`}
                          >
                            {label}
                          </span>

                          <button
                            type="button"
                            onClick={() => setForm({ ...form, correctOption: label })}
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors flex items-center gap-1 ${
                              isCorrect
                                ? 'bg-edupink text-white shadow-sm'
                                : 'text-edutext-muted hover:text-edupink'
                            }`}
                          >
                            <CheckCircle size={14} weight={isCorrect ? 'fill' : 'bold'} />
                            <span>{isCorrect ? 'Kunci Benar' : 'Jadikan Kunci'}</span>
                          </button>
                        </div>

                        <input
                          type="text"
                          className="input-inset text-xs font-semibold w-full"
                          placeholder={`Teks pilihan ${label}...`}
                          value={form[fieldKey]}
                          onChange={(e) => setForm({ ...form, [fieldKey]: e.target.value })}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1">
                  Pembahasan Detail
                </label>
                <textarea
                  rows={3}
                  className="input-inset text-sm font-medium w-full resize-y"
                  placeholder="Penjelasan langkah demi langkah penyelesaian soal..."
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1">
                  Petunjuk / Hint (Opsional)
                </label>
                <input
                  type="text"
                  className="input-inset text-sm font-medium"
                  placeholder="Petunjuk singkat sebelum menjawab..."
                  value={form.hint}
                  onChange={(e) => setForm({ ...form, hint: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/60">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary text-xs py-2.5 px-4 font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={save}
                className="btn-accent text-xs py-2.5 px-6 font-bold flex items-center gap-1.5"
              >
                <Check size={16} weight="bold" />
                <span>Simpan Soal</span>
              </button>
            </div>
          </div>
        )}

        {/* Exercises List */}
        <div className="space-y-4">
          <h2 className="text-base font-black font-display text-edutext">
            Daftar Soal Try Out ({allExercises.length})
          </h2>

          <div className="space-y-3">
            {allExercises.length === 0 && (
              <div className="raised p-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-3xl inset text-edutext-muted flex items-center justify-center mx-auto">
                  <Question size={32} weight="bold" />
                </div>
                <h3 className="text-base font-black font-display text-edutext">
                  Belum Ada Soal Try Out
                </h3>
                <p className="text-xs text-edutext-muted max-w-md mx-auto leading-relaxed">
                  Bank soal try out saat ini masih kosong. Klik tombol <strong>Tambah Soal</strong> atau <strong>Import CSV</strong> untuk menambahkan soal baru.
                </p>
              </div>
            )}

            {allExercises.map((ex, idx) => {
              const isDefault = defaultExercises.some((d) => d.id === ex.id)
              const correctOpt = ex.options?.find((o) => o.correct)
              return (
                <div key={ex.id} className="raised p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="badge-chip text-[10px]">
                        Soal #{idx + 1}
                      </span>
                      <span className="badge-chip text-[10px] text-edupink">
                        {ex.topic}
                      </span>
                      {isDefault && (
                        <span className="text-[10px] text-edutext-muted font-bold">
                          [Bawaan Sistem]
                        </span>
                      )}
                    </div>

                    {!isDefault && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => startEdit(ex)}
                          className="w-8 h-8 rounded-xl raised-sm flex items-center justify-center text-edutext hover:text-edupink"
                          title="Edit Soal"
                        >
                          <PencilSimple size={16} weight="bold" />
                        </button>
                        <button
                          onClick={() => remove(ex.id)}
                          className="w-8 h-8 rounded-xl raised-sm flex items-center justify-center text-edutext hover:text-edudanger"
                          title="Hapus Soal"
                        >
                          <Trash size={16} weight="bold" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Question text */}
                  <p className="font-bold text-sm text-edutext whitespace-pre-line leading-relaxed">
                    {ex.question}
                  </p>

                  {/* Options List */}
                  {ex.options && ex.options.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {ex.options.map((opt) => {
                        const isCorrect = opt.correct
                        return (
                          <div
                            key={opt.label}
                            className={`p-2.5 rounded-xl flex items-center gap-2.5 ${
                              isCorrect
                                ? 'inset border border-edupink/60 font-bold text-edupink'
                                : 'raised-sm text-edutext font-medium'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${
                                isCorrect ? 'bg-edupink text-white' : 'inset text-edutext'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <span className="truncate">{opt.text}</span>
                            {isCorrect && (
                              <CheckCircle size={14} weight="fill" className="text-edupink ml-auto shrink-0" />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-edutext-muted">
                      Kunci: <strong className="text-edupink">{ex.answerDisplay || ex.answer}</strong>
                    </p>
                  )}

                  {/* Hint and Explanation */}
                  {(ex.hint || ex.explanation) && (
                    <div className="inset p-3 rounded-xl text-[11px] text-edutext-muted space-y-1 mt-1">
                      {ex.hint && (
                        <p><strong className="text-edutext">Petunjuk:</strong> {ex.hint}</p>
                      )}
                      {ex.explanation && (
                        <p><strong className="text-edupink">Pembahasan:</strong> {ex.explanation}</p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
