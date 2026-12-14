import fs from 'node:fs';
const dirs=['dist/server','dist/.openai'];
fs.rmSync('dist',{force:true,recursive:true});for(const x of dirs)fs.mkdirSync(x,{recursive:true});
const types={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',png:'image/png',txt:'text/plain',xml:'application/xml'};
const assets={};
let locationFile=fs.readFileSync('web/regions.json','utf8');
for(const name of fs.readdirSync('web').sort()){
 const ext=name.split('.').at(-1),binary=ext==='png';
 assets['/'+name]={type:types[ext]+(binary?'':'; charset=utf-8'),binary,value:fs.readFileSync('web/'+name,binary?'base64':'utf8')};
}
let worker=fs.readFileSync('worker/index.js','utf8').replace("import { assets, locations } from './assets.js';",'');
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\nconst locations='+locationFile+';\n'+worker+'\n'+fs.readFileSync('worker/news.js','utf8'));
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
