const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const mode of process.argv.slice(2)){const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`file://${__dirname}/cast.html?mode=${mode}`);await p.waitForFunction(()=>window.done,{timeout:300000}).catch(()=>errs.push('timeout'));
const d=await p.evaluate(()=>({tiles:window.tiles,labels:window.labels,cast:window.castJson}));fs.mkdirSync(`${__dirname}/tiles_${mode}`,{recursive:true});
(d.tiles||[]).forEach((t,i)=>fs.writeFileSync(`${__dirname}/tiles_${mode}/${String(i).padStart(2,'0')}.png`,Buffer.from(t.split(',')[1],'base64')));
fs.writeFileSync(`${__dirname}/tiles_${mode}/labels.json`,JSON.stringify(d.labels));if(d.cast)fs.writeFileSync(`${__dirname}/tiles_${mode}/cast.json`,JSON.stringify(d.cast,null,1));
console.log(mode,(d.tiles||[]).length,errs.slice(0,3));await p.close();}await b.close()})();
