import Link from 'next/link';
import { PageShell } from '@/components/site-shell';

const pillars = [
  {
    title: 'Prevent',
    description:
      'Time-locked custody windows and witness requirements stop unauthorized access before it happens.',
    accent: 'from-red-500/20 to-transparent',
    dot: 'bg-red-400',
  },
  {
    title: 'Detect',
    description:
      'Continuous anomaly monitoring surfaces violations across every center before exam day.',
    accent: 'from-amber-500/20 to-transparent',
    dot: 'bg-amber-400',
  },
  {
    title: 'Prosecute',
    description:
      'Cryptographic hash chains create undeniable proof of who held each bundle, and when.',
    accent: 'from-emerald-500/20 to-transparent',
    dot: 'bg-emerald-400',
  },
];

const flow = [
  { step: '01', title: 'Register', detail: 'Device-bound identity with ECDSA key pair' },
  { step: '02', title: 'Seal', detail: 'Time-locked bundle with custody policy' },
  { step: '03', title: 'Handover', detail: 'Signed QR transfer — fully offline' },
  { step: '04', title: 'Enforce', detail: 'Policy engine denies out-of-window access' },
  { step: '05', title: 'Sync', detail: 'Events reconcile when connectivity returns' },
];

export default function HomePage() {
  return (
    <PageShell active="/">
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pt-28">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px] pulse-glow" />

        <div className="relative mx-auto max-w-4xl text-center">
          <p className="animate-fade-up mb-6 text-xs font-medium uppercase tracking-[0.25em] text-emerald-400/80">
            Exam Security Infrastructure
          </p>
          <h1 className="animate-fade-up animate-fade-up-delay-1 text-5xl font-bold leading-[1.1] tracking-tight md:text-7xl">
            <span className="text-gradient">Cryptographic custody</span>
            <br />
            <span className="text-white">for every exam paper.</span>
          </h1>
          <p className="animate-fade-up animate-fade-up-delay-2 mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
            Paper-Trail Protocol secures the last mile of exam logistics — from vault to
            hall — with offline-first handoffs that work where the internet does not.
          </p>
          <div className="animate-fade-up animate-fade-up-delay-3 mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/dashboard" className="btn-primary">
              Official Console
            </Link>
            <Link href="/admin" className="btn-secondary">
              Admin Overview
            </Link>
          </div>
        </div>

        {/* Stats strip */}
        <div className="mx-auto mt-20 grid max-w-3xl grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/5">
          {[
            ['Zero', 'Internet required for handoff'],
            ['100%', 'Signature verified locally'],
            ['Full', 'Chain-of-custody audit trail'],
          ].map(([value, label]) => (
            <div key={label} className="glass px-6 py-5 text-center">
              <div className="text-2xl font-bold text-white">{value}</div>
              <div className="mt-1 text-xs text-zinc-500">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-12 max-w-xl">
          <h2 className="text-2xl font-bold text-white md:text-3xl">Three layers of defense</h2>
          <p className="mt-3 text-zinc-400">
            Shrink the attack surface, alert before leaks spread, and produce evidence if
            they still occur.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="group relative overflow-hidden rounded-2xl border border-white/8 bg-gradient-to-b p-8 transition hover:border-white/15"
              style={{ backgroundImage: `linear-gradient(to bottom, var(--tw-gradient-stops))` }}
            >
              <div className={`absolute inset-0 bg-gradient-to-b ${pillar.accent} opacity-50`} />
              <div className="relative">
                <div className={`mb-4 h-2 w-2 rounded-full ${pillar.dot}`} />
                <h3 className="text-xl font-semibold text-white">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{pillar.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="border-y border-white/5 bg-black/20 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white md:text-3xl">End-to-end process</h2>
              <p className="mt-3 max-w-lg text-zinc-400">
                Every custody transfer is signed, chained, and stored — online or offline.
              </p>
            </div>
            <Link href="/dashboard" className="btn-secondary w-fit">
              Try the console →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {flow.map((item, i) => (
              <div key={item.step} className="glass rounded-xl p-5">
                <div className="mb-3 font-mono text-xs text-emerald-400/70">{item.step}</div>
                <h3 className="font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-zinc-500">{item.detail}</p>
                {i < flow.length - 1 && (
                  <div className="mt-4 hidden h-px bg-gradient-to-r from-white/10 to-transparent lg:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="glass-strong relative overflow-hidden rounded-3xl p-12 text-center md:p-16">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-blue-500/5" />
          <div className="relative">
            <h2 className="text-3xl font-bold text-white md:text-4xl">
              Secure the chain. Protect the exam.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-zinc-400">
              From printing press to exam hall — every handoff cryptographically verified,
              every violation detectable.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/dashboard" className="btn-primary">
                Open Official Console
              </Link>
              <Link href="/admin" className="btn-secondary">
                View Admin Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
