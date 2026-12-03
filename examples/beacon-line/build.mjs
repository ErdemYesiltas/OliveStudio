import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { H, W, atlas, backdrop, droneSheet, mina, palettes, plate, png, sources, tone } from './art.mjs';

const require = createRequire(import.meta.url);
const { createJiti } = createRequire(require.resolve('vite'))('jiti');
const jiti = createJiti(import.meta.url);
const { parseProject, inputFingerprint } = await jiti.import('../../apps/editor/src/project.ts');
const { effectTypesFor, makeObjectEffect } = await jiti.import('../../apps/editor/src/objectEffects.ts');
const { cameraFilterKinds } = await jiti.import('../../modules/engine/src/camera/filterSettings.ts');
const { containerDefaults, itemDefaults } = await jiti.import('../../modules/layout/src/contracts.ts');
const { compileGraph } = await jiti.import('../../modules/production-tools/src/models.ts');
const { compileScript } = await jiti.import('../../modules/scripts/src/compile.ts');
const { parseDirectorSource } = await jiti.import('../../apps/editor/src/directorModel.ts');
const output = import.meta.dirname;
const assets = [];
const entries = [];
const bundleNames = ['shared-ui', 'harbor', 'works', 'tower', 'gardens', 'archive', 'lantern', 'relay', 'workshop'];
function uuid(name) {
  const hash = createHash('sha256').update('beacon-line/' + name).digest('hex');
  return `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20,32)}`;
}
const bundles = bundleNames.map(name => ({ id: uuid('bundle/'+name), name }));
const folders = bundleNames.map(name => ({ id: uuid('folder/'+name), name, parentId: null }));
async function embed(file, bytes, bundle, media) {
  const alias = `project/${uuid(file)}/${file}`;
  const data = Buffer.from(await bytes);
  const target = join(output, 'assets', bundle);
  await mkdir(target, { recursive: true });
  await writeFile(join(target, file), data);
  if (media) for (const attachment of media.files) await writeFile(join(target, attachment.name), Buffer.from(attachment.data,'base64'));
  assets.push({ alias, data: data.toString('base64'), ...(media && {media}) });
  entries.push({ alias, name:file, folderId:uuid('folder/'+bundle), bundleId:uuid('bundle/'+bundle), tags:[bundle] });
  return alias;
}
const zoneArt = {};
for (const id of Object.keys(palettes)) zoneArt[id]=await embed(id+'-backdrop.png',backdrop(id),id);
const pilot = await embed('mina.png',mina(),'shared-ui');
const steel = await embed('steel-panel.png',plate('#294650','#8bc9c5'),'shared-ui');
const copper = await embed('copper-panel.png',plate('#72513e','#fed08f'),'works');
const tiles = await embed('quayside-atlas.png',atlas(),'works');
await writeFile(join(output,'assets','works','intake-grating.tmj'),JSON.stringify({
  type:'map',version:'1.10',tiledversion:'1.10.2',orientation:'orthogonal',renderorder:'right-down',
  infinite:false,width:24,height:3,tilewidth:32,tileheight:32,
  layers:[{id:1,type:'tilelayer',name:'Intake grating',width:24,height:3,x:0,y:0,opacity:1,visible:true,
    data:Array.from({length:72},(_,i)=>(Math.floor(i/24)+i%24)%4+1)}],
  tilesets:[{firstgid:1,name:'Quayside',image:'quayside-atlas.png',imagewidth:128,imageheight:32,
    tilecount:4,columns:4,tilewidth:32,tileheight:32,margin:0,spacing:0}],
},null,2)+'\n');
const falloff = await embed('beacon-glow.png',png(64,64,'<defs><radialGradient id="g"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffbf72" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#g)"/>'),'lantern');
const glowSound = await embed('relay-bell.wav',tone('bell'),'archive');
const ambience = await embed('harbor-rain.wav',tone('ambience'),'harbor');
const music = await embed('beacon-chord.wav',tone('music'),'lantern');
const frameNames = Array.from({length:6},(_,i)=>`flight-${i+1}`);
const frames = Object.fromEntries(frameNames.map((name,i)=>[name,{
  frame:{x:i*64,y:0,w:64,h:72},rotated:false,trimmed:false,sourceSize:{w:64,h:72},spriteSourceSize:{x:0,y:0,w:64,h:72},
}]));
const sheet = await embed('drone-flight.json',JSON.stringify({frames,animations:{hover:frameNames,signal:frameNames.slice(2,5)},
  meta:{image:'drone-flight.png',format:'RGBA8888',size:{w:384,h:72},scale:'1'}}),'gardens',
  {kind:'sheet',files:[{name:'drone-flight.png',data:(await droneSheet()).toString('base64')}]});
