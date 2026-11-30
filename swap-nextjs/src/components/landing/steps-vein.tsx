import { Check, Star } from "lucide-react";
import { Veins } from "./veins";

type Step = { title: string; body: string };

const card =
  "rounded-[10px] border border-border bg-bg-card p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]";

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-bg-elevated px-2.5 py-1 text-sm text-ink">{children}</span>;
}

function ProfileCard() {
  return (
    <div className={card}>
      <p className="text-sm text-ink-soft">I can offer</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Chip>Web design</Chip>
        <Chip>Logo design</Chip>
      </div>
      <p className="mt-5 text-sm text-ink-soft">I am looking for</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Chip>Box braids</Chip>
      </div>
    </div>
  );
}

const MATCHES = [
  { score: 92, who: "Dre", what: "Box braids", top: true },
  { score: 81, who: "Kim", what: "Hair color", top: true },
  { score: 64, who: "Ana", what: "Twists", top: false },
];

function MatchCard() {
  return (
    <div className={card}>
      <p className="text-sm text-ink-soft">Best two-way fits</p>
      <ul className="mt-3 space-y-2.5">
        {MATCHES.map((m) => (
          <li key={m.who} className="flex items-center gap-3">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-md text-sm font-semibold ${
                m.top ? "bg-ink text-stone" : "bg-bg-elevated text-ink-soft"
              }`}
            >
              {m.score}
            </span>
            <span className="text-ink">{m.who}</span>
            <span className="ml-auto text-sm text-ink-soft">{m.what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DoneCard() {
  return (
    <div className={card}>
      <p className="flex items-center gap-2 font-medium text-ink">
        <Check className="h-4 w-4 text-spark" aria-hidden="true" />
        Swap complete
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Dre marked the braids done. You marked the website done.
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <span className="flex gap-0.5" aria-label="Five stars">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="h-4 w-4 fill-spark text-spark" aria-hidden="true" />
          ))}
        </span>
        <span className="text-sm text-ink">+40 credits</span>
      </div>
    </div>
  );
}

const ART = [
  { Card: ProfileCard, slab: "left-0 top-0 h-[78%] w-[72%]", place: "right-0 bottom-0 w-[74%]", seed: 11 },
  { Card: MatchCard, slab: "right-0 top-[8%] h-[84%] w-[64%]", place: "left-0 top-[16%] w-[76%]", seed: 3 },
  { Card: DoneCard, slab: "left-[10%] bottom-0 h-[70%] w-[78%]", place: "right-0 top-0 w-[76%]", seed: 29 },
];

/** A slab of blue marble with a card from the app resting across its edge */
function Art({ i }: { i: number }) {
  const { Card, slab, place, seed } = ART[i];
  return (
    <div className="relative h-72 sm:h-80">
      <div className={`absolute overflow-hidden rounded-sm bg-pool ${slab}`}>
        <Veins className="h-full w-full" width={480} height={360} lines={11} seed={seed} eddies={[{ x: 0.6, y: 0.45, r: 0.15 }]} />
      </div>
      <div className={`absolute ${place}`}>
        <Card />
      </div>
    </div>
  );
}

/** The trade vein continues down the page and joins the three steps */
export function StepsVein({ steps }: { steps: Step[] }) {
  return (
    <ol>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 sm:gap-x-8">
            {/* Node and the vein down to the next step */}
            <div className="flex flex-col items-center">
              <span className="mt-5 h-3 w-3 shrink-0 rounded-full bg-spark ring-4 ring-stone" aria-hidden="true" />
              {!last && (
                <svg viewBox="0 0 40 100" preserveAspectRatio="none" className="w-10 flex-1" aria-hidden="true">
                  <path
                    d={i % 2 ? "M20 0 C6 22 34 44 20 62 S 14 92 20 100" : "M20 0 C34 22 6 44 20 62 S 26 92 20 100"}
                    fill="none"
                    stroke="var(--spark)"
                    strokeOpacity="0.55"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
            </div>

            <div className={`grid items-start gap-10 md:grid-cols-2 md:gap-16 ${last ? "" : "pb-24"}`}>
              <div className={i % 2 ? "md:order-2" : ""}>
                <span className="font-display text-6xl leading-none text-spark" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-display text-3xl leading-tight text-ink sm:text-4xl">{step.title}</h3>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">{step.body}</p>
              </div>
              <Art i={i} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
