'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function setup(saved=null,{prefixed=false,failOnce=false}={}){
  const listeners={},nodes={},out={contexts:[],tones:[],resume:0};
  let activated=false,stored=saved;
  const canvas=new Proxy({},{get(o,k){return o[k]??(()=>{})},set(o,k,v){o[k]=v;return true}});
  for(const id of ['game','hint','pause','god','sound','jump','duck','magic-status'])nodes[id]={
    id,textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},closest(selector){return selector==='#sound'?(this.id==='sound'?this:null):(this.id==='magic-status'?null:this)},
    setPointerCapture(){},getBoundingClientRect(){return {width:952,height:280}},getContext(){return canvas}
  };
  class Audio{
    constructor(){this.state='suspended';this.currentTime=1;this.destination={};out.contexts.push(this)}
    createGain(){return {gain:{value:0,setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}
    createOscillator(){const o={frequency:{setValueAtTime(f){o.pitch=f},exponentialRampToValueAtTime(){}},
      connect(){},disconnect(){},start(){out.tones.push(o.pitch)},stop(){}};return o}
    resume(){
      out.resume++;
      if(!activated||failOnce){failOnce=false;return Promise.reject(Error('not active'))}
      this.state='running';this.onstatechange?.();return Promise.resolve();
    }
  }
  const document={hidden:false,body:{style:{setProperty(){}}},getElementById:id=>nodes[id],addEventListener:(type,fn,opts)=>{listeners[type]=fn;if(type==='pointerup'||type==='touchend')assert.equal(opts.capture,true)}};
  const ctx=vm.createContext({Math,HTMLButtonElement:class{},devicePixelRatio:1,requestAnimationFrame(){},addEventListener(){},
    localStorage:{getItem(k){return k==='dino-island-muted'?stored:null},setItem(k,v){if(k==='dino-island-muted')stored=v}},
    window:prefixed?{webkitAudioContext:Audio}:{AudioContext:Audio},document});
  vm.runInContext(script,ctx);
  const run=src=>vm.runInContext(src,ctx);
  const gesture=(type,{target='game',isTrusted=true,pointerType='touch',code}={})=>{
    activated=isTrusted&&(type!=='pointerdown'||pointerType==='mouse');
    listeners[type]?.({type,isTrusted,pointerType,code,target:nodes[target]});
    activated=false;
  };
  const sound=(isTrusted=true)=>{
    activated=isTrusted;nodes.sound.onclick({isTrusted});activated=false;
  };
  return {gesture,run,sound,nodes,out,document,stored:()=>stored};
}
const t=(name,body)=>{body();console.log('PASS '+name)};
t('No autoplay on load; iPhone touch press still starts or jumps immediately',()=>{
  const g=setup();
  g.run('frame(16)');assert.equal(g.out.contexts.length,0);assert.equal(g.out.tones.length,0);
  g.gesture('pointerdown');g.nodes.game.onpointerdown({pointerId:1,preventDefault(){}});
  assert.equal(g.run('state'),'run');assert.equal(g.out.contexts.length,0);
  g.nodes.game.onpointerup();g.nodes.game.onpointerdown({pointerId:2,preventDefault(){}});
  assert.equal(g.run('held'),true);assert.ok(g.run('vy<0'));assert.equal(g.out.contexts.length,0);
  g.gesture('pointerup');g.nodes.game.onpointerup();
  assert.equal(g.run('held'),false);assert.equal(g.run('ac.state'),'running');assert.ok(g.out.tones.length>0);
});
t('Legacy WebKit touchend unlocks audio; duplicate pointer/touch events do not duplicate notes',()=>{
  const g=setup(null,{prefixed:true});g.run('start()');g.gesture('touchend');
  assert.equal(g.run('ac.state'),'running');const count=g.out.tones.length;assert.ok(count>0);
  g.gesture('pointerup');assert.equal(g.out.contexts.length,1);assert.equal(g.out.resume,1);assert.equal(g.out.tones.length,count);
});
t('Trusted mouse press and keyboard can unlock; synthetic or unrelated gestures cannot',()=>{
  const mouse=setup();mouse.gesture('pointerup',{isTrusted:false});mouse.gesture('touchend',{target:'magic-status'});assert.equal(mouse.out.contexts.length,0);
  mouse.gesture('pointerdown',{pointerType:'mouse'});assert.equal(mouse.run('ac.state'),'running');
  const key=setup();key.gesture('keydown',{code:'KeyZ'});assert.equal(key.out.contexts.length,0);
  key.gesture('keydown',{code:'Space'});assert.equal(key.run('ac.state'),'running');
});
t('Sound preference persists and explicit enable gives a chime even before play',()=>{
  const g=setup('1');g.gesture('pointerup');g.sound(false);assert.equal(g.out.contexts.length,0);assert.equal(g.stored(),'1');
  g.sound();assert.equal(g.stored(),'0');assert.equal(g.nodes.sound.attrs['aria-label'],'关闭声音');
  assert.equal(g.run('state'),'ready');assert.deepEqual(g.out.tones,[660,988]);assert.equal(g.run('master.gain.value'),.32);
  g.sound();assert.equal(g.stored(),'1');assert.equal(g.run('master.gain.value'),0);
  g.run("effect('jump')");g.gesture('pointerup');assert.deepEqual(g.out.tones,[660,988]);
  const reload=setup(g.stored());reload.gesture('pointerup');assert.equal(reload.run('muted'),true);assert.equal(reload.out.contexts.length,0);
});
t('A suspended or iOS-interrupted context retries only on the next gesture',()=>{
  const g=setup(null,{failOnce:true});g.run('start()');g.gesture('pointerup');
  assert.equal(g.run('ac.state'),'suspended');assert.equal(g.out.resume,1);assert.equal(g.out.tones.length,0);
  g.run('frame(16)');assert.equal(g.out.resume,1);g.gesture('touchend');assert.equal(g.run('ac.state'),'running');
  const ctx=g.out.contexts[0];ctx.state='interrupted';ctx.onstatechange();
  assert.equal(g.run('nextNote'),0);const count=g.out.tones.length;g.run("effect('jump');frame(32)");assert.equal(g.out.tones.length,count);
  g.gesture('pointerup');assert.equal(g.run('ac.state'),'running');assert.equal(g.out.contexts.length,1);ctx.currentTime+=.3;g.run('frame(64)');assert.ok(g.out.tones.length>count);
});
t('Hidden pages do not unlock until the next visible user gesture',()=>{
  const g=setup();g.document.hidden=true;g.gesture('pointerup');assert.equal(g.out.contexts.length,0);
  g.document.hidden=false;g.gesture('pointerup');assert.equal(g.run('ac.state'),'running');
});
