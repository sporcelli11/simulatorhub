// node foto.mjs <pagina[?x=…]> <uscita.png> [larga] [alta] [scala]: fotografa una pagina servita su 127.0.0.1:8123 (cartella di lavoro di ../LEGGIMI.md)
import { createRequire } from 'node:module'; const pw=createRequire(import.meta.url)('playwright');
const [,,u,o,w='1640',h='624',s='1']=process.argv; const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/proxy/i.test(k)));
const b=await pw.chromium.launch({env}); const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+s}); p.on('console',m=>m.type()=='error'&&console.log(m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8123/'+u); await p.waitForFunction('window.PRONTO',null,{timeout:20000}); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({path:o}); await b.close();
