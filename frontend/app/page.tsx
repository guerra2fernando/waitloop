import {
  AnalyticsSection,
  DogfoodSection,
  FALLBACK,
  FAQSection,
  FinalCTA,
  Footer,
  Hero,
  HowItWorks,
  LeakSection,
  Marquee,
} from "@/components/marketing";
import { safePublicProject } from "@/lib/api";
import type { PublicProject } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await safePublicProject("waitloop");
  const project = (data as PublicProject | null) ?? FALLBACK;

  return (
    <main className="flex-1">
      <Hero project={project} />
      <Marquee />
      <LeakSection />
      <HowItWorks />
      <AnalyticsSection />
      <DogfoodSection project={project} />
      <FAQSection />
      <FinalCTA project={project} />
      <Footer />
    </main>
  );
}