const {rect: artRect,path: artPath,circle: artCircle,line: artLine} = sources;
const lensArt = await embed('fresnel-lens.png',png(240,300,
  artRect(2,2,236,296,'#261f2c','rx="70" stroke="#ddb07a" stroke-width="4"')+
  Array.from({length:12},(_,i)=>artRect(13+i*6,12+i*7,214-i*12,276-i*14,'none',
    `rx="${62-i*3}" stroke="${i%2?'#caa377':'#7e644f'}" stroke-width="3"`)).join('')+
  artCircle(120,150,44,'#f7bf69','opacity=".77"')+artCircle(120,150,19,'#fff0a7')+
  artLine(20,150,220,150,'#d1bb8e',2)), 'lantern');
const depthArt = await embed('fresnel-depth.png',png(240,300,
  '<defs><radialGradient id="d"><stop stop-color="#fff"/><stop offset="1" stop-color="#141414"/></radialGradient></defs>'+
  artRect(0,0,240,300,'url(#d)')), 'lantern');
const normalArt = await embed('fresnel-normal.png',png(240,300,
  '<defs><radialGradient id="n"><stop stop-color="#8080ff"/><stop offset="1" stop-color="#a360d3"/></radialGradient></defs>'+
  artRect(0,0,240,300,'url(#n)')), 'lantern');
const pointerArt = await png(128,64,artCircle(32,33,28,'#49353b','stroke="#f5cc88" stroke-width="2"')+
  artCircle(32,33,18,'#725942')+artPath('M68 29h53v6H68z','#efca7a')+artCircle(70,32,6,'#a48652'));
const pointerAtlas = 'archive-gauge.png\nsize:128,64\nfilter:Linear,Linear\npma:false\nbase\nbounds:0,0,64,64\nneedle\nbounds:64,0,64,64\n';
const gauge = await embed('archive-gauge.json',JSON.stringify({
  skeleton:{spine:'4.2.0',width:128,height:64},
  bones:[{name:'root'},{name:'needle',parent:'root',length:32}],
  slots:[{name:'base',bone:'root',attachment:'base'},{name:'pointer',bone:'needle',attachment:'needle'}],
  skins:[{name:'default',attachments:{base:{base:{width:64,height:64}},pointer:{needle:{x:29,width:64,height:64}}}}],
  animations:{calibrate:{bones:{needle:{rotate:[{value:-80},{time:1,value:32},{time:2,value:80},{time:3,value:-80}]}}}},
}),'archive',{kind:'spine',files:[{name:'archive-gauge.atlas',data:Buffer.from(pointerAtlas).toString('base64')},
  {name:'archive-gauge.png',data:pointerArt.toString('base64')}]});

const position = (x,y) => ({x,y});
const node = (id,type,label,x,y,other={}) => ({id,type,label,position:position(x,y),...other});
const group = (id,label,children,other={}) => node(id,'Container',label,0,0,{children,...other});
const rect = (id,label,x,y,width,height,fill,other={}) => node(id,'Graphics',label,x,y,{width,height,fill,...other});
const sprite = (id,label,x,y,texture,other={}) => node(id,'Sprite',label,x,y,{texture, ...other});
const label = (id,value,x,y,size=20,fill='#eedac1',other={}) => node(id,'Text',id,x,y,{
  text:value,style:{fontSize:size,fontFamily:'Arial',fill},...other,
});
const widgets = (id,name,x,y,width=198,other={}) => node(id,'UIWidget',name,x,H+y,{
  screenSpace:{anchor:'bottom-left'},widget:{kind:'button',text:name,width,height:38},...other,
});
const sound = (id,name,x,y,asset,other={})=>node(id,'AudioSource',name,x,y,{asset,...other});
const light = (id,name,x,y,kind,color,radius,intensity=.6,shadows=false) =>
  node(id,'Light2D',name,x,y,{light:{kind,color,radius,intensity,shadows,flicker:0}});
const body = (bodyType,width,height,other={})=>({body:{bodyType,density:.002,friction:.16,
  restitution:.2,airFriction:.09,lockRotation:false,velocityX:0,velocityY:0,angularVelocity:0},colliders:[
  {id:'hull',kind:'box',data:{width,height,offsetX:0,offsetY:0,sensor:false,...other}},
]});
const worldLabel=(...args)=>label(...args);
const screenLabel=(id,value,x,y,size,fill)=>label(id,value,x,y,size,fill,{screenSpace:{anchor:'top-left'}});
const rail=[position(480,348),position(580,348),position(720,355)];
const camera = (id,postFXs=[],at=position(W/2,H/2)) => node(id+'-camera','Camera2D','Camera 2D',at.x,at.y,
  {visible:false,camera:{postFXs:[{type:'viewport',enabled:true},...postFXs]}});
