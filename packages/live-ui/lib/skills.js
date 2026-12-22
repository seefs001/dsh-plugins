import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_NAME = 'live-ui'

export function registerSkills(scope) {
  const path = fileURLToPath(new URL(`../skills/${SKILL_NAME}/SKILL.md`, import.meta.url))
  const raw = readFileSync(path, 'utf8')
  const header = /^---\r?\nname: (.+)\r?\ndescription: (.+)\r?\n---\r?\n/.exec(raw)
  if (header?.[1]?.trim() !== SKILL_NAME) throw new Error(`Invalid skill header: ${path}`)
  return scope.skills.register({
    name: SKILL_NAME,
    description: header[2].trim(),
    source: 'bundled',
    path,
    resourceBase: { kind: 'directory', path: dirname(path) },
    content: raw.slice(header[0].length).trim(),
  })
}
