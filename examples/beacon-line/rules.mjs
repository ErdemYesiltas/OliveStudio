const controls = {
  left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],
  dash:['ShiftLeft'],jump:['Space'],a:['Digit1'],b:['Digit2'],proceed:['KeyE'],chart:['Tab'],
};
const keyboard = code => ({type:'key',code});
export const inputMap={
  version:1,deadzone:.2,
  actions:[...Object.entries(controls).map(([name,keys])=>({id:name,name,kind:'button',bindings:keys.map(keyboard)})),
    {id:'walk-x',name:'walk_x',kind:'axis',bindings:[{type:'gamepadAxis',index:0,invert:false}]},
    {id:'walk-y',name:'walk_y',kind:'axis',bindings:[{type:'gamepadAxis',index:1,invert:false}]}],
  touchControls:{visibility:'touch',stick:{x:'walk-x',y:'walk-y'},buttons:[
    {actionId:'jump',label:'Jump'},{actionId:'proceed',label:'Continue'},
  ]},
};
export const content={
  dialogues:{version:1,items:[{id:'harbor-briefing',name:'Harbormaster Briefing',start:'welcome',lines:[
    {id:'welcome',speaker:'Harbormaster',text:'The beacon went dark at dusk. Take a power cell from the depot.',next:'',event:'',choices:[
      {id:'route',text:'Where do I take it?',next:'pipe'},{id:'weather',text:'How bad is the storm?',next:'wind'},
    ]},
    {id:'pipe',speaker:'Harbormaster',text:'Seat the cell in the pressure socket. Follow the copper track.',next:'',event:'',choices:[]},
    {id:'wind',speaker:'Harbormaster',text:'Stay on the marked decks. The lantern crew is waiting for your signal.',next:'',event:'',choices:[]},
  ]}]},
  localization:{version:1,defaultLanguage:'en',languages:[{id:'en',name:'English'},{id:'tr',name:'Türkçe'}],entries:[
    {key:'harbor.briefing',values:{en:'Report to the harbormaster.',tr:'Liman ustasından görevi al.'}},
    {key:'lantern.success',values:{en:'SIGNAL RESTORED · The harbor is safe.',tr:'SİNYAL YENİDEN AÇIK · Liman güvende.'}},
  ]},
  achievements:{version:1,items:[
    {id:'power-restored',name:'Power Restored',description:'Pressurize the floodgate.',hidden:false},
    {id:'signal-restored',name:'Signal Restored',description:'Ignite the coastal beacon.',hidden:false},
  ], boards:[{id:'crew-times',name:'Crew Times',order:'low',globalId:'crew_seconds'}]},
};
export const tests={version:1,proofs:[],items:[
  {id:'harbor-start',name:'Harbor starts with Mina on the quay',sceneId:'harbor',frames:2,seed:11,
    events:[],assertions:[{frame:2,field:'x',op:'==',entityId:'harbor-mina',expected:223}]},
  {id:'pump-contact',name:'Power cart reaches the pressure sensor',sceneId:'works',recordingId:'pump-cart-run',frames:180,seed:25,
    events:[],assertions:[{frame:180,field:'sensorOverlap',op:'==',entityId:'works-cart',targetId:'works-pressure',expected:true}]},
  {id:'workshop-samples',name:'Texture comparison station is visible',sceneId:'workshop',frames:2,seed:14,
    events:[],assertions:[{frame:2,field:'visible',op:'==',entityId:'workshop-sample',expected:true}]},
]};

