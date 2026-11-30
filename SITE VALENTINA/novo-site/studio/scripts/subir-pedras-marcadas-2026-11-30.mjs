// Sobe as fotos novas de Pedras Marcadas para o Atlas (2026-11-30).
// Fotos: Arquivo/web/<código>.webp (2000px, q85). Dados: planilha VT_Arquivo_Fotogramas_Expandido.xlsx → JSON ao lado.
// Preenche Projeto, Município/Estado e Ano; Local, Geologia, Contexto etc. ficam para preencher no Studio.
// Não aperta o "Publicar site" (nenhum deploy). createIfNotExists: não sobrescreve fotos que já existam.
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'
const client = getCliClient({apiVersion: '2025-01-01'})
const WEB = '/Users/valentinatong/SITE POR CLAUDE/SITE VALENTINA/Arquivo/web'
const dados = JSON.parse(fs.readFileSync(new URL('./pedras-marcadas-2026-11-30.json', import.meta.url), 'utf8'))
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const lugares = new Set(await client.fetch(`*[_type=="lugar"]._id`))
const existentes = new Set(await client.fetch(`*[_type=="fotograma"].codigo`))
const max = await client.fetch(`*[_type=="fotograma"]|order(orderRank desc)[0].orderRank`)
const base = parseInt(max.split('|')[1].replace(':', ''), 36)
const fotos = dados.filter((d) => !existentes.has(d.codigo)).sort((a, b) => a.codigo.localeCompare(b.codigo))
let tx = client.transaction(), i = 0
for (const d of fotos) {
  const lugar = `lugar-${slug(`${d.mun}-${d.est}`)}`
  if (!lugares.has(lugar)) throw new Error(`${d.codigo}: município ${d.mun} não existe`)
  const arq = path.join(WEB, d.codigo + '.webp')
  const a = await client.assets.upload('image', fs.createReadStream(arq), {filename: path.basename(arq)})
  tx = tx.createIfNotExists({
    _id: `fotograma-${slug(d.codigo)}`, _type: 'fotograma', orderRank: `0|${(base + 1000 * ++i).toString(36)}:`,
    codigo: d.codigo, foto: {_type: 'image', asset: {_type: 'reference', _ref: a._id}},
    projeto: {_type: 'reference', _ref: 'projeto-pedras-marcadas'}, lugar: {_type: 'reference', _ref: lugar},
    ano: String(d.ano), publicado: true,
  })
  process.stdout.write('.')
}
await tx.commit()
console.log(`\n${fotos.length} fotogramas criados (${dados.length - fotos.length} já existiam)`)
