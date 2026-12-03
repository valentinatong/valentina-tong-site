// Seridó (2026-12-03): acrescenta no fim do texto de abertura o aviso de audiodescrição (PT e EN).
// Uso (de novo-site/studio, PATH=$HOME/.local/node/bin): npx sanity exec scripts/serido-aviso-audiodescricao-2026-12-03.mjs --with-user-token
import {getCliClient} from 'sanity/cli'
const client = getCliClient({apiVersion: '2025-01-01'})
const ID = 'projeto-serido-potiguar'
if (await client.getDocument('drafts.' + ID)) { console.log('Existe rascunho não publicado do Seridó: publique/descarte antes.'); process.exit(1) }
const doc = await client.getDocument(ID)
const k = () => Math.random().toString(16).slice(2, 14)
const bloco = (t) => ({_key: k(), _type: 'block', style: 'normal', markDefs: [], children: [{_key: k(), _type: 'span', marks: [], text: t}]})
const PT = 'Esta página tem audiodescrição: toque ▶ abaixo de cada imagem para ouvir.'
const EN = 'This page has audio description: tap ▶ below each image to listen.'
const ab = structuredClone(doc.abertura)
if (JSON.stringify(ab).includes('audiodescrição')) { console.log('aviso já existe'); process.exit(0) }
ab.pt = [...(ab.pt || []), bloco(PT)]
ab.en = [...(ab.en || []), bloco(EN)]
await client.patch(ID).set({abertura: ab}).commit()
console.log('aviso acrescentado (PT e EN)')
