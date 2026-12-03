import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { saveCustomDiagnostic, loadCustomDiagnostic } from '../../services/api'
import { parseDiagnosticCSV } from '../../utils/csvParser'
import {
  Stethoscope,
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
  WarningCircle,
} from '@phosphor-icons/react'

const MIN_DIAGNOSTIC_QUESTIONS = 3
const MAX_DIAGNOSTIC_QUESTIONS = 10

const emptyForm = {
  topic: 'Persentase & Diskon',
  subtest: 'Pengetahuan Kuantitatif',
  type: 'multiple_choice',
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
  explanation: '',
}

export default function AdminDiagnostic() {
  const [questions, setQuestions] = useState(() => {
    return JSON.parse(localStorage.getItem('numeracy_custom_diagnostic') || '[]')
  })
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const fileRef = useRef(null)

  // Load fresh diagnostic questions from server on mount
  useEffect(() => {
    loadCustomDiagnostic().then((serverQuestions) => {
      if (serverQuestions) setQuestions(serverQuestions)
    })
  }, [])

  const persistQuestions = async (updated) => {
    const capped = updated.slice(0, MAX_DIAGNOSTIC_QUESTIONS)
    setQuestions(capped)
    await saveCustomDiagnostic(capped)
  }

  const save = async () => {
    if (!form.question.trim()) {
      alert('Pertanyaan soal diagnostik wajib diisi!')
      return
    }
    if (!form.optionA.trim() || !form.optionB.trim() || !form.optionC.trim() || !form.optionD.trim()) {
      alert('Semua pilihan jawaban (A, B, C, D) wajib diisi!')
      return
    }
    if (editId === null && questions.length >= MAX_DIAGNOSTIC_QUESTIONS) {
      alert(`Maksimal soal diagnostik adalah ${MAX_DIAGNOSTIC_QUESTIONS} soal!`)
      return
    }

    const payload = {
      id: editId !== null ? editId : Date.now(),
      topic: form.topic.trim() || 'Pengetahuan Kuantitatif',
      subtest: form.subtest.trim() || 'Pengetahuan Kuantitatif',
      type: 'multiple_choice',
      question: form.question.trim(),
      options: [
        { label: 'A', text: form.optionA.trim(), correct: form.correctOption === 'A' },
        { label: 'B', text: form.optionB.trim(), correct: form.correctOption === 'B' },
        { label: 'C', text: form.optionC.trim(), correct: form.correctOption === 'C' },
        { label: 'D', text: form.optionD.trim(), correct: form.correctOption === 'D' },
      ],
      explanation: form.explanation.trim() || 'Pembahasan telah disediakan.',
    }

    let updated
    if (editId !== null) {
      updated = questions.map((q) => (q.id === editId ? payload : q))
    } else {
      updated = [...questions, payload]
    }

    await persistQuestions(updated)
    setForm(emptyForm)
    setEditId(null)
    setShowForm(false)
  }

  const remove = async (id) => {
    if (questions.length <= MIN_DIAGNOSTIC_QUESTIONS) {
      const proceed = confirm(
        `Soal diagnostik disarankan minimal ${MIN_DIAGNOSTIC_QUESTIONS} soal. Jika dihapus, tes diagnostik akan berstatus belum siap hingga minimal ${MIN_DIAGNOSTIC_QUESTIONS} soal terpenuhi. Tetap hapus?`
      )
      if (!proceed) return
    } else if (!confirm('Hapus soal diagnostik ini?')) {
      return
    }
    const updated = questions.filter((q) => q.id !== id)
    await persistQuestions(updated)
  }

  const startEdit = (q) => {
    const optA = q.options?.find((o) => o.label === 'A')?.text || ''
    const optB = q.options?.find((o) => o.label === 'B')?.text || ''
    const optC = q.options?.find((o) => o.label === 'C')?.text || ''
    const optD = q.options?.find((o) => o.label === 'D')?.text || ''
    const correctOpt = q.options?.find((o) => o.correct)?.label || 'A'

    setForm({
      topic: q.topic || 'Persentase & Diskon',
      subtest: q.subtest || 'Pengetahuan Kuantitatif',
      type: 'multiple_choice',
      question: q.question || '',
      optionA: optA,
      optionB: optB,
      optionC: optC,
      optionD: optD,
      correctOption: correctOpt,
      explanation: q.explanation || '',
    })
    setEditId(q.id)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCSVImport = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const parsed = parseDiagnosticCSV(evt.target.result)
        if (parsed.length === 0) {
          alert('File CSV tidak memiliki baris data soal diagnostik yang valid atau format header tidak sesuai.')
          return
        }

        const remainingSlots = MAX_DIAGNOSTIC_QUESTIONS - questions.length
        if (remainingSlots <= 0) {
          alert(`Slot sudah penuh! Maksimal ${MAX_DIAGNOSTIC_QUESTIONS} soal diagnostik.`)
          return
        }

        const toAdd = parsed.slice(0, remainingSlots)
        const updated = [...questions, ...toAdd]
        await persistQuestions(updated)

        if (parsed.length > remainingSlots) {
          alert(
            `Berhasil mengimpor ${toAdd.length} soal diagnostik (dibatasi maksimal ${MAX_DIAGNOSTIC_QUESTIONS} soal total). ${parsed.length - toAdd.length} soal sisanya dilewati.`
          )
        } else {
          alert(`Berhasil mengimpor ${toAdd.length} soal diagnostik baru dari CSV!`)
        }
      } catch (err) {
        alert('Gagal membaca file CSV: ' + err.message)
      } finally {
        if (fileRef.current) fileRef.current.value = ''
      }
    }
    reader.readAsText(file)
  }

  const clearAllDiagnostic = async () => {
    if (window.confirm(`Yakin ingin menghapus seluruh ${questions.length} soal diagnostik?`)) {
      await persistQuestions([])
      alert('Semua soal diagnostik berhasil dihapus.')
    }
  }

  const isReady = questions.length >= MIN_DIAGNOSTIC_QUESTIONS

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
          <span className="badge-pink text-xs font-bold">
            Soal Diagnostik ({questions.length}/{MAX_DIAGNOSTIC_QUESTIONS})
          </span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 pt-6 sm:pt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-roboto text-gray-900 tracking-tight flex items-center gap-2">
              <Stethoscope size={28} weight="bold" className="text-turquoise" />
              <span>Kelola Soal Diagnostik</span>
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-1">
              Minimal <strong>{MIN_DIAGNOSTIC_QUESTIONS} soal</strong> dan maksimal <strong>{MAX_DIAGNOSTIC_QUESTIONS} soal</strong> pilihan ganda untuk mengukur kemampuan awal siswa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {questions.length > 0 && (
              <button
                onClick={clearAllDiagnostic}
                className="text-xs py-2 px-3 font-bold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                title="Hapus semua soal diagnostik"
              >
                <Trash size={16} weight="bold" />
                <span>Bersihkan ({questions.length})</span>
              </button>
            )}

            <a
              href="/template_diagnostic.csv"
              download="template_diagnostic.csv"
              className="text-xs py-2 px-3 font-bold rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
              title="Download template CSV soal diagnostik"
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
              disabled={questions.length >= MAX_DIAGNOSTIC_QUESTIONS}
              className="btn-accent text-xs py-2.5 px-4 font-bold shadow-pink flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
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
              disabled={questions.length >= MAX_DIAGNOSTIC_QUESTIONS}
              className="btn-primary text-xs py-2.5 px-4 font-bold flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
            >
              <Plus size={18} weight="bold" />
              <span>Tambah Soal</span>
            </button>
          </div>
        </div>

        {/* Status Kuota Banner (Minimal 3, Maksimal 10) */}
        <div
          className={`mb-6 p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isReady
              ? 'bg-turquoise-surface/70 border-turquoise/30 text-turquoise-deep'
              : 'bg-pink-light/60 border-pink-soft/40 text-pink-hover'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2.5 text-xs font-bold">
            {isReady ? (
              <CheckCircle size={20} weight="fill" className="text-turquoise shrink-0" />
            ) : (
              <WarningCircle size={20} weight="fill" className="text-pink-soft shrink-0" />
            )}
            <span>
              {isReady
                ? `Tes diagnostik siap digunakan (${questions.length} dari ${MAX_DIAGNOSTIC_QUESTIONS} soal terisi).`
                : `Minimal ${MIN_DIAGNOSTIC_QUESTIONS} soal diperlukan agar tes diagnostik aktif untuk siswa (saat ini: ${questions.length}/${MIN_DIAGNOSTIC_QUESTIONS} minimal).`}
            </span>
          </div>
          <span className="text-xs font-black px-3 py-1 rounded-full bg-white shadow-sm shrink-0 self-start sm:self-auto">
            {questions.length} / {MAX_DIAGNOSTIC_QUESTIONS} Soal
          </span>
        </div>

        {/* CSV Format Guide Card */}
        <div className="card-inner-white mb-6 border-2 border-turquoise/20">
          <div className="flex items-center gap-2 font-bold text-gray-800 text-xs mb-2">
            <FileCsv size={20} weight="bold" className="text-pink-soft" />
            <span>Format Kolom CSV untuk Import Soal Diagnostik (Pilihan Ganda):</span>
          </div>
          <code className="text-xs font-mono bg-turquoise-light/50 p-2.5 rounded-xl block text-turquoise-deep font-semibold overflow-x-auto">
            topic,subtest,question,optionA,optionB,optionC,optionD,correctOption,explanation
          </code>
          <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
            Contoh baris data: <br />
            <code className="text-[10px] text-gray-600 font-mono">
              Persentase &amp; Diskon,Pengetahuan Kuantitatif,"Diskon 25% dari Rp200.000 adalah?",Rp150.000,Rp175.000,Rp160.000,Rp125.000,A,200.000 - 50.000 = Rp150.000
            </code>
          </p>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="card-blue mb-8 border-2 border-white/30 shadow-2xl animate-pop-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-roboto text-white flex items-center gap-2">
                <Stethoscope size={22} weight="bold" />
                <span>{editId !== null ? 'Edit Soal Diagnostik' : 'Tambah Soal Diagnostik Baru'}</span>
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                    Topik / Kategori *:
                  </label>
                  <input
                    className="input-field-light text-xs font-semibold"
                    placeholder="Contoh: Persentase & Diskon"
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                    Subtes:
                  </label>
                  <input
                    className="input-field-light text-xs font-semibold"
                    placeholder="Contoh: Pengetahuan Kuantitatif"
                    value={form.subtest}
                    onChange={(e) => setForm({ ...form, subtest: e.target.value })}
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
                  Pertanyaan Soal Diagnostik *:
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

        {/* Questions List */}
        <div className="space-y-3">
          {questions.length === 0 && (
            <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 bg-white">
              <Question size={36} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-600">Belum ada soal diagnostik.</p>
              <p className="text-xs text-gray-400 mt-1">
                Tambahkan minimal <strong>{MIN_DIAGNOSTIC_QUESTIONS} soal</strong> (maksimal {MAX_DIAGNOSTIC_QUESTIONS} soal) melalui tombol <strong>Tambah Soal</strong> atau <strong>Import CSV</strong>.
              </p>
            </div>
          )}

          {questions.map((q, i) => {
            const correctOpt = q.options?.find((o) => o.correct)
            return (
              <div
                key={q.id}
                className="card-blue flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/20 shadow-md"
              >
                <div className="flex items-start gap-3.5 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-white text-turquoise-dark flex items-center justify-center font-black text-xs shadow-soft shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="badge-pink text-[10px] py-0.5 px-2 font-bold uppercase tracking-wider">
                        {q.topic}
                      </span>
                      <span className="badge-glass text-[10px] text-white py-0.5 px-2">
                        Pilihan Ganda
                      </span>
                      {q.subtest && (
                        <span className="badge-glass text-[10px] text-white/80 py-0.5 px-2">
                          {q.subtest}
                        </span>
                      )}
                    </div>
                    <p className="text-white text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-line">
                      {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2.5">
                      {q.options?.map((opt) => (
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
                    {correctOpt && (
                      <p className="text-[11px] text-white/75 mt-1.5">
                        Kunci Jawaban: <strong className="text-yellow-300">{correctOpt.label}. {correctOpt.text}</strong>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    onClick={() => startEdit(q)}
                    className="text-xs font-bold py-2 px-3.5 rounded-xl bg-white/20 hover:bg-white text-white hover:text-gray-900 transition-colors flex items-center gap-1.5"
                  >
                    <PencilSimple size={14} weight="bold" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => remove(q.id)}
                    className="text-xs font-bold py-2 px-3 rounded-xl bg-pink-soft/80 hover:bg-pink-soft text-white transition-colors flex items-center gap-1"
                  >
                    <Trash size={14} weight="bold" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