const fx = (id,name,x,y)=>node(id,'Particles',name,x,y,{texture:falloff});
const sceneNames = {
  harbor:'Breakwater Hub',works:'Floodgate Works',tower:'Lens Tower',gardens:'Signal Gardens',
  archive:'Resonance Archive',lantern:'Lantern Chamber',relay:'Relay Yard',workshop:'Workshop & Replay',
  map:'Signal Chart',calibration:'Lens Calibration',projections:'Survey Grid Lab',optics:'Optics Lab',
};
const link=(target,mode='replace',kind='fade')=>({target,mode,transition:{kind,ms:320}});
const main=['harbor','works','tower','gardens','archive','lantern'];
const tasks={
  harbor:['01 / BREAKWATER HUB','Report to the harbormaster.','Reach the depot, then collect the cell.'],
  works:['02 / FLOODGATE WORKS','Align the cart with the power socket.','Confirm pressure contact, then open the floodgate.'],
  tower:['03 / LENS TOWER','Reach the platform above the yellow gantry.','Use A/D and Space. Down drops through one-way platforms.'],
  gardens:['04 / SIGNAL GARDENS','Send the drone to the relay and change its route.','Watch the drone arrive before continuing.'],
  archive:['05 / RESONANCE ARCHIVE','Listen for the bell and align the mirror.','Match the signal, then inspect the gauge.'],
  lantern:['06 / LANTERN CHAMBER','Align both circuits to ignite the beacon.','The final camera rail follows the beam.'],
  relay:['07 / RELAY YARD','Local co-op · Start the server in Multiplayer.','Activate the two consoles to stage a relay handoff.'],
  workshop:['08 / WORKSHOP & REPLAY','Inspect live object, lighting and material stations.','Return to the harbor when ready.'],
};
function ui(id,commands) {
  return [
    screenLabel(id+'-heading',tasks[id][0],28,22,24,'#ffd399'),
    screenLabel(id+'-status',tasks[id][1],29,52,15,'#cce4dc'),
    screenLabel(id+'-hint',tasks[id][2],29,75,13,'#a8bec0'),
    ...commands.map(([key,name],index)=>widgets(id+'-'+key,name,28+(index%2)*179,-52-Math.floor(index/2)*45,170)),
  ];
}
const screenCommands={
  harbor:[['a','1 · Briefing'],['b','2 · Collect cell'],['continue','Enter Works'],['map','Signal chart'],['relay','Relay yard'],['workshop','Workshop'],['save','Save slot 1'],['language','EN / TR']],
  works:[['a','1 · Move cart'],['b','2 · Pressurize'],['continue','Enter Tower'],['return','Harbor']],
  tower:[['a','1 · Call lift'],['b','2 · Align antenna'],['continue','Enter Gardens'],['save','Save slot 2']],
  gardens:[['a','1 · Deploy drone'],['b','2 · Switch route'],['continue','Enter Archive'],['map','Signal chart'],['survey','Survey grids']],
  archive:[['a','1 · Ring bell'],['b','2 · Align mirror'],['continue','Enter Lantern'],['map','Inspect gauge']],
  lantern:[['a','1 · Align west'],['b','2 · Align east'],['finish','Ignite beacon'],['return','Harbor']],
  relay:[['a','Power relay A'],['b','Power relay B'],['return','Harbor']],
  workshop:[['a','Burst particles'],['b','Change palette tile'],['return','Harbor'],['load','Load slot 2'],['optics','Optics lab'],['pulse','Pulse test lamp']],
};
const marker=(id,title,x,y)=>[
  rect(id+'-target',title,x-25,y-25,50,50,'#b68d54',{shape:'ellipse',alpha:.76}),
  worldLabel(id+'-sign',title,x-34,y+31,12,'#ffe1a2'),
];
function mapNode(id,x,y,columns,rows,settings={}) {
  const grid=Array.from({length:columns*rows},(_,i)=>(Math.floor(i/columns)+i%columns)%4);
  return node(id,'Tilemap',id,x,y,{texture:tiles,columns,rows,tileWidth:32,tileHeight:32,tiles:grid,...settings});
}
const minaIn=(id,x,y,other={})=>sprite(id+'-mina','Mina',x,y,pilot,{scale:position(.75,.75),anchor:position(.5,.56),...other});
const droneIn=(id,x,y,other={})=>node(id+'-drone','AnimatedSprite','Beacon Drone',x,y,{asset:sheet,animation:'hover',playing:true,
  speed:8,loop:true,sheetMarkers:[{name:'Signal peak',frame:2,clip:'signal'}],scale:position(.61,.61),...other});
const staticFloor=(id,x,y,width,height,other={})=>rect(id,id,x,y,width,height,'#5e777a',{pivot:position(width/2,height/2),
  physics:body('static',width,height),...other});
