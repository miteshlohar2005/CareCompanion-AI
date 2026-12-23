import type { SessionStateResponse } from '@/services/api'

const PAGE_WIDTH = 612
const PAGE_HEIGHT = 792
const MARGIN_X = 50
const TOP_Y = 742
const BOTTOM_Y = 56
const MAX_LINE_CHARS = 88

function toPdfSafeText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text: string, maxChars: number): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  const words = cleaned.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (!current) {
      current = word
      continue
    }
    if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function formatDuration(seconds: number | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return 'N/A'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function formatCostLabel(session: SessionStateResponse): string {
  if (
    session.estimatedCost?.status === 'available' &&
    typeof session.estimatedCost.amountUsd === 'number'
  ) {
    return `$${session.estimatedCost.amountUsd.toFixed(6)} USD (estimated API cost, not actual billed cost)`
  }
  return 'Cost unavailable (model pricing not configured)'
}

interface PdfLine {
  text: string
  size: number
  bold?: boolean
  spaceAfter?: number
}

function buildReportLines(session: SessionStateResponse): PdfLine[] {
  const evaluation = session.evaluation
  const lines: PdfLine[] = []

  const pushWrapped = (text: string, size = 10, bold = false, indent = '', spaceAfter = 2) => {
    const wrapped = wrapText(text, Math.max(40, Math.floor(MAX_LINE_CHARS * (10 / size)) - indent.length))
    wrapped.forEach((line, idx) => {
      lines.push({
        text: `${indent}${line}`,
        size,
        bold,
        spaceAfter: idx === wrapped.length - 1 ? spaceAfter : 1,
      })
    })
  }

  const pushSection = (title: string) => {
    lines.push({ text: '', size: 8, spaceAfter: 4 })
    pushWrapped(title.toUpperCase(), 11, true, '', 4)
  }

  pushWrapped('CareCompanion Studio', 20, true, '', 2)
  pushWrapped('Training Reflection Report', 13, false, '', 6)
  pushWrapped(`Scenario: Scenario 01 - Morning Care with Margaret`, 10, false, '', 2)
  pushWrapped(`Session ID: ${session.sessionId}`, 9, false, '', 2)
  pushWrapped(
    `Date: ${new Date(session.endedAt || session.createdAt).toLocaleString('en-US')}`,
    9,
    false,
    '',
    2
  )
  pushWrapped(
    `Duration: ${formatDuration(session.durationSeconds)} | Messages: ${session.messageCount} | Final Emotion: ${session.emotionalState} | Final Consent: ${session.consentStatus}`,
    9,
    false,
    '',
    2
  )
  pushWrapped(`Estimated Cost: ${formatCostLabel(session)}`, 9, false, '', 6)

  if (!evaluation) {
    pushSection('Evaluation Status')
    pushWrapped('No AI evaluation is available for this session yet.')
  } else {
    pushSection('Overall Performance')
    pushWrapped(
      evaluation.overallScore !== null
        ? `Overall Score: ${evaluation.overallScore} / 100`
        : 'Overall Score: Not assessed (insufficient evidence)',
      12,
      true,
      '',
      3
    )
    pushWrapped(evaluation.summary, 10, false, '', 4)

    pushSection('Category Scores')
    for (const cat of evaluation.categories) {
      const scoreText =
        cat.assessed && cat.score !== null
          ? `${cat.score} / ${cat.maxScore}`
          : 'Not assessed'
      pushWrapped(`${cat.label}: ${scoreText}`, 10, true, '', 1)
      pushWrapped(cat.explanation, 9, false, '  ', 3)
    }

    pushSection('What Went Well')
    if (evaluation.whatWentWell.length === 0) {
      pushWrapped('None recorded.', 9, false, '  ', 2)
    } else {
      evaluation.whatWentWell.forEach((item) => pushWrapped(`- ${item}`, 9, false, '  ', 2))
    }

    pushSection('Opportunities for Improvement')
    if (evaluation.opportunitiesForImprovement.length === 0) {
      pushWrapped('None recorded.', 9, false, '  ', 2)
    } else {
      evaluation.opportunitiesForImprovement.forEach((item) =>
        pushWrapped(`- ${item}`, 9, false, '  ', 2)
      )
    }

    if (evaluation.suggestedAlternativePhrases.length > 0) {
      pushSection('Suggested Alternative Phrases')
      for (const phrase of evaluation.suggestedAlternativePhrases) {
        pushWrapped(`Moment: ${phrase.moment}`, 9, true, '  ', 1)
        pushWrapped(`Suggested: "${phrase.suggested}"`, 9, false, '    ', 1)
        pushWrapped(`Why: ${phrase.reason}`, 9, false, '    ', 3)
      }
    }

    if (evaluation.evidence.length > 0) {
      pushSection('Conversation Evidence')
      for (const ev of evaluation.evidence) {
        pushWrapped(`[${ev.category}] "${ev.excerpt}"`, 9, true, '  ', 1)
        pushWrapped(ev.explanation, 9, false, '    ', 3)
      }
    }

    pushSection('Safety Observations')
    if (evaluation.safetyConcerns.length === 0) {
      pushWrapped('No safety concerns flagged.', 9, false, '  ', 2)
    } else {
      evaluation.safetyConcerns.forEach((item) => pushWrapped(`- ${item}`, 9, false, '  ', 2))
    }

    if (evaluation.recommendedNextSteps.length > 0) {
      pushSection('Recommended Next Steps')
      evaluation.recommendedNextSteps.forEach((item) => pushWrapped(`- ${item}`, 9, false, '  ', 2))
    }

    if (evaluation.trainerSupportRecommendation) {
      pushSection('Trainer Support Guidance')
      pushWrapped(evaluation.trainerSupportRecommendation, 9, false, '  ', 2)
    }

    if (session.tokenUsage) {
      pushSection('API Token Usage')
      pushWrapped(
        `Model: ${session.tokenUsage.model} | Conversation: ${session.tokenUsage.conversation.totalTokens} tokens | Evaluation: ${session.tokenUsage.evaluation.totalTokens} tokens | Total: ${session.tokenUsage.total.totalTokens} tokens`,
        9,
        false,
        '  ',
        2
      )
    }
  }

  pushSection('Educational Simulation Disclaimer')
  pushWrapped(
    'CareCompanion Studio is a fictional educational training prototype. Margaret is a fictional character. This report is generated for learning reflection only and does not constitute medical advice, clinical certification, or official endorsement. Browser speech recognition (when used) may transmit audio to external browser-vendor services.',
    8,
    false,
    '',
    2
  )

  return lines
}

function paginateLines(lines: PdfLine[]): PdfLine[][] {
  const pages: PdfLine[][] = []
  let currentPage: PdfLine[] = []
  let y = TOP_Y

  for (const line of lines) {
    const lineHeight = line.size + 4 + (line.spaceAfter ?? 0)
    if (y - lineHeight < BOTTOM_Y && currentPage.length > 0) {
      pages.push(currentPage)
      currentPage = []
      y = TOP_Y
    }
    currentPage.push(line)
    y -= lineHeight
  }

  if (currentPage.length > 0) {
    pages.push(currentPage)
  }
  return pages
}

export function buildTrainingReportPdfBytes(session: SessionStateResponse): Uint8Array {
  const pages = paginateLines(buildReportLines(session))
  const objects: string[] = []

  // Object 1: Catalog (placeholder, updated once page count is known)
  objects.push('')
  // Object 2: Pages (placeholder)
  objects.push('')
  // Object 3: Regular Helvetica Font
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  // Object 4: Bold Helvetica Font
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')

  const pageObjectIds: number[] = []

  for (let p = 0; p < pages.length; p++) {
    const pageLines = pages[p]
    let stream = ''
    let y = TOP_Y

    for (const line of pageLines) {
      if (line.text) {
        const font = line.bold ? 'F2' : 'F1'
        stream += `BT /${font} ${line.size} Tf ${MARGIN_X} ${y} Td (${toPdfSafeText(line.text)}) Tj ET\n`
      }
      y -= line.size + 4 + (line.spaceAfter ?? 0)
    }

    // Subtle footer with page number
    stream += `BT /F1 8 Tf ${MARGIN_X} 32 Td (CareCompanion Studio  |  Page ${p + 1} of ${pages.length}) Tj ET\n`

    const contentId = objects.length + 1
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)

    const pageId = objects.length + 1
    pageObjectIds.push(pageId)
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`
    )
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`

  const encoder = new TextEncoder()
  const parts: string[] = ['%PDF-1.4\n']
  const offsets: number[] = [0]
  let currentOffset = parts[0].length

  for (let i = 0; i < objects.length; i++) {
    offsets.push(currentOffset)
    const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`
    parts.push(entry)
    currentOffset += entry.length
  }

  const xrefOffset = currentOffset
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objects.length; i++) {
    xref += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  parts.push(xref)

  return encoder.encode(parts.join(''))
}

export function downloadTrainingReportPdf(session: SessionStateResponse): void {
  const bytes = buildTrainingReportPdfBytes(session)
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'CareCompanion-Training-Report.pdf'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
