import { FeatureRibbon, Hero, WhySection } from '../../components/landing/Hero'
import {
  EcosystemSection,
  FeaturesSection,
  FinalCTA,
  FrameworkSection,
  ImpactSection,
  InclusiveSection,
  JourneySection,
  SafetySection,
  SupportSection,
} from '../../components/landing/Sections'
import { SolutionMapSection } from '../../components/landing/Mapping'

/**
 * The Lumify story, in the order of the Lumify deck: the problem, the
 * Detect · Support · Grow framework, how it works, the ecosystem, then trust,
 * impact and next steps.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <FeatureRibbon />
      <WhySection />
      <SolutionMapSection />
      <FrameworkSection />
      <JourneySection />
      <EcosystemSection />
      <FeaturesSection />
      <InclusiveSection />
      <SafetySection />
      <ImpactSection />
      <SupportSection />
      <FinalCTA />
    </>
  )
}
