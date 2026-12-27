import {readFileSync, writeFileSync} from 'node:fs'

const fields = readFileSync('lungsea/state.blood', 'utf8').matchAll(/^pub const (\w+): u64 = (\d+)/gm)
let js = '// Generated from lungsea/state.blood by scripts/bind.mjs.\nexport const fields = {\n'
for (const [, key, offset] of fields) {
  const name = key.toLowerCase().replace(/_(\w)/g, (_, c) => c.toUpperCase())
  js += '  ' + name + ': ' + offset + ',\n'
}
writeFileSync('site/play/indices.js', js + '}\n')
