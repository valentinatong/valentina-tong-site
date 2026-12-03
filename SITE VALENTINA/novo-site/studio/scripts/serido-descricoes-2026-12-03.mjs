// Seridó: grava a descrição de cada prancha (texto para leitor de tela), tirada do roteiro
// "Descrição das imagens Viagem Geológica.docx" (só a parte descritiva; ortografia corrigida).
// Prancha 24 (díptico) junta as descrições 24 e 25 do roteiro; da 25 em diante, prancha N = item N+1.
// Uma única transação (= 1 build na Vercel).
import {getCliClient} from 'sanity/cli'
import {readFileSync} from 'node:fs'
const client = getCliClient({apiVersion: '2024-01-01'})
const mapa = JSON.parse(readFileSync(new URL('./serido-descricoes-2026-12-03.json', import.meta.url)))
const id = await client.fetch(`*[_type=="projeto" && slug.current=="serido-potiguar" && !(_id in path("drafts.**"))][0]._id`)
const chaves = await client.fetch(`*[_id==$id][0].paginas[]._key`, {id})
if (chaves.length !== 42 || mapa.some(m => !chaves.includes(m.key))) throw new Error('pranchas mudaram; conferir')
let p = client.patch(id)
for (const m of mapa) p = p.set({[`paginas[_key=="${m.key}"].descricao`]: m.descricao})
const r = await client.transaction().patch(p).commit()
console.log('ok', r.transactionId, mapa.length)
