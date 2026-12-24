import fs from 'fs';
const d=import.meta.dirname, nm=d+'/../node_modules/';
const r=p=>fs.readFileSync(p,'utf8');
const f=(s,u)=>`@font-face{font-family:"Anuphan Variable";font-weight:100 700;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(nm+`@fontsource-variable/anuphan/files/anuphan-${s}-wght-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${u}}`;
const parts={MAPLIBRE_CSS:r(nm+'maplibre-gl/dist/maplibre-gl.css'),
 FONT_CSS:f('thai','U+0E01-0E5B,U+200C-200D,U+25CC')+f('latin','U+0000-00FF,U+2000-206F'),
 MAPLIBRE_JS:r(nm+'maplibre-gl/dist/maplibre-gl.js').replace(/\/\/# sourceMappingURL.*/,'').replaceAll('</script','<\\/script'),
 APP_JS:r(d+'/app.js')};
let h=r(d+'/template.html');
for(const[k,v]of Object.entries(parts))h=h.replace(`/*__${k}__*/`,()=>v);
fs.writeFileSync(d+'/../index.html',h);console.log(h.length);
