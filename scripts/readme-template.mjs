// markdownlint rule: README.md stays a stub that points at the docs site.
// Everything a reader needs lives at https://docs.air-iq.net; the README
// only names the repository and links there. The same template is checked
// in every Open AIQ repository, each with its own language's tooling.
//
//   # <title>
//
//   ![alt](path)  or  License: <one line>      (optional, one line)
//
//   - <what it is>: https://docs.air-iq.net/<page>/
//   - Contributing: https://docs.air-iq.net/contributing/
//
// A bullet may wrap onto lines indented by two spaces. Nothing else.

const DOCS = 'https://docs.air-iq.net/'
const CONTRIBUTING = '- Contributing: https://docs.air-iq.net/contributing/'
const EXTRA = [/^!\[[^\]]*\]\([^)\s]+\)$/, /^Licen[cs]e: \S.*$/]

export default {
  names: ['readme-template'],
  description: 'README.md must match the Open AIQ stub template',
  tags: ['open-aiq'],
  parser: 'none',
  function(params, onError) {
    if (!/(^|\/)README\.md$/.test(params.name)) return
    const fail = (lineNumber, detail) => onError({ lineNumber, detail })

    // Group lines into blocks separated by blank lines; a block is a
    // heading, an extra line or the bullet list.
    const blocks = []
    params.lines.forEach((text, index) => {
      if (text.trim() === '') return
      const previous = params.lines[index - 1]
      if (index === 0 || previous === undefined || previous.trim() === '') blocks.push([])
      blocks.at(-1).push({ text, lineNumber: index + 1 })
    })

    const [heading, ...rest] = blocks
    if (!heading || heading.length !== 1 || !/^# \S/.test(heading[0].text)) {
      fail(1, 'Start with one "# <title>" line')
      return
    }

    let list = rest[0]
    if (rest.length === 2) {
      const [extra, ...more] = rest[0]
      if (more.length || !EXTRA.some((re) => re.test(extra.text))) {
        fail(extra.lineNumber, 'The optional line must be one image or one "License: ..." line')
      }
      list = rest[1]
    } else if (rest.length !== 1) {
      const at = rest[2]?.[0] ?? rest[0]?.[0] ?? heading[0]
      fail(at.lineNumber, 'Only a title, an optional line and the two bullets are allowed')
      return
    }

    // Each bullet starts with "- "; wrapped lines are indented two spaces.
    const bullets = []
    for (const line of list) {
      if (line.text.startsWith('- ')) bullets.push({ ...line })
      else if (/^ {2}\S/.test(line.text) && bullets.length) {
        bullets.at(-1).text += ` ${line.text.trim()}`
      } else fail(line.lineNumber, 'Expected a "- " bullet or a wrapped line indented two spaces')
    }
    if (bullets.length !== 2) {
      fail(list[0].lineNumber, 'Use exactly two bullets: the docs link, then Contributing')
      return
    }
    if (!bullets[0].text.includes(DOCS)) {
      fail(bullets[0].lineNumber, `The first bullet must link to ${DOCS}`)
    }
    if (bullets[1].text !== CONTRIBUTING) {
      fail(bullets[1].lineNumber, `The second bullet must be exactly "${CONTRIBUTING}"`)
    }
  },
}
