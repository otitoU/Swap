import Link from "next/link";
import { LandingNav } from "@/components/landing/landing-nav";
import { HeroTrade } from "@/components/landing/hero-trade";
import { StepsVein } from "@/components/landing/steps-vein";
import { Veins, VeinRule } from "@/components/landing/veins";

const steps = [
  {
    title: "Say what you can do and what you need",
    body: "List a skill you can offer, like logo design or tax prep. Then add what you are looking for. It takes about two minutes.",
  },
  {
    title: "Get matched with someone nearby",
    body: "We look for people who need your skill and offer the one you want. The best two-way fits come first.",
  },
  {
    title: "Trade, then leave a review",
    body: "Agree on the details in chat and do the work. When you both mark it done, you each earn credits and a review.",
  },
];

const audiences = [
  {
    who: "Small business owners",
    need: "Get a website, photos or bookkeeping without cutting into payroll. Pay with what your business already does well.",
  },
  {
    who: "College students",
    need: "Do real work for real clients and build a portfolio. Get haircuts, tutoring or a ride to the airport in return.",
  },
  {
    who: "Freelancers and creators",
    need: "Fill slow weeks with trades that lead to referrals. Meet the people in town who need what you make.",
  },
];

const faqs = [
  {
    q: "Is it really free?",
    a: "Yes. There are no fees, subscriptions or commissions. You trade your time and skills, and nothing else.",
  },
  {
    q: "What if the person I need does not need my skill?",
    a: "That is what credits are for. Every finished swap earns credits. You can spend them with someone who needs nothing from you right now.",
  },
  {
    q: "How do I know someone will do good work?",
    a: "Every member has reviews from past swaps. You can read them before you agree to anything, and you can block or report anyone.",
  },
  {
    q: "Do I need to be in Little Rock?",
    a: "We are starting in Little Rock so trades can happen in person. Remote skills like design or coding work from anywhere.",
  },
];

const primaryCta =
  "inline-flex items-center rounded-full bg-ink px-6 py-3 font-medium text-stone transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-spark";
const quietLink =
  "font-medium text-ink underline decoration-vein decoration-1 underline-offset-[6px] transition-colors hover:decoration-spark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-spark";

export default function LandingPage() {
  return (
    <div className="min-h-screen text-ink">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="font-display text-3xl leading-none" aria-label="$wap home">
          <span className="mr-px font-sans font-semibold text-spark">$</span>wap
        </Link>
        <LandingNav />
      </header>

      <main>
        <HeroTrade />

        {/* What $wap is, said plainly under the example */}
        <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-32 pt-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
          <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl lg:text-[3.5rem]">
            Trade what you are good at for what you need.
          </h1>
          <div className="lg:pt-2">
            <p className="max-w-md text-lg leading-relaxed text-ink-soft">
              $wap connects people in Little Rock who have skills to share. You build a website,
              someone braids your hair. No money changes hands.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link href="/signup" className={primaryCta}>
                Create a free account
              </Link>
              <a href="#how-it-works" className={quietLink}>
                See how it works
              </a>
            </div>
          </div>
        </section>

        {/* How it works: the vein from the hero runs through the steps */}
        <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-8 px-4 sm:px-6">
          <h2 className="mb-16 font-display text-5xl leading-none sm:text-6xl">How a swap works</h2>
          <StepsVein steps={steps} />
        </section>

        {/* Who it is for */}
        <section className="mx-auto max-w-7xl px-4 pt-40 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
            <h2 className="font-display text-4xl leading-[1.05] sm:text-5xl">
              Built for people with more talent than budget
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-ink-soft lg:pt-2">
              Small businesses make up 99.3% of all companies in Arkansas. Many skip marketing and
              tech help because every dollar goes to staying open. The skills they need are often
              right down the street.
            </p>
          </div>
          <dl className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
            {audiences.map((a, i) => (
              <div key={a.who}>
                <VeinRule variant={i} />
                <dt className="mt-6 font-display text-2xl">{a.who}</dt>
                <dd className="mt-3 leading-relaxed text-ink-soft">{a.need}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* FAQ */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-40 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <h2 className="font-display text-4xl leading-[1.05] sm:text-5xl">Questions people ask first</h2>
          <div className="border-t border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group border-b border-border py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium focus-visible:outline-2 focus-visible:outline-spark">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="text-2xl font-light leading-none text-ink-soft transition-transform duration-200 group-open:rotate-45 group-open:text-spark"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-xl leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing: the vein ends here, at your first trade */}
        <section className="mx-auto mt-40 grid max-w-7xl items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20">
          <div className="flex flex-col justify-center py-6">
            <h2 className="font-display text-5xl leading-[1.02] sm:text-6xl">What could you trade this week?</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Make a profile, list one skill, and see who is looking for it.
            </p>
            <div className="mt-9">
              <Link href="/signup" className={primaryCta}>
                Create a free account
              </Link>
            </div>
          </div>
          <div className="relative min-h-72 overflow-hidden rounded-sm bg-pool" aria-hidden="true">
            <Veins
              className="absolute inset-0 h-full w-full"
              width={700}
              height={460}
              lines={14}
              seed={19}
              eddies={[{ x: 0.66, y: 0.5, r: 0.14 }]}
            />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path
                d="M0 72 C 18 60, 30 78, 46 64 S 58 46, 66 50"
                fill="none"
                stroke="var(--spark)"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span className="absolute left-[66%] top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-spark ring-4 ring-pool" />
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-32 flex max-w-7xl flex-col gap-2 border-t border-border px-4 py-10 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span className="font-display text-xl text-ink">
          <span className="mr-px font-sans font-semibold text-spark">$</span>wap
        </span>
        <span>Made in Little Rock, Arkansas.</span>
      </footer>
    </div>
  );
}
