// Preenche etiquetas do Atlas em lote, num envio só (1 transação, sem apertar "Publicar site").
// Uso: DE=VT_ES_01_02 ATE=VT_ES_04_11 GEOLOGIA=tagId,... CONTEXTO=tagId LOCAL=tagId npx sanity exec scripts/lote-atlas.mjs --with-user-token
// Acrescenta às etiquetas que a foto já tem (não apaga nada). Sem GRAVAR=1 só mostra o que faria.
import crypto from 'node:crypto'
import {getCliClient} from 'sanity/cli'
const c = getCliClient({apiVersion: '2025-01-01'})
const {DE, ATE, GRAVAR} = process.env
const campos = {GEOLOGIA: 'geologias', CONTEXTO: 'contextos', LOCAL: 'locais', PUBLICACAO: 'publicacoes', EXPOSICAO: 'exposicoes'}
const fotos = await c.fetch(`*[_type=="fotograma" && !(_id in path("drafts.**")) && codigo >= $de && codigo <= $ate]|order(codigo){_id,codigo,geologias,contextos,locais,publicacoes,exposicoes}`, {de: DE, ate: ATE})
let tx = c.transaction(), n = 0
for (const f of fotos) {
  const set = {}
  for (const [env, campo] of Object.entries(campos)) {
    if (!process.env[env]) continue
    const tem = new Set((f[campo] || []).map((r) => r._ref))
    const novos = process.env[env].split(',').filter((id) => !tem.has(id))
    if (novos.length) set[campo] = [...(f[campo] || []), ...novos.map((id) => ({_type: 'reference', _ref: id, _key: crypto.randomBytes(6).toString('hex')}))]
  }
  if (Object.keys(set).length) { tx = tx.patch(f._id, (p) => p.set(set)); n++ }
}
console.log(fotos.map((f) => f.codigo).join(' '), `\n${n} de ${fotos.length} fotos a alterar`)
if (GRAVAR === '1' && n) { await tx.commit(); console.log('gravado') }
