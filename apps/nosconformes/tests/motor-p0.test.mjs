import { montarParecer } from '../src/motor/motor-deterministico.mjs'
import { extrairTexto } from '../src/motor/extrair.mjs'
const doc=(numero,tipo,paginas,texto,valores=[],assinaturas=[])=>({numero,tipo,paginas,texto,valores,assinaturas})
function caso(docs){
  const paginas=docs.map(d=>({num:d.paginas[0],arquivo:'p.pdf',texto:d.texto}))
  const extracao={processos:['23060.000001/2026-01'],siafi:[],arquivos:[{escaneadas:[]}],
    arvore:docs.map(d=>({numero:d.numero,tipo:d.tipo,paginas:d.paginas})),
    valores:docs.flatMap(d=>d.valores.map(v=>({numero:v,pagina:d.paginas[0],linha:'Valor total R$ '+v}))),
    numerosCrus:[],assinaturas:docs.flatMap(d=>d.assinaturas.map(q=>({quem:q,pagina:d.paginas[0]})))}
  return montarParecer(extracao,paginas)
}
const NF=doc('1001','Nota Fiscal',[1],'Nota fiscal valor total',[10000])
const NS=doc('1002','Nota de Sistema',[2],'NS valor total',[10000])
const OB=doc('1003','Ordem Bancária',[3],'OB valor total',[10000])
const AUT=doc('1004','Despacho',[4],'Autorizo o pagamento',[],['Fulano, Diretor'])
const EST=doc('1000','Estimativa de Preços',[5],'Estimativa total',[15000])
const casos=[
 ['G1 SEM',[EST,NF,NS,OB,AUT],'SEM RESTRIÇÃO',null],
 ['G2 sem autorização 003',[NF,NS,OB],'COM RESTRIÇÃO','003'],
 ['G3 sem hábil 002',[NS,OB,AUT],'COM RESTRIÇÃO','002'],
 ['G4 divergência 001',[NF,doc('1002','Nota de Sistema',[2],'NS',[9000]),doc('1003','Ordem Bancária',[3],'OB',[9000]),AUT],'COM RESTRIÇÃO','001'],
 ['G5 só NF+autorização PENDENTE',[NF,AUT],'PENDENTE DE INSTRUÇÃO',null],
]
let ok=0
for(const [nome,docs,esp,cod] of casos){
  const r=caso(docs); const codigos=r.achados.map(a=>a.codigo)
  const pass=r.parecer===esp && (!cod||codigos.includes(cod))
  console.log(pass?'PASS':'FAIL',nome,'=>',r.parecer,codigos.join(','))
  if(pass)ok++
}
// texto sem páginas = PENDENTE
const t=await extrairTexto('Nota Fiscal 1001 SEI 23060.000001/2026-01 / pg. 1 Valor total R$ 10.000,00')
const rt=montarParecer(t.extracao,t.paginas)
console.log(rt.parecer==='PENDENTE DE INSTRUÇÃO'?'PASS':'FAIL','texto sem páginas =>',rt.parecer)
if(rt.parecer==='PENDENTE DE INSTRUÇÃO')ok++
console.log(ok+'/6')
process.exit(ok===6?0:1)
