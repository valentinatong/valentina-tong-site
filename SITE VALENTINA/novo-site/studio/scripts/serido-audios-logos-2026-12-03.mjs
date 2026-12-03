// Seridó (2026-12-03): deixa a página igual à do Cargo antes de desligar o Cargo.
// - audiodescrições (44 áudios do Cargo: 1_Intro na 1ª prancha, um por legenda, 44 nos créditos)
// - logos no fim (Viagem Geológica, Funarte, Geoparque Seridó)
// - ordem: pranchas 24/25 na ordem do Cargo (díptico do dique antes da porta de pedra);
//   35/36: troca as FOTOS (as legendas ficam no lugar), como no Cargo
// - prancha 12: volta a 2ª legenda "Açude na base do Pico do Totoró"
// - créditos: expedição ao Geoparque Seridó + geossítios abertos para visitação
// Uso (de novo-site/studio, PATH=$HOME/.local/node/bin): sem GRAVAR = só mostra; GRAVAR=1 grava.
//   npx sanity exec scripts/serido-audios-logos-2026-12-03.mjs --with-user-token
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'
const client = getCliClient({apiVersion: '2025-01-01'})
const GRAVAR = process.env.GRAVAR === '1'
const MIDIA = process.env.MIDIA // pasta com audios/ e logos/ (baixados do Cargo)
const ID = 'projeto-serido-potiguar'

const doc = await client.getDocument(ID)
const rascunho = await client.getDocument('drafts.' + ID)
if (rascunho) { console.log('ATENÇÃO: existe rascunho não publicado do Seridó no Studio. Pare e publique/descarte antes.'); process.exit(1) }
const pag = doc.paginas.map((x) => ({...x}))
if (pag.length !== 42) throw new Error('esperava 42 pranchas, achei ' + pag.length)
if (pag[11].legenda2) throw new Error('prancha 12 já tem legenda 2')

// 24/25: o díptico do dique (hoje 25) vem antes da porta de pedra (hoje 24)
;[pag[23], pag[24]] = [pag[24], pag[23]]
// 35/36: troca só as fotos
;[pag[34].asset, pag[35].asset] = [pag[35].asset, pag[34].asset]

const k = () => Math.random().toString(16).slice(2, 14)
const bloco = (t) => [{_key: k(), _type: 'block', style: 'normal', markDefs: [], children: [{_key: k(), _type: 'span', marks: [], text: t}]}]
pag[11].legenda2 = {_type: 'textoRico', pt: bloco('Açude na base do Pico do Totoró'), en: bloco('Reservoir at the foot of Pico do Totoró')}

// áudio de cada prancha, na ordem final (= ordem do Cargo)
const audioDe = (pos) => pos === 1 ? ['1_Intro'] : pos <= 23 ? [String(pos)] : pos === 24 ? ['24', '25'] : pos === 25 ? ['26'] : [String(pos + 1)]

const creditos = structuredClone(doc.creditos)
const EXP_PT = 'Expedição realizada em 2021 ao Geoparque Seridó, no Rio Grande do Norte. Todos os geossítios mencionados no relato são abertos para visitação.'
const EXP_EN = 'Expedition to the Seridó Geopark, Rio Grande do Norte, in 2021. All geosites mentioned in the account are open to visitors.'
if (!JSON.stringify(creditos).includes('geossítios')) {
  creditos.pt.splice(1, 0, ...bloco(EXP_PT))
  creditos.en.splice(1, 0, ...bloco(EXP_EN))
}

console.log('ordem 24/25 e fotos 35/36 trocadas; legenda 2 na 12; créditos +1 linha')
pag.forEach((g, i) => console.log(String(i + 1).padStart(2), audioDe(i + 1).join('+').padEnd(8), (g.legenda?.pt?.[0]?.children?.[0]?.text || '—').slice(0, 50)))
if (!GRAVAR) { console.log('\n(teste: nada gravado; rode com GRAVAR=1 MIDIA=<pasta>)'); process.exit(0) }

const sobe = async (tipo, arq, contentType) => {
  const a = await client.assets.upload(tipo, fs.createReadStream(arq), {filename: path.basename(arq), contentType})
  process.stdout.write('.')
  return {_type: tipo, asset: {_type: 'reference', _ref: a._id}}
}
const aud = (nome) => sobe('file', path.join(MIDIA, 'audios', nome + '.m4a'), 'audio/mp4')
for (let i = 0; i < pag.length; i++) {
  const [a1, a2] = audioDe(i + 1)
  pag[i].audio = await aud(a1)
  if (a2) pag[i].audio2 = await aud(a2)
}
const audioCreditos = await aud('44_Ficha-tecnica')
const marcas = []
for (const f of ['1-viagem-geologica-logo.png', '2-marca-Funarte-positiva.png', '3-logo-colorida.png']) {
  marcas.push({...(await sobe('image', path.join(MIDIA, 'logos', f), 'image/png')), _key: k()})
}
await client.transaction().patch(ID, (p) => p.set({paginas: pag, creditos, audioCreditos, marcas})).commit()
console.log('\ngravado (1 transação). Falta apertar "Publicar site".')
