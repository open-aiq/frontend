// `make ci:readme`: lint README.md with markdownlint's rules plus the stub
// template in scripts/readme-template.mjs.
import readmeTemplate from './scripts/readme-template.mjs'

export default {
  globs: ['README.md'],
  customRules: [readmeTemplate],
  // No <!-- markdownlint-disable --> comments: the template can't be
  // switched off from inside the file.
  noInlineConfig: true,
  config: {
    default: true,
    // The template's links are bare URLs on purpose; GitHub links them.
    MD034: false,
  },
}
