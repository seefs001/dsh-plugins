import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const skills = ['artifacts-dsh', 'artifacts-canvas', 'artifacts-feedback', 'artifacts-live', 'artifacts-memorial', 'artifacts-notebook']

export function registerSkills(ctx) {
  for (const name of skills) {
    const path = fileURLToPath(new URL(`../skills/${name}/SKILL.md`, import.meta.url))
    const raw = readFileSync(path, 'utf8')
    const header = /^---\r?\nname: (.+)\r?\ndescription: (.+)\r?\n---\r?\n/.exec(raw)
    if (header?.[1] !== name) throw new Error(`Invalid skill header: ${path}`)
    ctx.skills.register({
      name,
      description: header[2],
      source: 'bundled',
      path,
      resourceBase: { kind: 'directory', path: dirname(path) },
      content: [
        name === 'artifacts-dsh' ? '' : '在 DSH 中使用官方 seefs_artifacts MCP 或 CLI。交付前读取 artifacts-dsh，调用 artifact_present 将成品关联到当前会话。',
        raw.slice(header[0].length),
      ].join('\n').trim(),
    })
  }
}
