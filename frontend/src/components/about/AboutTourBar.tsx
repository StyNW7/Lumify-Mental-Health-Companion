import { useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react'
import { aboutFeatures, aboutReturnPath, endTour, featureIndex, readTour, startTour } from '../../lib/aboutTour'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'

function subscribe(onChange: () => void) {
  window.addEventListener('lumify:tour', onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener('lumify:tour', onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Read as a string so React compares snapshots by value. */
const snapshot = () => readTour()?.id ?? ''

/**
 * Shown inside the app while someone tours features from the About page:
 * back to the story, or on to the next feature, without losing their place.
 */
export function AboutTourBar() {
  const id = useSyncExternalStore(subscribe, snapshot, () => '')
  const navigate = useNavigate()
  const { t } = useLang()
  const index = featureIndex(id)
  if (!id || index === -1) return null
  const feature = aboutFeatures[index]
  const next = aboutFeatures[index + 1]

  return (
    <div className="sticky top-[84px] z-20 mb-5 animate-fade-up">
      <div className="flex items-center gap-2 rounded-2xl border border-apricot-200 bg-surface/90 p-1.5 pl-3 shadow-soft backdrop-blur-xl sm:gap-3">
        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-apricot-100 text-apricot-800 sm:flex">
          <Compass className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-xs leading-tight text-ink-secondary">
          <span className="block whitespace-nowrap font-semibold uppercase tracking-[0.12em] text-apricot-700">
            <span className="hidden sm:inline">{t('About tour', 'Tur About')} · </span>
            <span className="sm:hidden">{t('Tour', 'Tur')} </span>
            {index + 1}/{aboutFeatures.length}
          </span>
          <span className="block truncate text-sm font-semibold text-brown-dark">{t(feature.title)}</span>
        </p>
        <button
          type="button"
          onClick={() => navigate(aboutReturnPath(feature.id))}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-brown-dark transition hover:border-apricot-300 hover:bg-cream-tint"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{t('Back to About', 'Kembali ke About')}</span>
          <span className="sm:hidden">About</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (next) {
              startTour(next.id)
              navigate(next.path)
            } else {
              endTour()
              navigate('/about#impact')
            }
          }}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-b from-apricot-400 to-apricot px-3 text-xs font-semibold text-white shadow-apricot-glow transition hover:brightness-105',
          )}
        >
          <span className="hidden max-w-[160px] truncate md:inline">
            {next ? `${t('Next', 'Lanjut')}: ${t(next.short)}` : t('Finish tour', 'Selesai tur')}
          </span>
          <span className="md:hidden">{next ? t('Next', 'Lanjut') : t('Finish', 'Selesai')}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={endTour}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted transition hover:bg-muted hover:text-brown-dark"
          aria-label={t('End the tour', 'Akhiri tur')}
          title={t('End the tour', 'Akhiri tur')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
