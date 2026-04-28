import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Edit3, Plus, Trash2, TrendingUp } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { addScore, deleteScore, editScore } from '../lib/prdFunctions'
import { usePlatform } from '../lib/usePlatform'

export default function ScoresPage() {
  const { state, update } = usePlatform()
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [value, setValue] = useState(30)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const average = useMemo(() => {
    if (!state?.scores.length) return 0
    return Math.round(state.scores.reduce((total, score) => total + score.score_value, 0) / state.scores.length)
  }, [state?.scores])
  const bestScore = state?.scores.length ? Math.max(...state.scores.map(score => score.score_value)) : 0

  if (!state) return null

  function submitScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')

    try {
      update(current => (
        editingId
          ? editScore(current, editingId, value, date)
          : addScore(current, { score_date: date, score_value: value })
      ))
      setEditingId(null)
      setDate(new Date().toISOString().slice(0, 10))
      setValue(30)
      setMessage('Score saved. Latest five scores are kept automatically.')
    } catch (error: any) {
      setMessage(error.message || String(error))
    }
  }

  return (
    <AppShell>
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[.82fr_1.18fr]">
        <div className="bg-[#181713] p-6 text-white">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f7c948]">Stableford entry</p>
          <h1 className="mt-3 text-4xl font-black">Latest five scores</h1>
          <p className="mt-3 text-white/70">Add one score per date. When a sixth score is added, the oldest score is removed automatically.</p>

          <form onSubmit={submitScore} className="mt-8 space-y-4">
            <div>
              <label className="text-sm font-bold text-white/70">Date</label>
              <input
                type="date"
                value={date}
                onChange={event => setDate(event.target.value)}
                className="mt-2 w-full border border-white/20 bg-white/10 px-4 py-3 text-white outline-none"
                required
              />
            </div>
            <div>
              <label className="text-sm font-bold text-white/70">Score value</label>
              <input
                type="number"
                min={1}
                max={45}
                value={value}
                onChange={event => setValue(Number(event.target.value))}
                className="mt-2 w-full border border-white/20 bg-white/10 px-4 py-3 text-white outline-none"
                required
              />
            </div>
            <button type="submit" className="flex w-full items-center justify-center gap-2 bg-[#f7c948] px-5 py-3 font-black text-[#181713]">
              <Plus size={18} />
              {editingId ? 'Update score' : 'Add score'}
            </button>
          </form>
          {message && <p className="mt-4 bg-white/10 p-3 text-sm font-bold">{message}</p>}
        </div>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Stored" value={`${state.scores.length}/5`} />
            <Stat label="Average" value={String(average)} />
            <Stat label="Best" value={String(bestScore)} />
          </div>

          <div className="bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black">Score history</h2>
                <p className="text-sm text-[#6b6253]">Most recent first</p>
              </div>
              <TrendingUp className="text-[#1f3d2b]" />
            </div>
            <div className="mt-5 space-y-3">
              {state.scores.map(score => (
                <div key={score.id} className="grid grid-cols-[1fr_auto] items-center gap-3 border border-black/10 p-4">
                  <div>
                    <p className="text-lg font-black">{score.score_value}</p>
                    <p className="text-sm text-[#6b6253]">{score.score_date}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      title="Edit score"
                      onClick={() => {
                        setEditingId(score.id)
                        setDate(score.score_date)
                        setValue(score.score_value)
                      }}
                      className="grid h-10 w-10 place-items-center border border-black/10"
                    >
                      <Edit3 size={17} />
                    </button>
                    <button
                      type="button"
                      title="Delete score"
                      onClick={() => update(current => deleteScore(current, score.id))}
                      className="grid h-10 w-10 place-items-center bg-[#d95f3d] text-white"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6b6253]">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  )
}