const audibles=(id)=>[
  sound(id+'-bell','Relay Bell',820,338,glowSound,{volume:.65,spatial:true,minDistance:200,maxDistance:1000,pitchJitter:.035,volumeJitter:.1,
    ...(id==='archive'&&{cone:{innerAngle:130,outerAngle:220,outerGain:.35,offset:180},doppler:{strength:.35},occlusion:{gain:.48}}),markers:[{id:'latch',name:'Relay latch',time:.16}]}),
  sound(id+'-rain','Rain on the quay',550,420,ambience,{volume:.24,loop:true,autoplay:true,bus:'sfx'}),
];
const platformer=(id,at)=>minaIn(id,at.x,at.y,{character:{width:24,height:44,airJumps:0,horizontalAxis:'walk_x',verticalAxis:'walk_y'}});
const platform=(id,x,y,width,height,oneWay=false)=>staticFloor(id,x,y,width,height,{physics:undefined,platform:{width,height,oneWay}});
const meterGraph = {
  id:'meter-status',scriptId:'meter-machine',name:'Meter Status',initial:'ready',
  states:[
    {key:'ready',entry:[{kind:'set',field:'alpha',value:.48}]},
    {key:'pulse',entry:[{kind:'set',field:'alpha',value:1}]},
  ],
  edges:[
    {id:'flash',from:'ready',to:'pulse',event:'FLASH',afterMs:1800},
    {id:'settle',from:'pulse',to:'ready',event:'SETTLE',afterMs:460},
  ],
  layout:{ready:{x:100,y:100},pulse:{x:400,y:100}},
};
const meterSource = compileGraph(meterGraph);
const meterScript = {id:meterGraph.scriptId,name:'Workshop Meter Behavior',source:meterSource,
  ...compileScript(meterSource,'Workshop Meter Behavior')};
