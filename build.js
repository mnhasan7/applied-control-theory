import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'

const utf = file => readFileSync(file, 'utf8')
const licenses = ['katex','papaparse'].map(pkg=>utf('node_modules/'+pkg+'/LICENSE')).join('\n')
const mathCSS=utf('node_modules/katex/dist/katex.min.css').replace(
  /src:url\((fonts\/[^)]+\.woff2)\)[^}]+/g,(_,font)=>
  'src:url(data:font/woff2;base64,'+readFileSync('node_modules/katex/dist/'+font).toString('base64')+') format("woff2")')
async function page(){
  const result = await build({ entryPoints: ['src/app.js'], bundle:true, minify:true,
    define:{ACT_GA_ENABLED:String(/const id='G-[A-Z0-9]+'/.test(utf('analytics.html')))},
    target:'es2020', write:false, loader:{'.svg':'text'} })
  return utf('src/template.html')
    .replace('/*style*/',()=>[mathCSS,utf('src/style.css'),utf('src/engineering.css')].join('\n'))
    .replace('/*script*/',()=>result.outputFiles[0].text)
    .replace('<!--licenses-->',()=>`<!-- Bundled typeface and library licenses\n${licenses} -->`)
}
writeFileSync('index.html',await page())
if(process.argv.includes('--serve')){
  const port=Number(process.env.PORT||4278)
  createServer(async (req,res)=>{
    if(!['/','/index.html'].includes(req.url.split('?')[0]))return res.writeHead(404).end()
    try{
      const html = await page()
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html)
    }catch(e){res.writeHead(500).end(e.message)}
  }).listen(port,'127.0.0.1',()=>console.log('Applied Control Theory at http://127.0.0.1:'+port+'/'))
}