const common = `
function status(message) {
  const text = game.find(ZONE + '-status');
  if (text) text.text = message;
  game.log(ZONE + ': ' + message);
}
function chime() {
  const bell = game.find('Relay Bell');
  if (bell) bell.sound().play();
}
function moveToward(id, x, y, rate, dt) {
  const actor = game.find(id);
  if (!actor) return false;
  const dx = x-actor.x, dy = y-actor.y, distance = Math.hypot(dx,dy);
  if (distance < 4) return true;
  const tick = Math.min(1, rate * dt / distance);
  actor.x += dx*tick; actor.y += dy*tick;
  return false;
}
function openMap(self) {
  if (self.state.chart) game.removeScene('Signal Chart');
  else game.addScene('Signal Chart');
  self.state.chart = !self.state.chart;
}
exports.onWidget = function(self,event) {
  if (event.type !== 'widget.activate' || !event.sourceId.startsWith(ZONE + '-')) return;
  command(self,event.sourceId.slice(ZONE.length+1));
};
exports.onInput = function(self,action,phase) {
  if (phase !== 'pressed') return;
  if (action === 'a' || action === 'b') command(self,action);
  if (action === 'chart' && ['harbor','gardens','archive'].includes(ZONE)) command(self,'map');
  if (action === 'proceed' && !game.dialogue.current) command(self,ZONE === 'lantern' ? 'finish' : ZONE === 'calibration' ? 'return' : 'continue');
};
`;
const stories = {
  harbor:`
function command(self,key) {
  if (key === 'language') {
    game.setLanguage(game.language === 'tr' ? 'en' : 'tr');
    status(game.t('harbor.briefing'));
  }
  if (key === 'a') {
    self.state.briefed = true;
    game.dialogue.start('Harbormaster Briefing');
    status('Briefed · Collect the cell from the service depot.');
  }
  if (key === 'b') {
    if (!self.state.briefed && !globals.power_cell) return status('Speak to the harbormaster first.');
    self.state.depot = true;
    status('Mina is moving the cell off the service rack.');
  }
  if (key === 'continue') {
    if (globals.power_cell) game.changeScene('Floodgate Works');
    else status('Collect the power cell before entering Works.');
  }
  if (key === 'map') openMap(self);
  if (key === 'relay') game.changeScene('Relay Yard');
  if (key === 'workshop') game.changeScene('Workshop & Replay');
  if (key === 'save') { game.saves.save(1); status('Harbor saved · Slot 1'); }
}
exports.update = (self,dt) => {
  const person = game.find('Mina');
  if (!person) return;
  const x = Number(game.isDown('right')) - Number(game.isDown('left'));
  const y = Number(game.isDown('down')) - Number(game.isDown('up'));
  if (self.state.depot) {
    if (moveToward('Mina',845,420,330,dt)) {
      self.state.depot = false; globals.power_cell = true; chime(); status('Cell secured · Enter Floodgate Works.');
    }
  } else {
    person.x = Math.max(80,Math.min(1100,person.x+x*190*dt));
    person.y = Math.max(315,Math.min(566,person.y+y*190*dt));
  }
};`,
  works:`
exports.start = (self) => { if(globals.pump_primed) self.state.open = true; };
function command(self,key) {
  if (key === 'a') {
    const cart=game.find('Power Cart');
    cart.body.teleport(420,431);
    cart.body.velocity={x:230,y:0};
    self.state.rolling=true;
    status('Power cart rolling toward the sensor.');
  }
  if (key === 'b') {
    const cart=game.find('Power Cart');
    if (!game.physics.objectsIn(785,403,64,54).some(target => target.id === cart.id)) return status('Wait until the power cart has entered the sensor.');
    globals.pump_primed=true; self.state.gateAge=0;
    game.signals.emit('pump_ready');
    game.achievements.unlock('Power Restored');
    status('Pressure confirmed · Running Floodgate Start.');
  }
  if (key==='continue') {
    if(self.state.open) game.changeScene('Lens Tower');
    else status('Open the gate and wait for the pump cycle.');
  }
  if (key==='return') game.changeScene('Breakwater Hub');
}
exports.update=(self,dt)=>{
  const cart=game.find('Power Cart');
  if (self.state.rolling && cart) {
    if(cart.x>=806){cart.body.velocity={x:0,y:0};self.state.rolling=false;status('Pressure contact made. Activate the pump.');}
    else cart.body.velocity={x:230,y:0};
  }
  if(typeof self.state.gateAge==='number'){
    self.state.gateAge+=dt;
    const gate=game.find('Floodgate Arm');
    gate.rotation=-75*Math.min(1,self.state.gateAge/2.1);
    if(self.state.gateAge>=2.1)self.state.gateAge=null;
  }
};
exports.onSignal=(self,name)=>{if(name==='pump_cycle_done'){self.state.open=true;status('Gate open · Enter Lens Tower.');}};`,
  tower:`
function command(self,key) {
  if(key==='a'){ self.state.lift=0;status('Lift in motion · Step onto the moving deck.'); }
  if(key==='b'){
    const actor=game.find('Mina');
    if(actor.y>370||actor.x<610)return status('Reach the upper antenna platform first.');
    globals.tower_aligned=true;chime();status('Antenna aligned · Enter Signal Gardens.');
  }
  if(key==='continue'){
    if(globals.tower_aligned)game.changeScene('Signal Gardens');
    else status('Align the antenna on the upper platform.');
  }
  if(key==='save'){game.saves.save(2);status('Tower saved · Slot 2');}
}
exports.update=(self,dt)=>{
  if(typeof self.state.lift!=='number')return;
  const lift=game.find('Service Lift');
  self.state.lift+=dt;
  const y=555-(1-Math.cos(Math.min(1,self.state.lift/4)*Math.PI))*125;
  lift.y=y;
  if(self.state.lift>=4)self.state.lift=null;
};`,
  gardens:`
function command(self,key){
  const drone=game.find('Beacon Drone');
  if(key==='a'){
    self.state.drone=true;self.state.switch=false;
    game.navigation.moveTo(drone,995,454);
    status('Drone deployed · Change the route before arrival.');
  }
  if(key==='b'){
    if(!self.state.drone)return status('Deploy the drone first.');
    const gate=game.find('Flood Barrier');
    gate.body.teleport(552,475);self.state.switch=true;
    game.navigation.rebuild();
    game.navigation.moveTo(drone,995,454);
    status('Flood barrier moved. Recalculating the route.');
  }
  if(key==='continue'){
    if(globals.drone_arrived)game.changeScene('Resonance Archive');
    else status('Deploy the drone and confirm the route update.');
  }
  if(key==='map')openMap(self);
  if(key==='survey')game.changeScene('Survey Grid Lab');
}
exports.update=(self,dt)=>{
  if(!self.state.drone)return;
  const drone=game.find('Beacon Drone');
  if(self.state.switch&&Math.hypot(drone.x-995,drone.y-454)<30){
    globals.drone_arrived=true;self.state.drone=false;chime();status('Drone arrived · Enter Resonance Archive.');
  }
};`,
  archive:`
function command(self,key){
  if(key==='a'){chime();self.state.rung=true;status('Listen for the harmonic signal.');}
  if(key==='b'){
    if(!self.state.rung)return status('Ring the archive bell to establish a reference.');
    globals.mirror_aligned=true;game.animatedSprite.play(game.find('Beacon Drone'),'signal',{loop:false});
    status('Mirror aligned · Enter the Lantern Chamber.');
  }
  if(key==='map')game.pushScene('Lens Calibration');
  if(key==='continue'){
    if(globals.mirror_aligned)game.changeScene('Lantern Chamber');
    else status('Align the archive mirror first.');
  }
}`,
  lantern:`
function command(self,key){
  if(key==='return'){game.changeScene('Breakwater Hub');return;}
  if(globals.beacon_lit)return status('The beacon is alight · Signal restored.');
  if(key==='a'){ self.state.west=true;status('West conductor aligned.'); chime(); }
  if(key==='b'){ self.state.east=true;status('East conductor aligned.'); chime(); }
  if(key==='finish'){
    if(!(self.state.east&&self.state.west))return status('Align both conductors before igniting the beacon.');
    if(self.state.igniting)return;
    self.state.igniting=true;game.signals.emit('ignite');
    status('Beacon Ignition · Director sequence running.');
  }
}
function finish(self){
  if(globals.beacon_lit)return;
  globals.beacon_lit=true;
  game.achievements.unlock('Signal Restored');
  globals.crew_seconds=Math.round(game.time);
  game.leaderboard.submit('Crew Times',globals.crew_seconds,'Mina');
  status(game.t('lantern.success'));
  game.saves.save(2);
}
exports.onSignal=(self,name)=>{if(name==='beacon_finished')finish(self);};`,
  relay:`
function command(self,key){
  if(key==='return')game.changeScene('Breakwater Hub');
  if(key==='a'||key==='b'){
    self.state[key]=true;chime();
    status(self.state.a&&self.state.b?'Both relays active · Generator linked.':'Relay '+key.toUpperCase()+' active.');
  }
}`,
  workshop:`
function command(self,key){
  if(key==='return')game.changeScene('Breakwater Hub');
  if(key==='a'){game.particles.emit(game.find('Burst preview'),{count:24});chime();status('Burst triggered on the game clock.');}
  if(key==='b'){
    const tile=game.find('workshop-paint');
    const old=game.tilemap.get(tile,2,1);game.tilemap.set(tile,2,1,(old+1)%4);
    status('Changed tile (2, 1) for this play session.');
  }
  if(key==='load'){game.saves.load(2);status('Requested tower checkpoint · Slot 2');}
  if(key==='optics')game.changeScene('Optics Lab');
}`,
  calibration:`function command(self,key){if(key==='return')game.popScene();}`,
  projections:`function command(self,key){if(key==='return')game.changeScene('Signal Gardens');}`,
  optics:`function command(self,key){if(key==='return')game.changeScene('Workshop & Replay');}`,
};
export function makeScripts(sceneNames){
  return {version:1,items:Object.entries(stories).map(([zone,story])=>{
    const source='// Beacon Line · '+sceneNames[zone]+'\nconst ZONE = '+JSON.stringify(zone)+';\n'+common+story;
    return {id:zone+'-story',name:sceneNames[zone].replace('& ','')+' - Scene Rules',source,code:source};
  }),scenes:Object.fromEntries(Object.keys(stories).map(zone=>[zone,{scriptId:zone+'-story',params:{},refs:{}}]))};
}
