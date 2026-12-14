const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:540,height:960}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`file://${__dirname}/camera.html`);await p.waitForFunction(()=>window.done,{timeout:120000});
const rep=await p.evaluate(()=>window.report);console.log(JSON.stringify(rep,null,0));
const only=process.argv[2];const fs=require('fs');fs.mkdirSync(`${__dirname}/cf`,{recursive:true});
const frames=only?only.split(',').map(Number):[...Array(rep.end).keys()];
for(const f of frames){await p.evaluate(f=>window.renderFrame(f),f);await p.screenshot({path:`${__dirname}/cf/${String(f).padStart(3,'0')}.png`});}
console.log('errs',errs.slice(0,3));await b.close()})();
