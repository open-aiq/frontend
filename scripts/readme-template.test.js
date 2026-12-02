import { describe, expect, it } from 'vitest'

import rule from './readme-template.mjs'

const C = '- Contributing: https://docs.air-iq.net/contributing/'

function errors(text) {
  const found = []
  rule.function({ name: 'README.md', lines: text.split('\n') }, (e) => found.push(e))
  return found
}

describe('readme-template', () => {
  it.each([
    ['plain', `# Dashboard\n\n- The web dashboard:\n  https://docs.air-iq.net/dashboard/\n${C}\n`],
    [
      'image',
      `# Proto2\n\n![Proto2](renders/p.png)\n\n- Build: https://docs.air-iq.net/proto2/\n${C}\n`,
    ],
    [
      'licence',
      `# App\n\nLicense: needs a paid licence.\n\n- App: https://docs.air-iq.net/x/\n${C}\n`,
    ],
  ])('accepts the %s stub', (_, text) => {
    expect(errors(text)).toEqual([])
  })

  it.each([
    ['a second heading', `# A\n\n## More\n\n- https://docs.air-iq.net/\n${C}\n`],
    ['a third bullet', `# A\n\n- https://docs.air-iq.net/\n- extra\n${C}\n`],
    ['no docs link', `# A\n\n- see GitHub\n${C}\n`],
    ['another Contributing link', `# A\n\n- https://docs.air-iq.net/\n- Contributing: elsewhere\n`],
    ['a prose paragraph', `# A\n\nSome paragraph.\n\n- https://docs.air-iq.net/\n${C}\n`],
    ['two extra lines', `# A\n\n![x](a.png)\n![y](b.png)\n\n- https://docs.air-iq.net/\n${C}\n`],
    ['text after the bullets', `# A\n\n- https://docs.air-iq.net/\n${C}\n\nMore.\n`],
    ['no title', `- https://docs.air-iq.net/\n${C}\n`],
  ])('rejects %s', (_, text) => {
    expect(errors(text).length).toBeGreaterThan(0)
  })

  it('ignores other Markdown files', () => {
    const found = []
    rule.function({ name: 'docs/notes.md', lines: ['anything'] }, (e) => found.push(e))
    expect(found).toEqual([])
  })
})
