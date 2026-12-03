export const diagnosticQuestions = []

export function calculateLevel(score) {
  if (score < 40) return { level: 'Dasar', color: 'red', emoji: '🔴', recommendation: 'Mulai dari materi Persentase & Diskon untuk membangun fondasi numerasi.' }
  if (score < 100) return { level: 'Menengah', color: 'yellow', emoji: '🟡', recommendation: 'Perkuat pemahaman dengan berlatih soal Rata-rata dan Perbandingan.' }
  return { level: 'Lanjut', color: 'green', emoji: '🟢', recommendation: 'Hebat! Coba tantang dirimu dengan soal latihan kontekstual yang lebih kompleks.' }
}
