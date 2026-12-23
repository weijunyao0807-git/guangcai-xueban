const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'./viewer/dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const data=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(root,f)).toString('base64');
const css=read('style.css').replaceAll('url(campus.png)','none');
// A base64 campus image can exceed the CSS custom property token limit in Chromium.
const style=css+'\n.hero,.welcomeScene{background-image:url('+data('campus.png','image/png')+')}';
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+style+'</style>');
for(const file of ['core.js','app.js']){
 html=html.replace('<script src="'+file+'"></script>',()=>'<script>'+read(file)+'</script>');
}
html=html.replaceAll('icon.svg',()=>data('icon.svg','image/svg+xml'));
// Only the two bundled scripts can execute. Hash the final, LF-normalized script text.
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>"'sha256-"+require('node:crypto').createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'");
if(scripts.length!==2)throw Error('Invalid script count');
html=html.replace("script-src 'self'","script-src "+scripts.join(' ')).replace("img-src 'self' data:","img-src data:").replace("style-src 'self' 'unsafe-inline'","style-src 'unsafe-inline'");
if(/src="(?!data:)|url\(campus\.png\)|href="style\.css"/.test(html))throw Error('External reference remains');
fs.writeFileSync(path.join(__dirname,'../广财学伴-离线预览.html'),html);
