import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import rule, { check } from './readme-template.mjs'

const C = '- Contributing: https://docs.air-iq.net/contributing/'
const D = '- Dashboard: https://docs.air-iq.net/dashboard/'

describe('readme-template', () => {
  it('accepts the real README.md', () => {
    expect(check(readFileSync('README.md', 'utf8'))).toBeNull()
  })

  it.each([
    ['plain', `# Dashboard\n\n${D}\n${C}\n`],
    [
      'wrapped',
      `# Dashboard\n\n- The web dashboard:\n  https://docs.air-iq.net/dashboard/\n${C}\n`,
    ],
    [
      'image',
      `# Proto2\n\n![Proto2](renders/p.png)\n\n- Build: https://docs.air-iq.net/proto2/\n${C}\n`,
    ],
    [
      'licence',
      `# App\n\nLicense: needs a paid licence.\n\n- App: https://docs.air-iq.net/x/\n${C}\n`,
    ],
  ])('accepts the %s stub', (_, text) => {
    expect(check(text)).toBeNull()
  })

  // One case per failure in the shared README spec.
  it.each([
    ['an empty file', ''],
    ['YAML front matter', `---\nx: 1\n---\n# A\n\n${D}\n${C}\n`],
    ['TOML front matter', `+++\nx = 1\n+++\n# A\n\n${D}\n${C}\n`],
    ['an inline disable', `<!-- markdownlint-disable-file -->\n# A\n\n${D}\n${C}\n`],
    ['an HTML comment as the extra line', `# A\n\n<!-- markdownlint-disable -->\n\n${D}\n${C}\n`],
    ['HTML in the title', `# A <b>x</b>\n\n${D}\n${C}\n`],
    ['HTML in the docs bullet', `# A\n\n- <b>D</b>: https://docs.air-iq.net/\n${C}\n`],
    ['a setext heading', `A\n=\n\n${D}\n${C}\n`],
    ['an H2 title', `## A\n\n${D}\n${C}\n`],
    ['a second heading', `# A\n\n## More\n\n${D}\n${C}\n`],
    ['a prose extra line', `# A\n\nSome paragraph.\n\n${D}\n${C}\n`],
    ['two extra lines', `# A\n\n![x](a.png)\n![y](b.png)\n\n${D}\n${C}\n`],
    ['no blank after the extra line', `# A\n\n![x](a.png)\n${D}\n${C}\n`],
    ['one bullet', `# A\n\n${D}\n`],
    ['a third bullet', `# A\n\n${D}\n- extra\n${C}\n`],
    ['no docs link', `# A\n\n- see GitHub\n${C}\n`],
    [
      'a docs link inside another URL',
      `# A\n\n- see: https://evil.example/?u=https://docs.air-iq.net/\n${C}\n`,
    ],
    ['prose after the docs link', `# A\n\n- Docs: https://docs.air-iq.net/ at all\n${C}\n`],
    ['a docs bullet without a label', `# A\n\n- https://docs.air-iq.net/\n${C}\n`],
    ['prose on the continuation line', `# A\n\n- Docs:\n  see https://docs.air-iq.net/\n${C}\n`],
    ['two continuation lines', `# A\n\n- Docs:\n  https://docs.air-iq.net/\n  more\n${C}\n`],
    ['another Contributing link', `# A\n\n${D}\n- Contributing: elsewhere\n`],
    ['CRLF endings', `# A\r\n\r\n${D}\r\n${C}\r\n`],
    ['no final newline', `# A\n\n${D}\n${C}`],
    ['a trailing paragraph', `# A\n\n${D}\n${C}\n\nMore.\n`],
    ['a link reference definition', `# A\n\n${D}\n${C}\n\n[x]: https://example.com\n`],
    ['a code block', `# A\n\n\`\`\`\ncode\n\`\`\`\n\n${D}\n${C}\n`],
    ['a table', `# A\n\n| a |\n| - |\n\n${D}\n${C}\n`],
    ['a blockquote', `# A\n\n> quote\n\n${D}\n${C}\n`],
    ['a trailing blank line', `# A\n\n${D}\n${C}\n\n`],
    ['no title', `${D}\n${C}\n`],
  ])('rejects %s', (_, text) => {
    expect(check(text)).not.toBeNull()
  })

  it('ignores other Markdown files', () => {
    const found = []
    rule.function({ name: 'docs/notes.md', lines: ['anything'], frontMatterLines: [] }, (e) =>
      found.push(e),
    )
    expect(found).toEqual([])
  })
})
