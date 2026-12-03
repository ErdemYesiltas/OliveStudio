import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(new URL('../../apps/editor/package.json', import.meta.url));
const sharp = require('sharp');
export const W = 1200;
export const H = 720;

export const palettes = {
  harbor: ['#0b1827', '#183e4b', '#416365', '#b98252', '#ffd599'],
  works: ['#121421', '#233746', '#4c6465', '#b47743', '#f9bc79'],
  tower: ['#11192c', '#253645', '#65757c', '#ab7559', '#ffd29d'],
  gardens: ['#101f26', '#24443d', '#486858', '#ad874f', '#eaf1ac'],
  archive: ['#211a2d', '#352b48', '#63617b', '#bc8964', '#ffd0a1'],
  lantern: ['#101827', '#2b3143', '#626579', '#ba875a', '#ffcf87'],
  relay: ['#101f2b', '#1a414f', '#507686', '#b88655', '#ffe1a3'],
  workshop: ['#171c28', '#31404a', '#5c767a', '#ba8b61', '#ffe0ad'],
};

export const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const rect = (x,y,w,h,fill,more='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const path = (d,fill,more='') => `<path d="${d}" fill="${fill}" ${more}/>`;
const circle = (x,y,r,fill,more='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const line = (x,y,xx,yy,c,w=1,a=1) => path(`M${x} ${y}L${xx} ${yy}`,'none',`stroke="${c}" stroke-width="${w}" opacity="${a}"`);
const text = (x,y,label,color='#efdebc',size=14) => `<text x="${x}" y="${y}" fill="${color}" font-family="sans-serif" font-size="${size}" letter-spacing="2">${xml(label)}</text>`;
function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}
export function png(width, height, contents) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${contents}</svg>`;
  return sharp(Buffer.from(markup)).png().toBuffer();
}
const gradient = (id,a,b) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
function lamp(x,y,color) {
  return circle(x,y,55,'url(#glow)')+rect(x-4,y-7,8,12,color,'rx="2"')+line(x-6,y+6,x+6,y+6,'#34434a',2);
}
function water(seed,palette) {
  const next=random(seed);let art='';
  for(let i=0;i<280;i++){
    const x=Math.floor(next()*W),y=Math.floor(next()*H), length=Math.floor(next()*95)+12;
    art+=path(`M${x} ${y}q${length/3} -3 ${length} 0`,'none',
      `stroke="${i%13===0?palette[4]:palette[2]}" stroke-width="${i%7===0?2:1}" opacity="${0.05+next()*.19}"`);
  }
  return art;
}
function deck(x,y,w,h,p,seed) {
  const next=random(seed);
  let a=rect(x+9,y+13,w,h,'#09131d','rx="6"')+rect(x,y,w,h,p[1],`rx="5" stroke="${p[2]}" stroke-width="3"`);
  for(let yy=y+15;yy<y+h-3;yy+=20){
    a+=line(x+4,yy,x+w-4,yy,p[2],1,.5);
    for(let xx=x+15+next()*45;xx<x+w-5;xx+=64+next()*48)
      a+=line(xx,yy-15,xx,yy,p[2],1,.48);
  }
  for(let i=0;i<65;i++){
    const xx=x+6+next()*(w-12),yy=y+6+next()*(h-12);
    a+=line(xx,yy,Math.min(x+w-5,xx+next()*32),yy,p[4],1,.09+next()*.1);
  }
  return a+line(x+1,y+h-3,x+w-1,y+h-3,p[3],3,.75);
}
function shed(x,y,w,h,p,sign) {
  let a=rect(x+12,y+20,w,h,'#090e18','rx="6" opacity=".78"')+
    rect(x,y+9,w,h-9,p[1],`rx="4" stroke="${p[2]}" stroke-width="2"`)+
    path(`M${x-7} ${y+12}l16 -26h${w-18}l20 26z`,p[2],`stroke="${p[0]}" stroke-width="3"`);
  for(let i=12;i<w-8;i+=15)a+=line(x+i,y-10,x+i-8,y+9,p[0],1,.5);
  a+=rect(x+w*.37,y+h-49,w*.26,49,p[0])+rect(x+w*.43,y+h-39,w*.14,25,p[3])+
    lamp(x+w*.5,y+h-47,p[4])+text(x+11,y+36,sign,p[4],13);
  return a;
}
const structures = {
  harbor: [[94,156,277,144,'01 / HARBORMASTER'],[744,138,293,170,'02 / SERVICE DEPOT']],
  works: [[93,133,256,128,'PUMP A / INTAKE'],[817,144,260,126,'PRESSURE MANIFOLD']],
  gardens: [[82,135,245,112,'SIGNAL GARDEN'],[835,132,267,112,'NORTH RELAY']],
  relay: [[100,137,287,151,'STATION A'],[815,137,287,151,'STATION B']],
  workshop: [[80,131,258,116,'ASSET WORKSHOP'],[865,131,255,116,'REPLAY BENCH']],
};
export function backdrop(zone) {
  const p=palettes[zone]; const next=random(zone.length*93);
  let a=`<defs>${gradient('sky',p[0],p[1])}<radialGradient id="glow"><stop stop-color="${p[4]}" stop-opacity=".43"/><stop offset="1" stop-color="${p[3]}" stop-opacity="0"/></radialGradient></defs>`;
  a+=rect(0,0,W,H,'url(#sky)');
  if(zone==='tower'||zone==='lantern'||zone==='archive'){
    a+=path('M0 336L134 281 199 306 343 245 483 329 610 276 758 328 878 251 1058 282 1200 248 V720H0Z',p[0],'opacity=".46"');
    for(let i=0;i<7;i++){
      const x=26+i*175;
      a+=path(`M${x} 534V231q0-74 62-101q62 27 62 101v303z`,p[0],`stroke="${p[2]}" stroke-width="5" opacity=".66"`);
      a+=path(`M${x+9} 486v-246q0-62 53-87q53 24 53 87v246z`,p[1],`stroke="${p[2]}" stroke-width="2"`);
      a+=line(x+62,175,x+62,483,p[2],2,.65)+line(x+14,320,x+110,320,p[2],2,.65);
    }
    for(let i=0;i<85;i++)a+=circle(next()*W,110+next()*385,next()*1.5+.2,p[4],`opacity="${.12+next()*.18}"`);
    a+=deck(28,519,1144,116,p,39);
    a+=line(0,644,1200,644,p[3],2,.65);
    if(zone==='archive')for(let x=93;x<1120;x+=202)a+=shed(x,406,123,118,p,'ARCHIVE');
    if(zone==='tower')for(let x=25;x<1200;x+=188)a+=line(x,114,x,620,p[0],10,.66);
  }else{
    a+=water(26,p);
    a+=deck(46,110,1108,480,p,11);
    a+=deck(142,591,912,52,p,139);
    for(const building of structures[zone])a+=shed(...building.slice(0,4),p,building[4]);
    for(let x=72;x<1160;x+=149)a+=lamp(x,568,p[4]);
    if(zone==='works'){
      a+=path('M73 365H1150M73 495H1150','none',`stroke="${p[3]}" stroke-width="3" opacity=".65"`);
      for(let x=72;x<1120;x+=34)a+=line(x,368,x,490,p[0],1,.5);
    }
    if(zone==='gardens')for(let x=175;x<1080;x+=165)a+=circle(x,352,46,p[0],`stroke="${p[2]}" stroke-width="4"`);
  }
  for(let i=0;i<560;i++){
    const x=next()*W,y=next()*H;
    a+=line(x,y,x+next()*8,y+1,p[4],1,next()*.15);
  }
  a+=rect(12,12,W-24,H-24,'none',`rx="12" stroke="${p[2]}" stroke-width="1" opacity=".57"`);
  return png(W,H,a);
}
export function mina() {
  return png(64,80,path('M13 70q16 11 38 0q-15-8-38 0','#111722','opacity=".62"')+
    path('M22 54l-3 15h9l5-14 4 14h9l-5-15z','#252b36')+
    path('M17 24q1-17 16-17q13 1 16 16l-3 19 3 17H16l2-17z','#d9a853','stroke="#412b25" stroke-width="3"')+
    circle(33,22,9,'#e7ae80')+path('M24 22q4-10 17-8l4 7q-6-17-19-11z','#84613c')+
    rect(41,32,11,18,'#2b716b','rx="3"')+rect(24,42,19,4,'#71503c')+circle(36,44,2,'#fbdb93'));
}
export function droneSheet() {
  let a='';
  for(let i=0;i<6;i++){
    const dy=Math.round(Math.sin(i*Math.PI/3)*4);
    const drone=path('M12 39l-11-4 5-6 13 5M53 40l11-6-6-5-12 6','#ac9f88')+
      circle(32,34,22,'#d8d3ba','stroke="#23303b" stroke-width="3"')+
      circle(32,32,13,'#433d43','stroke="#a67d60" stroke-width="2"')+
      circle(32,32,8,i%3===0?'#ffeba1':'#e1a652')+circle(34,29,3,'#fff3c9')+
      path('M25 55h14l-7 9z','#83d4c5','opacity=".7"');
    a+=`<g transform="translate(${i*64} ${dy})">${drone}</g>`;
  }
  return png(384,72,a);
}
export const plate = (color,stroke) => png(64,64,rect(1,1,62,62,color,`rx="10" stroke="${stroke}" stroke-width="2"`)+
  rect(8,8,48,48,'none',`rx="4" stroke="${stroke}" opacity=".44"`)+[9,55].flatMap(x=>[9,55].map(y=>circle(x,y,2,stroke))).join(''));
export function atlas() {
  const colors=['#2d4548','#47605e','#1b3546','#393744'];
  return png(128,32,colors.map((c,i)=>rect(i*32,0,32,32,c)+rect(i*32+1,1,29,29,'none','stroke="#73938c" opacity=".6"')+
    line(i*32+2,17,i*32+30,17,'#9fbab1',1,.31)+line(i*32+10,17,i*32+10,31,'#6b9a91',1,.42)).join(''));
}
export function tone(kind) {
  const hz=22050,seconds=kind==='ambience'?8:kind==='music'?8:1.6,n=Math.floor(hz*seconds),b=Buffer.alloc(44+n*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(hz,24);b.writeUInt32LE(hz*2,28);
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  const next=random(991);
  let filtered=0;
  for(let i=0;i<n;i++){
    const t=i/hz; let value;
    filtered=filtered*.957+(next()*2-1)*.043;
    if(kind==='ambience')value=(filtered*.42+Math.sin(t*Math.PI*2*47)*.022)*(0.73+Math.cos(t*Math.PI/2)*.13)*Math.min(1,t*8,(seconds-t)*8);
    else if(kind==='music')value=[110,164.75,220].reduce((sum,f,j)=>sum+Math.sin(t*Math.PI*2*f)*(.08-j*.018),0)*Math.pow(Math.sin(t*Math.PI/seconds),2);
    else value=(Math.sin(t*Math.PI*2*493.88)*.25+Math.sin(t*Math.PI*2*740)*.14+Math.sin(t*Math.PI*2*986)*.05)
      *Math.exp(-t*3.6)*Math.min(1,t/.015);
    b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*32767),44+i*2);
  }
  return b;
}
export const sources = { rect, path, circle, line, text };