if(meterScript.error)throw new Error(meterScript.error);
const pulsePadGraph = {
  nodes:[
    {id:'press',kind:'event',x:40,y:90,trigger:{type:'widget.activate',sourceId:'workshop-pulse',event:''}},
    {id:'on',kind:'action',x:260,y:90,action:{id:'show-lamp',type:'entity.active',targetId:'workshop-test-lamp',value:true}},
    {id:'hold',kind:'delay',x:480,y:90,seconds:1.2},
    {id:'off',kind:'action',x:700,y:90,action:{id:'hide-lamp',type:'entity.active',targetId:'workshop-test-lamp',value:false}},
  ],
  links:[['press','on'],['on','hold'],['hold','off']].map(([from,to])=>({id:from+'-'+to,from,to,port:'next'})),
};
const drawings={
  harbor:[...marker('briefing','BRIEFING',250,332),...marker('power','POWER CELL',851,385),minaIn('harbor',223,413),
    droneIn('harbor',312,421),...audibles('harbor'),node('harbor-listener','AudioListener','Dock Listener',425,414)],
  works:[mapNode('Intake grating',88,379,24,3,{streamChunks:true}),...marker('socket','POWER SOCKET',820,428),minaIn('works',240,508),
    rect('works-cart','Power Cart',420,431,80,44,'#be8049',{pivot:position(40,22),physics:body('dynamic',80,44)}),
    staticFloor('North Track Guide',601,390,320,12),staticFloor('South Track Guide',601,472,320,12),
    rect('works-pressure','Pressure Contact Sensor',817,430,64,54,'#4b9291',{alpha:.5,pivot:position(32,27),physics:body('static',64,54,{sensor:true})}),
    rect('works-gate','Floodgate Arm',918,350,140,13,'#cd9e70',{pivot:position(10,6)}),
    rect('works-stop','Mooring stop',1023,458,22,22,'#857e75',{pivot:position(11,11),physics:body('static',22,22)}),
    rect('works-spring','Spring-loaded mooring buffer',1013,494,60,18,'#e2ab61',{
      pivot:position(30,9),physics:{...body('dynamic',60,18),joints:[{id:'mooring-spring',data:{
        kind:'spring',target:'works-stop',anchorX:0,anchorY:0,targetAnchorX:0,targetAnchorY:0,
        length:36,stiffness:.12,damping:.12,collideConnected:false,
      }}]},
    }),...audibles('works')],
  tower:[platform('Lower Walkway',563,610,1105,28),platform('Upper Landing',847,299,410,28,true),
    platform('Mid Landing',162,467,309,23,true),platform('Maintenance Catwalk',708,463,225,18,true),
    platform('Service Lift',526,555,148,23,true),
    rect('tower-ladder','Service ladder',684,444,31,304,'#ad825c',{alpha:.62,pivot:position(15.5,152),platform:{width:31,height:304,ladder:true}}),
    ...marker('antenna','ANTENNA',929,252),platformer('tower',position(161,546)),...audibles('tower')],
  gardens:[mapNode('Iso signal mosaic',577,325,6,6,{tileProjection:'isometric'}),
    node('gardens-grid','Container','Navigation Grid',W/2,H/2,{children:[],navigationGrid:{width:W,height:H,cellSize:24,clearance:12,diagonal:true,show:false,movingObstacles:true}}),
    droneIn('gardens',211,462,{navigationAgent:{speed:156,arriveDistance:12,follow:'',repath:.3,face:false}}),minaIn('gardens',168,496),...marker('garden-relay','RELAY',997,457),
    rect('garden-barrier','Flood Barrier',552,400,30,118,'#bd8a58',{pivot:position(15,59),physics:body('static',30,118)}),...audibles('gardens')],
  archive:[droneIn('archive',270,425),minaIn('archive',327,474),node('archive-gauge','Spine','Spine Gauge',665,392,
    {asset:gauge,animation:'calibrate',playing:true,loop:true,scale:position(3,3)}),
    sprite('archive-lens','Fresnel Study',963,335,lensArt,{anchor:position(.5,.5),scale:position(.57,.57),surfaceMaps:{normal:normalArt,depth:depthArt},
        effects:[{type:'photoDepth',texture:depthArt,strengthX:12,strengthY:9}]}),
    ...marker('mirror','MIRROR ALIGNMENT',862,473),...audibles('archive'),node('archive-listener','AudioListener','Archive Listener',666,451)],
  lantern:[...Array.from({length:10},(_,index)=>group('lantern-depth-'+index,'Depth '+String(index+1).padStart(2,'0'),[
    rect('lantern-rib-'+index,'Brass frame '+(index+1),50+index*112,193+index%2*24,14,340,
      index%2?'#727181':'#806b66',{alpha:.35+index*.039}),
  ],{zIndex:index+1})),
    sprite('lantern-lens','Fresnel Lens',600,343,lensArt,{anchor:position(.5,.5),scale:position(.84,.84),surfaceMaps:{normal:normalArt,depth:depthArt},zIndex:11}),
    sprite('lantern-beam','Beacon Beam',803,298,falloff,{anchor:position(.5,.5),scale:position(11,3),visible:false,zIndex:13}),
    minaIn('lantern',453,511,{zIndex:12,shadowCaster:'bounds'}),droneIn('lantern',748,484,{zIndex:12}),
    ...marker('west','WEST CIRCUIT',360,462),...marker('east','EAST CIRCUIT',850,462),
    fx('lantern-embers','Lens Embers',601,285),...audibles('lantern'),
    sound('lantern-music','Beacon Chord',600,340,music,{volume:.53,bus:'music'}),
    light('lantern-key','Warm Fresnel Key',600,348,'point','#ffd29d',270,.88,true),
    light('lantern-search','Harbor Search Beam',700,315,'spot','#f8b058',320,.86),
    light('lantern-moon','Moon Wash',460,120,'directional','#8daada',280,.34),
    light('lantern-fill','Side Window Fill',260,290,'area','#7ebabd',180,.48),
    light('lantern-work','Local Station Ambient',830,420,'localAmbient','#baa1d7',170,.34)],
  relay:[...marker('relay-a','STATION A',280,388),...marker('relay-b','STATION B',916,387),
    minaIn('relay',424,444,{networkPlayer:{speed:210,left:'left',right:'right',up:'up',down:'down'}}),
    sprite('relay-generator','Shared Generator',610,428,copper,{anchor:position(.5,.5),scale:position(1.2,1.2)}),...audibles('relay')],
  workshop:[sprite('workshop-sample','Texture sample',320,348,steel,{shader:{shaderId:'signal-sweep',values:{uStrength:.38},padding:0}}),node('workshop-rope','MeshRope','Copper cable',801,236,
    {texture:copper,length:180,thickness:24}),node('workshop-plane','MeshPlane','Bent service banner',460,236,
      {texture:steel,width:210,height:69,bend:.12}),node('workshop-panel','NineSliceSprite','Nine-slice terminal',138,448,
        {texture:steel,width:215,height:67}),node('workshop-meter','BitmapText','Bitmap Readout',171,463,{text:'50.00 Hz',behavior:{scriptId:'meter-machine',params:{},refs:{}}}),
    rect('workshop-test-lamp','Pulse lamp',377,403,18,18,'#ffc882',{shape:'ellipse',visible:false}),
    rect('workshop-logic','Pulse Controller',352,421,72,27,'#60433c',{logicGraph:pulsePadGraph}),
    node('workshop-belt','TilingSprite','Repeating conveyor',728,445,{texture:copper,width:320,height:70}),
    mapNode('workshop-paint',470,445,7,3),fx('workshop-burst','Burst preview',595,355),droneIn('workshop',475,311),
    node('workshop-bone-root','Container','Service rig',825,353,{rig:{kind:'skeleton'},children:[
      node('workshop-link','Container','Articulated arm',0,0,{rig:{kind:'bone',length:100},children:[
        sprite('workshop-link-arm','Arm plate',42,0,copper,{anchor:position(.5,.5),scale:position(1.3,.24)})]})]}),
    ...audibles('workshop')],
};
const donor = group('prefab-relay-root','Relay Fixture',[
  sprite('prefab-relay-face','Faceplate',10,10,steel),
  rect('prefab-relay-indicator','Indicator',37,13,12,12,'#ffca82',{shape:'ellipse'}),
]);
const secondDonor=structuredClone(donor);
secondDonor.label='Relay Fixture Night';
secondDonor.children[1].fill='#71dfca';
const prefabs=[
  {id:'relay-fixture',name:'Relay Fixture',root:donor,timeline:[]},
  {id:'relay-night',name:'Relay Fixture Night',base:'relay-fixture',root:secondDonor,timeline:[]},
];
for(const id of main){
  const root=structuredClone(donor);const objects={};
  root.position=position(640,236);
  for(const object of [root,...root.children]){objects[object.id]=id+'-'+object.id;object.id=objects[object.id];}
  root.prefab={source:'relay-fixture',objects,tracks:{}};
  drawings[id].push(root);
}

