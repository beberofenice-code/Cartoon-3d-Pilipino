const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for (const spec of process.argv.slice(2)){const [name,qs]=spec.split('@');const p=await b.newPage({viewport:{width:540,height:960}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto(`file://${__dirname}/world.html?${qs}`);await p.waitForFunction(()=>window.done,{timeout:120000}).catch(e=>errs.push('timeout'));
await p.screenshot({path:`${__dirname}/w_${name}.png`});console.log(name,errs.slice(0,3).join(' | ')||'ok');await p.close();}
await b.close()})();
