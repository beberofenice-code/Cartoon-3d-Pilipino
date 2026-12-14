const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:540,height:960}});
for(let f=0;f<66;f++){await p.goto(`file://${__dirname}/index.html?mode=anim&w=540&h=960&t=${f/30}`);await p.waitForFunction(()=>window.done);await p.screenshot({path:`${__dirname}/fr/${String(f).padStart(3,'0')}.png`});}
await b.close()})();