const composition = (id,name,children,event='') =>
  ({id,name,event,source:JSON.stringify({type:'sequence',children},null,2)});
const triggerComposition = (target,name,signal) => composition(target+'-trigger',name,[
  {type:'waitForGameSignal',target:signal},{type:'composition',name:target==='floodgate-start'?'Floodgate Start':'Beacon Ignition'},
],'scene:ready');
const worksDirector=composition('floodgate-start','Floodgate Start',[
  {type:'audioSource',target:'works-bell',action:'play'},
  {type:'waitForAudioMarker',target:'works-bell',marker:'latch'},
  {type:'physics',target:'works-cart',action:'velocity',x:0,y:0},
  {type:'camera',shake:{intensity:4,ms:220}},
  {type:'camera',rail:{from:0,to:100},ms:3100,ease:'sine.inOut'},
  {type:'delay',ms:4100},
  {type:'sendGameSignal',target:'pump-cycle-done'},
]);
const finale=composition('beacon-ignition','Beacon Ignition',[
  {type:'audioSource',target:'lantern-music',action:'play'},
  {type:'visibility',target:'lantern-beam',visible:true},
  {type:'particles',target:'lantern-embers'},
  {type:'camera',rail:{from:0,to:100},ms:6200,ease:'sine.inOut'},
  {type:'camera',zoom:1.10,ms:1600,ease:'sine.inOut'},
  {type:'mixSnapshot',target:'signal-clear',action:'apply',seconds:.6},
  {type:'sendGameSignal',target:'beacon-finished'},
]);
const authoredRoot = object => object.networkPlayer || object.platform || object.character || object.navigationGrid || object.zIndex > 0;
const scenes=Object.keys(palettes).map((id)=>{
  const postFXs=id==='lantern'||id==='works'?[{type:'limits',mode:'rail',rail}]:[];
  if(id==='lantern') postFXs.push({type:'depth',useDepth:true,filter:'gaussian',strength:12,scale:2,distance:8,distribution:'sine.inOut'},
    {type:'curve',angle:12,direction:'convex',enabled:false,useDepth:true},
    {type:'tiltShift',enabled:false,focus:54,gradient:170,blur:6},
    {type:'framing',enabled:false,aspectRatio:'16:9',width:1152,height:648});
  if(id==='tower') postFXs.push({type:'follow',target:'tower-mina',mode:'tracking',lookAheadSeconds:.2,lookAheadDistance:84,
    deadzoneWidth:110,deadzoneHeight:95,smoothing:5,enabled:false});
  const links=[...(main.includes(id)&&id!=='lantern'?[link(main[main.indexOf(id)+1])]:[]),...(id!=='harbor'?[link('harbor')]:[
    link('relay'),link('workshop'),link('map','add','overlay'),link('map','remove','overlay'),
  ]),...(id==='gardens'?[link('map','add','overlay'),link('map','remove','overlay'),link('projections')]:[]),...(id==='workshop'?[link('optics')]:[]),...(id==='archive'?[link('calibration','push','zoom')]:[])];
  const layoutHud = id==='harbor' ? [group('harbor-stamp','Weather HUD',[
    label('harbor-weather','STORM WATCH',0,0,13,'#ffda9e',{layoutItem:{...itemDefaults,width:115,height:22}}),
    label('harbor-channel','RELAY 06',0,0,13,'#b7d8db',{layoutItem:{...itemDefaults,width:76,height:22}}),
  ],{position:position(1174,24),screenSpace:{anchor:'top-right'},layout:{...containerDefaults,width:226,height:38,
    anchorX:1,anchorY:0,background:'#13262e',borderColor:'#507178',borderWidth:1,gap:6,padding:8,
    breakpoints:[{id:uuid('hud/narrow'),maxWidth:780,overrides:{width:112,height:58,direction:'column',gap:2}}]}})] : [];
  const art=sprite(id+'-art','Painted '+sceneNames[id]+' Backdrop',0,0,zoneArt[id],{anchor:position(0,0),locked:true,zIndex:-5});
  return {id,name:sceneNames[id],background:{color:palettes[id][0]},links,objects:[
    camera(id,postFXs,position(W/2,H/2)),art,group(id+'-world',sceneNames[id]+' World',drawings[id].filter(object=>!authoredRoot(object))),
    ...drawings[id].filter(authoredRoot),
    ...ui(id,screenCommands[id]),...layoutHud,
  ],...(id==='lantern'&&{lighting:{enabled:true,ambient:'#4a4c64'},cinematics:{director:[finale,triggerComposition('beacon-ignition','Ignition on signal','ignite')]}}),
  ...(id==='works'&&{cinematics:{director:[worksDirector,triggerComposition('floodgate-start','Pump on pressure signal','pump-ready')]},timeline:[
    {id:'works-arm-turn',target:'works-gate',property:'rotation',keys:[
      {id:'arm-closed',time:0,value:0,ease:'linear'},{id:'arm-open',time:1.8,value:-75,ease:'easeInOut'},
    ]},
  ]})};
});
scenes.push({id:'map',name:sceneNames.map,objects:[
  rect('map-back','Chart Panel',26,101,435,139,'#273d48',{screenSpace:{anchor:'top-left'}}),
  screenLabel('map-title','SIGNAL CHART / COASTAL DISTRICT',47,118,20,'#f9c67e'),
  screenLabel('map-route','QUAY → PUMP → TOWER → GARDENS',47,158,16,'#d1e6df'),
  screenLabel('map-route2','ARCHIVE → LANTERN',47,188,16,'#d1e6df'),
]},{id:'calibration',name:sceneNames.calibration,background:{color:'#241e2b'},objects:[
  camera('calibration'),sprite('calibration-art','Archive Depth',0,0,zoneArt.archive,{anchor:position(0,0)}),
  node('calibration-gauge','Spine','Calibration Gauge',600,420,{asset:gauge,animation:'calibrate',playing:true,loop:true,scale:position(3,3)}),
  screenLabel('calibration-heading','LENS CALIBRATION / STACKED SCENE',28,22,24,'#ffd399'),
  widgets('calibration-return','Return to Archive',28,-52),
]});
const projections = [
  ['Hexagonal',164,{tileProjection:'hexagonal',tileStaggerAxis:'y',tileStaggerIndex:'odd',tileHexSide:12}],
  ['Staggered',493,{tileProjection:'staggered',tileStaggerAxis:'y',tileStaggerIndex:'even'}],
  ['Oblique',816,{tileProjection:'oblique',tileSkewX:9,tileSkewY:-4}],
];
scenes.push({id:'projections',name:sceneNames.projections,background:{color:'#20353b'},links:[link('gardens')],objects:[
  camera('projections'),
  screenLabel('survey-title','SURVEY GRID LAB',28,22,24,'#ffd399'),
  screenLabel('survey-hint','Compare diamond row offsets, hex edges and oblique shearing at equal tile size.',29,58,15,'#cce4dc'),
  ...projections.flatMap(([title,x,options])=>[
    rect('survey-plate-'+title,title+' plate',x-50,182,306,314,'#2d4650'),
    worldLabel('survey-label-'+title,title,x,217,23,'#ffd399'),
    mapNode('survey-'+title,x,281,6,5,options),
  ]),
  widgets('projections-return','Back to Gardens',28,-52),
]});
const effects = effectTypesFor('Sprite').map(type=>({
  ...makeObjectEffect(type),...(type==='photoDepth'&&{texture:depthArt}),enabled:false,
}));
const filters = [...cameraFilterKinds.map(type=>({type,enabled:false})),
  {type:'move',enabled:false,x:643,y:366,ease:'sine.inOut'},
  {type:'focus',enabled:false,target:'optics-focus',padding:140,ease:'power2.inOut'},
  {type:'rotate',enabled:false,angle:8,ease:'sine.inOut'},
  {type:'shake',enabled:false,amplitude:10,duration:.7,useDepth:true,distribution:'sine.in'},
  {type:'zoom',enabled:false,value:1.12,duration:.8,ease:'power2.inOut'},
];
scenes.push({id:'optics',name:sceneNames.optics,background:{color:'#181e2c'},links:[link('workshop')],objects:[
  camera('optics',filters),
  sprite('optics-art','Backdrop',0,0,zoneArt.workshop,{locked:true,zIndex:-5}),
  screenLabel('optics-title','OPTICS LAB  /  CAMERA & MATERIALS',28,22,24,'#ffd399'),
  screenLabel('optics-hint','Select Camera 2D for filter previews or a sample tile for its local effect.',29,58,15,'#cce4dc'),
  ...effects.flatMap((effect,i)=>{
    const x=145+(i%8)*132,y=181+Math.floor(i/8)*119;
    return [
      sprite('optics-panel-'+effect.type,effect.type,x,y,steel,{anchor:position(.5,.5),scale:position(1.65,1.1),effects:[effect]}),
      worldLabel('optics-label-'+effect.type,effect.type,x,y+48,14,'#e1d3b9',{anchor:position(.5,1)}),
    ];
  }),
  sprite('optics-focus','Lens focus target',1018,550,lensArt,{anchor:position(.5,.5),scale:position(.35,.35)}),
  widgets('optics-return','Back to Workshop',28,-52),
]});
const {makeScripts,inputMap,content,tests}=await import('./rules.mjs');
const project={
  version:2,startup:'harbor',config:{renderer:{width:W,height:H,scaleMode:'FIT',background:'#101d29'},profiles:{
    common:{landscape:{renderer:{width:W,height:H,scaleMode:'FIT'}}},
    desktop:{renderer:{resolution:1}},mobile:{portrait:{renderer:{width:640,height:900,scaleMode:'FIT'}},landscape:{renderer:{width:960,height:576,scaleMode:'FIT'}}},
    tablet:{portrait:{renderer:{width:768,height:1024,scaleMode:'FIT'}},landscape:{renderer:{width:1120,height:720,scaleMode:'FIT'}}},
  }},assets,assetLibrary:{folders,bundles,entries},scenes,prefabs,content,inputMap,tests,scripts:makeScripts(sceneNames),
  behaviorGraphs:{version:1,items:[meterGraph]},
  signals:['pump-ready','pump-cycle-done','ignite','beacon-finished'].map(id=>({id,name:id.replaceAll('-','_')})),
  globals:{version:1,items:[...['power_cell','pump_primed','tower_aligned','drone_arrived','mirror_aligned','beacon_lit'].map(name=>({id:name,name,type:'boolean',initial:false})),{id:'crew_seconds',name:'crew_seconds',type:'number',initial:0}]},
  gameSave:{key:uuid('saves'),revision:1,slotCount:2},physics:{gravityX:0,gravityY:0,layers:['World','Payload','Sensor']},
  shaders:{version:1,items:[{id:'signal-sweep',name:'Signal Sweep',source:`
uniform float uStrength; // 0..1 = 0.38
vec4 effect(vec2 uv) {
  vec4 color = tex(uv);
  float sweep = pow(max(0.0, sin(unit(uv).x * 6.283 - uTime * 2.2)), 6.0);
  return vec4(color.rgb + vec3(0.20, 0.46, 0.55) * sweep * uStrength * color.a, color.a);
}`.trim()}]},
  gameData:{version:1,tables:[{id:'spares',name:'Station Inventory',
    fields:[{key:'part',label:'Part',kind:'string',default:''},{key:'mass',label:'Mass kg',kind:'number',default:1,min:0,max:50}],
    rows:[{id:'cell',values:{part:'Power cell',mass:8}},{id:'fresnel',values:{part:'Fresnel lens',mass:18}}],
  }],bindings:[]},
  gameplayLab:{version:1,presets:[{id:'tower-technician',name:'Tower Technician',values:{airJumps:0,wallJump:true,speed:240}}]},
  motionPresets:[{id:'relay-flicker',name:'Relay Power Pulse',origin:position(0,0),tracks:[{
    property:'alpha',keys:[{time:0,value:1,ease:'linear'},{time:.3,value:.45,ease:'easeInOut'},{time:.85,value:1,ease:'easeInOut'}],
  }]}],
  brushes:{version:1,items:[{id:'relay-placement',name:'Quayside Relay Fixtures',kind:'prefab',prefabId:'relay-fixture',spacing:72,jitter:3}]},
  audioMix:{version:1,master:.88,music:.77,sfx:.88,ui:.85,snapshots:[
    {id:'signal-clear',name:'Signal Clear',gains:{master:1,music:1,sfx:.56,ui:1}},
    {id:'storm-watch',name:'Storm Watch',gains:{master:.9,music:.52,sfx:1,ui:.95}},
  ]},
  multiplayer:{version:1,enabled:false,provider:'colyseus',room:'beacon-relay',maxPlayers:2,tickRate:20,reconnectSeconds:25,interpolationMs:100,endpoint:''},
  world:{version:1,rooms:main.map((sceneId,index)=>({sceneId,x:index*490,y:index%2*150,width:400,height:240})),portals:[]},
};
project.scripts.items.push(meterScript);
try {
  const fingerprint = inputFingerprint(parseProject(project));
  project.inputRecordings = [{id:'pump-cart-run',name:'Power cart to pressure sensor',sceneId:'works',
    fingerprint,seed:25,rate:1,language:'en',profile:{device:'desktop',orientation:'landscape'},
    frames:Array.from({length:180},(_,index)=>({delta:1000/60,
      ...(index===15&&{events:[{kind:'widget',id:'works-a',value:true}]}),
    })),
  }];
  parseProject(project);
  for(const scene of scenes) for(const composition of scene.cinematics?.director??[]) parseDirectorSource(composition.source);
}
catch(error){ console.error(error.issues?.map(issue=>[issue.path.join('.'),issue.message])??error);process.exit(1); }
await writeFile(join(output,'Beacon Line.json'),JSON.stringify(project,null,2)+'\n');
console.log(`${scenes.length} scenes, ${assets.length} embedded assets and ${bundles.length} bundles.`);
