import { LumifyBear } from '../../components/ui/LumifyBear'
import { ButtonLink } from '../../components/ui/Button'
import { useLang } from '../../i18n'

export default function NotFound() {
  const { t } = useLang()
  return (
    <section className="container-lumify flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <LumifyBear pose="thinking" className="mb-5 w-28" />
      <p className="font-serif text-[72px] leading-none text-apricot/50">404</p>
      <h1 className="mt-4 heading-serif text-[32px] sm:text-[40px]">
        {t('This page could not be found.', 'Halaman ini tidak ditemukan.')}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-secondary">
        {t(
          'The page you were looking for may have moved. Everything else is still where you left it.',
          'Halaman yang kamu cari mungkin sudah dipindahkan. Semua yang lain masih di tempatnya.',
        )}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/" size="lg">
          {t('Back to home', 'Kembali ke beranda')}
        </ButtonLink>
        <ButtonLink to="/#support" variant="secondary" size="lg">
          {t('Get support', 'Cari dukungan')}
        </ButtonLink>
      </div>
    </section>
  )
}
