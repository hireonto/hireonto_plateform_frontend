import { CheckCircle2, Star } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { HireOntoMark } from '../../components/brand'
import { Button, Card, Field, Textarea, cn } from '../../components/ui'
import { api, errMsg } from '../../lib/api'

const LABELS = ['', 'Strong no', 'Lean no', 'Neutral', 'Lean yes', 'Strong yes']

export default function GuestReview() {
  const { token = '' } = useParams()
  const [score, setScore] = useState(0)
  const [hover, setHover] = useState(0)
  const [comments, setComments] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await api('/guest/reviews', { body: { token, score, comments: comments.trim() || undefined }, auth: 'none' })
      setDone(true)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const shown = hover || score

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <Card strong className="animate-in w-full max-w-md p-7 sm:p-9">
        <div className="flex items-center gap-3">
          <HireOntoMark />
          <div>
            <div className="text-sm font-semibold text-white">Guest interview review</div>
            <div className="text-xs text-white/45">You've been invited to share your assessment</div>
          </div>
        </div>
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto size-12 text-emerald-400" />
            <h2 className="mt-4 text-lg font-semibold text-white">Thanks for your review</h2>
            <p className="mt-1 text-sm text-white/55">The hiring team can see it now. You can close this tab.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-6">
            <div className="text-center">
              <div className="text-sm text-white/70">Overall, how did the candidate do?</div>
              <div className="mt-4 flex justify-center gap-1.5" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHover(n)}
                    onClick={() => setScore(n)}
                    className="transition-transform hover:scale-110"
                    aria-label={LABELS[n]}
                  >
                    <Star className={cn('size-9', n <= shown ? 'fill-amber-300 text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,.5)]' : 'text-white/20')} />
                  </button>
                ))}
              </div>
              <div className="mt-2 h-5 text-sm font-medium text-amber-200">{LABELS[shown]}</div>
            </div>
            <Field label="Comments">
              <Textarea rows={5} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="What stood out? Any concerns?" />
            </Field>
            {error && <div className="text-sm text-rose-300">{error}</div>}
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!score} loading={loading}>
              Submit review
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
