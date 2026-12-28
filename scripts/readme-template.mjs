// markdownlint rule: README.md stays a stub that points at the docs site.
// Everything a reader needs lives at https://docs.air-iq.net; the README
// only names the repository and links there. Every Open AIQ repository
// checks the same template with its own language's tooling:
//
//   # <title>
//
//   ![alt](path)  or  License: <one line>      (optional, then a blank line)
//   - <what it is>: https://docs.air-iq.net/<page>/
//   - Contributing: https://docs.air-iq.net/contributing/
//
// The docs bullet may wrap once, onto a line holding only the URL, indented
// two spaces. LF endings and one final newline. Nothing else: no HTML (so
// no inline disables), front matter, other headings, paragraphs, link
// definitions, code, tables or quotes.
import { readFileSync } from 'node:fs'

const TITLE = /^# [^\s<][^<]*$/
const EXTRA = [/^!\[[^\]<]*\]\([^)\s<]+\)$/, /^License: [^\s<][^<]*$/]
const DOCS = /^- [^:<]+: https:\/\/docs\.air-iq\.net\/\S*$/
const DOCS_LABEL = /^- [^:<]+:$/
const DOCS_URL = /^ {2}https:\/\/docs\.air-iq\.net\/\S*$/
const CONTRIBUTING = '- Contributing: https://docs.air-iq.net/contributing/'

// Returns the first problem as { lineNumber, detail }, or null when the
// text is a valid stub.
export function check(content) {
  if (content === '') return { lineNumber: 1, detail: 'README.md is empty' }
  if (content.includes('\r')) return { lineNumber: 1, detail: 'Use LF line endings' }
  if (!content.endsWith('\n') || content.endsWith('\n\n')) {
    return { lineNumber: 1, detail: 'End with exactly one newline' }
  }
  const lines = content.slice(0, -1).split('\n')
  const at = (i, detail) => ({ lineNumber: i + 1, detail })

  if (!TITLE.test(lines[0])) return at(0, 'Start with one "# <title>" line')
  if (lines[1] !== '') return at(1, 'Leave one blank line after the title')

  let i = 2
  if (lines[i] !== undefined && !lines[i].startsWith('- ')) {
    if (!EXTRA.some((re) => re.test(lines[i]))) {
      return at(i, 'The optional line must be one image or one "License: ..." line')
    }
    if (lines[i + 1] !== '') return at(i + 1, 'Leave one blank line after the optional line')
    i += 2
  }

  if (DOCS.test(lines[i] ?? '')) i += 1
  else if (DOCS_LABEL.test(lines[i] ?? '') && DOCS_URL.test(lines[i + 1] ?? '')) i += 2
  else return at(i, 'The first bullet must be "- <label>: https://docs.air-iq.net/<page>"')

  if (lines[i] !== CONTRIBUTING) return at(i, `The second bullet must be "${CONTRIBUTING}"`)
  if (i + 1 !== lines.length) return at(i + 1, 'Nothing may follow the Contributing bullet')
  return null
}

export default {
  names: ['readme-template'],
  description: 'README.md must match the Open AIQ stub template',
  tags: ['open-aiq'],
  parser: 'none',
  function(params, onError) {
    if (!/(^|\/)README\.md$/.test(params.name)) return
    // Read the file itself: markdownlint's lines drop front matter and
    // line endings, which the template must reject.
    let content
    try {
      content = readFileSync(params.name, 'utf8')
    } catch {
      content = [...params.frontMatterLines, ...params.lines].join('\n')
    }
    const problem = check(content)
    if (problem) onError(problem)
  },
}
