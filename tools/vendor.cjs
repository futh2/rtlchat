// Build only from npm ci lockfile. Runtime scripts and math fonts ship locally.
const fs=require('node:fs'), path=require('node:path');
const out=path.resolve(__dirname,'../rtl-free-v1.1/vendor');
fs.mkdirSync(out+'/fonts',{recursive:true});
const files={'marked/marked.min.js':'marked.js','dompurify/dist/purify.min.js':'purify.js',
  'fflate/umd/index.js':'fflate.js','katex/dist/katex.min.js':'katex.js',
  'katex/dist/contrib/auto-render.min.js':'auto-render.js','katex/dist/katex-swap.min.css':'katex.css'};
for (const name of ['marked','dompurify','katex','fflate']) {
  for(const file of fs.readdirSync('node_modules/'+name).filter(x=>x.startsWith('LICENSE'))) files[name+'/'+file]=name+'-'+file+'.txt';
}
for(const name of fs.readdirSync('node_modules/katex/dist/fonts').filter(x=>x.endsWith('woff2'))) files['katex/dist/fonts/'+name]='fonts/'+name;
for(const [src,dest] of Object.entries(files)) {
  if (dest.endsWith('.css')) {
    const css=fs.readFileSync('node_modules/'+src,'utf8').replace(/,url\(fonts\/[^)]+\.woff\) format\("woff"\),url\(fonts\/[^)]+\.ttf\) format\("truetype"\)/g,'');
    fs.writeFileSync(out+'/'+dest,css);
  } else fs.copyFileSync('node_modules/'+src,out+'/'+dest);
}
