import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChapterRail } from '../../components/about/shared'
import { AnswerChapter, FactsHero, JoyChapter, NightClimax, ProblemChapter, ResearchChapter } from '../../components/about/Story'
import { SolutionChapter } from '../../components/about/Solution'
import { ClosingChapter, ImpactChapter, SdgChapter } from '../../components/about/Impact'
import { useLang } from '../../i18n'

/**
 * The story behind Lumify, told the way the deck tells it: the facts, the
 * problem, the research, Joy, the 2 a.m. question, then Lumify, its features
 * (each one opens live), the impact, the SDGs and the close.
 */
export default function About() {
  const [params] = useSearchParams()
  const { t } = useLang()

  useEffect(() => {
    const previous = document.title
    document.title = t('About Lumify · The story behind it', 'Tentang Lumify · Cerita di baliknya')
    return () => {
      document.title = previous
    }
  }, [t])

  return (
    <>
      <ChapterRail />
      <FactsHero />
      <ProblemChapter />
      <ResearchChapter />
      <JoyChapter />
      <NightClimax />
      <AnswerChapter />
      <SolutionChapter initialId={params.get('feature')} />
      <ImpactChapter />
      <SdgChapter />
      <ClosingChapter />
    </>
  )
}
