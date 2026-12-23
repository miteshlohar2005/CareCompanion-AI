import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { MargaretRoomScene } from '@/components/simulation/MargaretRoomScene'

const practiceAreas = [
  {
    number: '01',
    title: 'Communication',
    summary: 'Slow the pace, introduce yourself clearly, and listen for what Margaret is really saying.',
    detail:
      'Practice plain language, warm tone, and patient pauses when someone feels disoriented or unsure about the morning routine.',
  },
  {
    number: '02',
    title: 'Consent',
    summary: 'Offer meaningful choices rather than rushing into a task that feels sudden or unwelcome.',
    detail:
      'Notice when reluctance signals discomfort or confusion, honor a pause or refusal, and check for genuine agreement before continuing.',
  },
  {
    number: '03',
    title: 'Dignity',
    summary: 'Protect personal boundaries, privacy, and Margaret’s sense of autonomy in her own room.',
    detail:
      'Keep the interaction collaborative—preserving warmth, privacy, and respect rather than treating personal care as a checklist.',
  },
]

const sessionSequence = [
  { numeral: 'i.', label: 'Read the context', note: 'Meet Margaret and understand the morning setting.' },
  { numeral: 'ii.', label: 'Open the studio', note: 'Enter a calm, private conversation room.' },
  { numeral: 'iii.', label: 'Hold the conversation', note: 'Write naturally to Margaret via live AI dialogue; voice is pending.' },
  { numeral: 'iv.', label: 'Reflect on practice', note: 'Review communication, consent, and dignity notes.' },
]

export function WelcomePage() {
  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Asymmetric Editorial Scenario Opener */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        aria-labelledby="welcome-heading"
      >
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-terracotta-500" aria-hidden="true" />
            <p className="eyebrow">Scenario 01 &middot; Morning Care</p>
          </div>

          <h1
            id="welcome-heading"
            className="font-serif text-[2.35rem] sm:text-[2.85rem] lg:text-[3.1rem] font-normal leading-[1.1] tracking-[-0.02em] text-charcoal-900 text-balance"
          >
            Every conversation is an opportunity to care.
          </h1>

          <div className="space-y-3 pt-1">
            <p className="eyebrow text-forest-800">Meet Margaret</p>
            <p className="text-[15.5px] leading-[1.68] text-charcoal-700">
              Margaret is eighty-two and lives in a quiet residential care home. With mild memory
              loss, mornings can sometimes feel unfamiliar—and she is hesitant about having a
              shower today when she isn&rsquo;t quite sure how the morning started.
            </p>
            <p className="text-[15px] leading-[1.65] text-charcoal-600">
              There is no script to memorize. Simply step into her room, introduce yourself
              kindly, and practice meeting her where she is.
            </p>
          </div>

          <div className="pt-2 border-t border-ivory-300 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-xs text-charcoal-600">
            <span>
              <strong className="font-medium text-charcoal-900">Duration:</strong>{' '}
              8&ndash;12 min (estimated)
            </span>
            <span>
              <strong className="font-medium text-charcoal-900">Setting:</strong>{' '}
              Residential care room
            </span>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-4">
            <Link to="/simulation">
              <Button size="lg" className="px-6 py-3 font-medium">
                Begin Training
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link
              to="/feedback"
              className="text-sm font-medium text-charcoal-700 hover:text-forest-800 underline underline-offset-4 decoration-ivory-400 hover:decoration-forest-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 rounded-sm py-1"
            >
              Preview reflection
            </Link>
          </div>

          <p className="text-xs text-charcoal-500 leading-relaxed">
            Phase 2 studio: live AI text conversation with Margaret is integrated via the backend.
            Voice recognition and synthesis remain pending for Phase 3.
          </p>
        </div>

        <div className="lg:col-span-7">
          <MargaretRoomScene
            state="idle"
            variant="editorial"
            showCaption
            captionText="Fig. 01 — Margaret seated in her morning care room. Original fictional illustration created for educational training."
          />
        </div>
      </motion.section>

      {/* Editorial Numbered Learning Objectives */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08 }}
        className="pt-10 border-t border-ivory-300 grid lg:grid-cols-12 gap-8 lg:gap-12"
        aria-labelledby="objectives-heading"
      >
        <div className="lg:col-span-4 space-y-3">
          <p className="eyebrow">Learning Objectives</p>
          <h2
            id="objectives-heading"
            className="font-serif text-2xl sm:text-3xl font-normal text-charcoal-900 leading-snug"
          >
            Three principles guiding this morning&rsquo;s visit.
          </h2>
          <p className="text-sm leading-relaxed text-charcoal-600">
            Rather than scoring quick answers, this exercise encourages thoughtful attention to
            how a resident experiences being asked for personal care.
          </p>
        </div>

        <ol className="lg:col-span-8 divide-y divide-ivory-300 border-t border-ivory-300 lg:border-t-0">
          {practiceAreas.map((area) => (
            <li
              key={area.number}
              className="py-6 first:lg:pt-0 grid sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
            >
              <div className="sm:col-span-4 flex items-baseline gap-3">
                <span className="font-serif italic text-xl text-terracotta-600 tabular-nums">
                  {area.number}
                </span>
                <h3 className="font-serif text-2xl font-normal text-charcoal-900">
                  {area.title}
                </h3>
              </div>
              <div className="sm:col-span-8 space-y-1.5">
                <p className="text-[15px] font-medium text-charcoal-900 leading-relaxed">
                  {area.summary}
                </p>
                <p className="text-sm text-charcoal-600 leading-relaxed">
                  {area.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      {/* Quiet Session Flow Strip */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.14 }}
        className="pt-10 border-t border-ivory-300 space-y-6"
        aria-labelledby="sequence-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 id="sequence-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            How a session unfolds
          </h2>
          <p className="text-xs uppercase tracking-[0.14em] text-charcoal-500">
            8&ndash;12 min estimated
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {sessionSequence.map((step) => (
            <div key={step.numeral} className="border-t border-ivory-300 pt-3.5 space-y-1.5">
              <span className="font-serif italic text-base text-forest-800">{step.numeral}</span>
              <h3 className="text-sm font-semibold text-charcoal-900">{step.label}</h3>
              <p className="text-sm text-charcoal-600 leading-relaxed">{step.note}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Accessible Privacy & Fictional Scenario Disclosure */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="rounded-lg border border-ivory-300 bg-ivory-100/75 p-6 sm:p-8"
        aria-labelledby="privacy-heading"
      >
        <div className="grid md:grid-cols-2 gap-6 md:gap-10">
          <div className="space-y-2">
            <h2 id="privacy-heading" className="eyebrow text-forest-800">
              Microphone &amp; Privacy Notice
            </h2>
            <p className="text-sm text-charcoal-700 leading-relaxed">
              Voice features are <strong>pending integration</strong> (Phase 3) and are currently inactive.
              Once enabled, microphone access will be required, and{' '}
              <strong>
                browser-based speech recognition may transmit audio to external speech services
              </strong>{' '}
              operated by your browser vendor. CareCompanion Studio does not guarantee that all
              audio is processed locally. Avoid sharing real resident names or sensitive personal
              information.
            </p>
          </div>
          <div className="space-y-2 md:border-l md:border-ivory-300 md:pl-10">
            <h2 className="eyebrow text-terracotta-700">
              Fictional Educational Prototype
            </h2>
            <p className="text-sm text-charcoal-700 leading-relaxed">
              Margaret is a completely fictional character represented through an original
              illustration. No real residents, photographs, or clinical records are used. This
              independent educational prototype does not provide medical advice and does not claim
              official endorsement by any third-party organization.
            </p>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
