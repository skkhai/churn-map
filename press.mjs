const tools = [
  {
    ...{
      id: 'churn-map',
      desc: 'Group git diff --numstat output by top-level directory. Binary files are counted separately.',
      input: '4\t1\tsrc/a\n2\t0\tsrc/b\n-\t-\timg/x',
      group: 'Git',
    },
    fn: (s) => {
      const m = new Map()
      for (const l of s.split('\n')) {
        const a = l.match(/^(\d+|-)\t(\d+|-)\t(.+)$/)
        if (!a) continue
        const d = a[3].includes('/') ? a[3].split('/')[0] : '.',
          r = m.get(d) || [0, 0, 0]
        if (a[1] === '-' || a[2] === '-') r[2]++
        else {
          r[0] += +a[1]
          r[1] += +a[2]
        }
        m.set(d, r)
      }
      return [...m]
        .sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1])
        .map(([d, [a, b, c]]) => d + '  +' + a + ' -' + b + '  binary ' + c)
        .join('\n')
    },
  },
]

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export { tools }
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    const args = process.argv.slice(2)
    if (args[0] === '--list' || args[0] === '--help') {
      console.log(tools.map((t) => t.id + '  ' + t.desc).join('\n'))
    } else {
      const names =
        tools.length === 1 ? [tools[0].id] : (args.shift() || '').split(',')
      const chain = names.map((n) => tools.find((t) => t.id === n))
      if (chain.includes(undefined) || args.length > 1)
        throw Error('Check arguments with --list')
      let text =
        args[0] === '--demo'
          ? chain[0].input
          : readFileSync(!args.length || args[0] === '-' ? 0 : args[0], 'utf8')
      for (const tool of chain) text = tool.fn(text.replaceAll('\r\n', '\n'))
      process.stdout.write(text + (text.endsWith('\n') || !text ? '' : '\n'))
    }
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
