import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { defaultExercises } from '../../data/exercises'
import { saveCustomExercises, loadCustomExercises } from '../../services/api'
import { parseExercisesCSV } from '../../utils/csvParser'
import {
  PencilSimpleLine,
  Plus,
  Trash,
  PencilSimple,
  ArrowLeft,
  FileCsv,
  FloppyDisk,
  X,
  CheckCircle,
  Question,
  Check,
} from '@phosphor-icons/react'

const emptyForm = {
  topic: '',
  question: '',
  type: 'multiple_choice',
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
  const fileRef = useRef()

  // Load fresh data from server on mount
  useEffect(() => {
    loadCustomExercises().then((serverExercises) => {
      setExercises(serverExercises)
    })
  }, [])

  const persistExercises = async (updated) => {
    setExercises(updated)
    await saveCustomExercises(updated)
  }

  const save = async () => {
    if (!form.question.trim()) {
      alert('Pertanyaan soal wajib diisi!')
      return
    }
    if (!form.optionA.trim() || !form.optionB.trim() || !form.optionC.trim() || !form.optionD.trim()) {
      alert('Semua pilihan jawaban (A, B, C, D) wajib diisi!')
      return
    }

    const payload = {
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
      explanation: form.explanation.trim(),
      hint: form.hint.trim(),
    }

    let updated
    if (editId) {
      updated = exercises.map((e) => (e.id === editId ? payload : e))
    } else {
      updated = [...exercises, payload]
    }

    await persistExercises(updated)
    setForm(emptyForm)
    setEditId(null)
    setShowForm(false)
  }

  const remove = async (id) => {
    if (!confirm('Hapus soal ini?')) return
    const updated = exercises.filter((e) => e.id !== id)
    await persistExercises(updated)
  }

  const startEdit = (ex) => {
    const optA = ex.options?.find((o) => o.label === 'A')?.text || ''
    const optB = ex.options?.find((o) => o.label === 'B')?.text || ''
    const optC = ex.options?.find((o) => o.label === 'C')?.text || ''
    const optD = ex.options?.find((o) => o.label === 'D')?.text || ''
    const correctOpt = ex.options?.find((o) => o.correct)?.label || 'A'

    setForm({
      topic: ex.topic || '',
      question: ex.question || '',
      type: 'multiple_choice',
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
    <div className="min-h-screen bg-white pb-16">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-gray-100 shadow-soft sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            to="/admin"
            className="text-xs font-bold text-gray-500 hover:text-turquoise flex items-center gap-1.5"
          >
            <ArrowLeft size={16} weight="bold" />
            <span>Dashboard Admin</span>
          </Link>
          <span className="badge-pink text-xs font-bold">Kelola Soal & CSV</span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 pt-6 sm:pt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-roboto text-gray-900 tracking-tight">
              Kelola Soal & Import CSV
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-1">
              Total {allExercises.length} soal pilihan ganda{defaultExercises.length > 0 ? ` (${defaultExercises.length} bawaan + ${exercises.length} kustom)` : ''} siap dikerjakan siswa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {exercises.length > 0 && (
              <button
                onClick={clearAllCustomExercises}
                className="text-xs py-2 px-3 font-bold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                title="Hapus semua soal kustom"
              >
                <Trash size={16} weight="bold" />
                <span>Bersihkan ({exercises.length})</span>
              </button>
            )}

            <a
              href="/template_soal.csv"
              download="template_soal.csv"
              className="text-xs py-2 px-3 font-bold rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
              title="Download file template CSV untuk diisi di Excel"
            >
              <FileCsv size={16} weight="bold" />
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
              className="btn-accent text-xs py-2.5 px-4 font-bold shadow-pink flex items-center gap-2"
            >
              <FileCsv size={18} weight="bold" />
              <span>Import CSV</span>
            </button>

            <button
              onClick={() => {
                setShowForm(true)
                setEditId(null)
                setForm(emptyForm)
              }}
              className="btn-primary text-xs py-2.5 px-4 font-bold flex items-center gap-2"
            >
              <Plus size={18} weight="bold" />
              <span>Tambah Soal</span>
            </button>
          </div>
        </div>

        {/* CSV Format Guide Card */}
        <div className="card-inner-white mb-6 border-2 border-turquoise/20">
          <div className="flex items-center gap-2 font-bold text-gray-800 text-xs mb-2">
            <FileCsv size={20} weight="bold" className="text-pink-soft" />
            <span>Format Kolom CSV untuk Import Soal Pilihan Ganda:</span>
          </div>
          <code className="text-xs font-mono bg-turquoise-light/50 p-2.5 rounded-xl block text-turquoise-deep font-semibold overflow-x-auto">
            topic,question,optionA,optionB,optionC,optionD,correctOption,explanation,hint
          </code>
          <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
            Contoh baris data: <br />
            <code className="text-[10px] text-gray-600 font-mono">
              Persentase,"Berapa 10% dari Rp500.000?",Rp25.000,Rp50.000,Rp75.000,Rp100.000,B,10/100 * 500000 = 50000,Gunakan rumus persentase dasar
            </code>
          </p>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="card-blue mb-8 border-2 border-white/30 shadow-2xl animate-pop-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-roboto text-white flex items-center gap-2">
                <PencilSimpleLine size={22} weight="bold" />
                <span>{editId ? 'Edit Soal Pilihan Ganda' : 'Tambah Soal Pilihan Ganda Baru'}</span>
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                    Topik / Kategori *:
                  </label>
                  <input
                    className="input-field-light text-xs font-semibold"
                    placeholder="Contoh: Persentase, Rata-rata, Rasio"
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                    Tipe Soal:
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'multiple_choice' })}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-white text-turquoise-deep font-extrabold text-xs flex items-center justify-between shadow-soft border-2 border-pink-soft cursor-pointer"
                  >
                    <span>Pilihan Ganda (Multichoice)</span>
                    <span className="w-5 h-5 rounded-full bg-pink-soft text-white flex items-center justify-center">
                      <Check size={12} weight="bold" />
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                  Pertanyaan Soal Kontekstual *:
                </label>
                <textarea
                  className="input-field-light text-xs font-normal resize-y min-h-[90px]"
                  placeholder="Tulis soal cerita atau permasalahan numerasi..."
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                />
              </div>

              {/* Multiple Choice Options A-D */}
              <div>
                <label className="block text-xs font-bold text-white uppercase tracking-wider mb-2">
                  Pilihan Jawaban (Klik tombol huruf A/B/C/D untuk menandai kunci benar) *:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {['A', 'B', 'C', 'D'].map((opt) => {
                    const isCorrect = form.correctOption === opt
                    const fieldKey = `option${opt}`
                    return (
                      <div key={opt} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, correctOption: opt })}
                          className={`w-9 h-9 rounded-xl font-black text-xs shrink-0 flex items-center justify-center border-2 transition-all cursor-pointer ${
                            isCorrect
                              ? 'bg-pink-soft border-white text-white shadow-pink scale-105'
                              : 'bg-white/20 border-white/30 text-white hover:bg-white/30'
                          }`}
                          title={`Tandai ${opt} sebagai jawaban benar`}
                        >
                          {opt}
                        </button>
                        <input
                          className="input-field-light text-xs font-medium flex-1"
                          placeholder={`Pilihan ${opt}...`}
                          value={form[fieldKey]}
                          onChange={(e) => setForm({ ...form, [fieldKey]: e.target.value })}
                        />
                        {isCorrect && (
                          <CheckCircle size={18} weight="fill" className="text-emerald-300 shrink-0" />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                  Pembahasan / Penjelasan Jawaban:
                </label>
                <input
                  className="input-field-light text-xs font-normal"
                  placeholder="Langkah perhitungan yang benar..."
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                  Petunjuk / Hint (Opsional):
                </label>
                <input
                  className="input-field-light text-xs font-normal"
                  placeholder="Petunjuk rumus atau konsep awal..."
                  value={form.hint}
                  onChange={(e) => setForm({ ...form, hint: e.target.value })}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={save} className="btn-accent text-xs py-2.5 px-6 font-bold shadow-pink">
                  <FloppyDisk size={18} weight="bold" />
                  <span>Simpan Soal</span>
                </button>
                <button onClick={() => setShowForm(false)} className="btn-outline-white text-xs py-2.5 px-5">
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Exercises List */}
        <div className="space-y-3">
          {allExercises.length === 0 && (
            <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 bg-white">
              <Question size={36} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-600">Belum ada soal latihan.</p>
              <p className="text-xs text-gray-400 mt-1">
                Klik <strong>Tambah Soal</strong> atau <strong>Import CSV</strong> untuk menambahkan soal.
              </p>
            </div>
          )}

          {allExercises.map((ex, i) => {
            const isDefault = i < defaultExercises.length
            const correctOpt = ex.options?.find((o) => o.correct)
            return (
              <div
                key={ex.id}
                className="card-blue flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/20 shadow-md"
              >
                <div className="flex items-start gap-3.5 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-white text-turquoise-dark flex items-center justify-center font-black text-xs shadow-soft shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="badge-pink text-[10px] py-0.5 px-2 font-bold uppercase tracking-wider">
                        {ex.topic}
                      </span>
                      <span className="badge-glass text-[10px] text-white py-0.5 px-2">
                        Pilihan Ganda
                      </span>
                      {isDefault && (
                        <span className="badge-glass text-[10px] text-white/80 py-0.5 px-2">Default</span>
                      )}
                    </div>
                    <p className="text-white text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-line">
                      {ex.question}
                    </p>
                    {ex.options ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2.5">
                        {ex.options.map((opt) => (
                          <div
                            key={opt.label}
                            className={`text-[11px] px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 ${
                              opt.correct
                                ? 'bg-white text-turquoise-deep font-extrabold shadow-sm'
                                : 'bg-white/10 text-white/85'
                            }`}
                          >
                            <span className="font-black">{opt.label}.</span>
                            <span className="truncate">{opt.text}</span>
                            {opt.correct && (
                              <CheckCircle size={13} weight="fill" className="text-emerald-600 shrink-0 ml-auto" />
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-white/70 mt-1">
                        Kunci: <strong className="text-yellow-300">{ex.answerDisplay || ex.answer}</strong>
                      </p>
                    )}
                    {correctOpt && (
                      <p className="text-[11px] text-white/75 mt-1.5">
                        Kunci Jawaban: <strong className="text-yellow-300">{correctOpt.label}. {correctOpt.text}</strong>
                      </p>
                    )}
                  </div>
                </div>

                {!isDefault && (
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                    <button
                      onClick={() => startEdit(ex)}
                      className="text-xs font-bold py-2 px-3.5 rounded-xl bg-white/20 hover:bg-white text-white hover:text-gray-900 transition-colors flex items-center gap-1.5"
                    >
                      <PencilSimple size={14} weight="bold" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => remove(ex.id)}
                      className="text-xs font-bold py-2 px-3 rounded-xl bg-pink-soft/80 hover:bg-pink-soft text-white transition-colors flex items-center gap-1"
                    >
                      <Trash size={14} weight="bold" />
                      <span>Hapus</span>
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
