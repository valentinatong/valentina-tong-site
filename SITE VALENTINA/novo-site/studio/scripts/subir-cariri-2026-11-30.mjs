// Sobe as fotos de Arquivo/Cariri para o Atlas (2026-11-30): Projeto Cariri, Ano da planilha.
// Município fica vazio (ela preenche no Studio). Fotos: Arquivo/web/<código>.webp (2000px, q85). Não aperta "Publicar site".
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'
const client = getCliClient({apiVersion: '2025-01-01'})
const WEB = '/Users/valentinatong/SITE POR CLAUDE/SITE VALENTINA/Arquivo/web'
const dados = JSON.parse(fs.readFileSync(new URL('./cariri-2026-11-30.json', import.meta.url), 'utf8'))
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const existentes = new Set(await client.fetch(`*[_type=="fotograma"].codigo`))
const max = await client.fetch(`*[_type=="fotograma"]|order(orderRank desc)[0].orderRank`)
const base = parseInt(max.split('|')[1].replace(':', ''), 36)
const fotos = dados.filter((d) => !existentes.has(d.codigo)).sort((a, b) => a.codigo.localeCompare(b.codigo))
let tx = client.transaction(), i = 0
for (const d of fotos) {
  const arq = path.join(WEB, d.codigo + '.webp')
  const a = await client.assets.upload('image', fs.createReadStream(arq), {filename: path.basename(arq)})
  tx = tx.createIfNotExists({
    _id: `fotograma-${slug(d.codigo)}`, _type: 'fotograma', orderRank: `0|${(base + 1000 * ++i).toString(36)}:`,
    codigo: d.codigo, foto: {_type: 'image', asset: {_type: 'reference', _ref: a._id}},
    projeto: {_type: 'reference', _ref: 'projeto-cariri'}, ano: String(d.ano), publicado: true,
  })
  process.stdout.write('.')
}
await tx.commit()
console.log(`\n${fotos.length} fotogramas criados (${dados.length - fotos.length} já existiam)`)
