// Seridó (2026-12-03): troca as 42 pranchas por versões refeitas dos arquivos grandes (VT_Serido_base*.jpg → 3200×1800, WebP q92),
// mais nítidas que as antigas de 2400 px. Só troca o asset de cada página (pelo _key); legendas, áudios e ordem ficam iguais.
// Mapa página → arquivo em serido-3200-mapa-2026-12-03.json (casado por conteúdo; 24/25, 35/36 e 38/39 vêm cruzados de propósito).
// Uso (de novo-site/studio): GRAVAR=1 npx sanity exec scripts/serido-pranchas-3200-2026-12-03.mjs --with-user-token
import {getCliClient} from 'sanity/cli'
import {readFileSync, createReadStream} from 'node:fs'
import {basename, join} from 'node:path'
const client = getCliClient({apiVersion: '2025-01-01'})
const ID = 'projeto-serido-potiguar'
const PASTA = '/Users/valentinatong/SITE POR CLAUDE/SITE VALENTINA/Projetos/Seridó Potiguar'
const mapa = JSON.parse(readFileSync(new URL('./serido-3200-mapa-2026-12-03.json', import.meta.url)))
if (await client.getDocument('drafts.' + ID)) { console.log('Existe rascunho do Seridó: publique/descarte antes.'); process.exit(1) }
const doc = await client.getDocument(ID)
const chaves = new Set(doc.paginas.map(p => p._key))
if (mapa.length !== doc.paginas.length || !mapa.every(m => chaves.has(m._key))) { console.log('Mapa não bate com as páginas atuais'); process.exit(1) }
if (!process.env.GRAVAR) { console.log('ok (simulação):', mapa.length, 'páginas'); process.exit(0) }
const tx = client.transaction()
for (const m of mapa) {
  const arq = join(PASTA, m.arquivo)
  const a = await client.assets.upload('image', createReadStream(arq), {filename: basename(arq)})
  tx.patch(ID, p => p.set({[`paginas[_key=="${m._key}"].asset`]: {_type: 'reference', _ref: a._id}}))
  process.stdout.write(m.pos + ' ')
}
await tx.commit()
console.log('\n42 pranchas trocadas')
