export function collectChecks(probes) {
  return Promise.all(Object.entries(probes).map(async ([name, probe]) => {
    try {
      const result = await probe()
      if (typeof result?.ok !== 'boolean') throw new TypeError('Expected a result with boolean ok')
      return { ...result, name }
    } catch (error) {
      return { name, ok: false, error: String(error?.message ?? error).slice(0, 500) }
    }
  }))
}
