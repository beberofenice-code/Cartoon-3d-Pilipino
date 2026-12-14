const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for (const spec of process.argv.slice(2)){const [mode,w,h,extra]=spec.split(':');const p=await b.newPage({viewport:{width:+w,height:+h}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto(`file://${__dirname}/index.html?mode=${mode}&w=${w}&h=${h}${extra?'&'+extra:''}`);await p.waitForFunction(()=>window.done,{timeout:60000}).catch(()=>{});
await p.screenshot({path:`${__dirname}/out_${mode}.png`});console.log(mode,errs.slice(0,3).join(' | ')||'ok');await p.close();}
await b.close()})();
