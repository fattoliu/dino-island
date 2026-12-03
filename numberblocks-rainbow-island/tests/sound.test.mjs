import test from 'node:test';
import assert from 'node:assert/strict';
import {Sound} from '../sound.js';

function setup(voices=[]){
  const canvas={dataset:{}}, out={spoken:[], canceled:0, tones:0, resumed:0};
  const language=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  globalThis.document={hidden:false,getElementById:()=>canvas};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});
  globalThis.window={
    speechSynthesis:{getVoices:()=>voices, speak:u=>out.spoken.push(u),cancel:()=>out.canceled++},
    SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
    AudioContext:class{
      state='suspended';currentTime=0;destination={};
      resume(){this.state='running';out.resumed++;this.onstatechange?.();return Promise.resolve();}
      createOscillator(){return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){out.tones++;},stop(){}};}
      createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
    }
  };
  return {sound:new Sound(),out,canvas,cleanup:()=>{delete globalThis.window;delete globalThis.document;if(language)Object.defineProperty(globalThis,'navigator',language);else delete globalThis.navigator;}};
}
test('arithmetic speech uses only a local Mandarin voice, with the actual drag order',()=> {
  const voices=[{lang:'zh-CN',localService:false},{lang:'zh-TW',localService:true},{lang:'zh-CN',localService:true}];
  const {sound,out,canvas,cleanup}=setup(voices);
  try{
    sound.say(['n4','plus','n3','equals','n7']);
    assert.equal(out.spoken[0].text,'四加三等于七');assert.equal(out.spoken[0].voice,voices[2]);assert.equal(canvas.dataset.speechState,'queued');
    sound.say(['n7','into','n3','and','n4']);
    assert.equal(out.canceled,1);assert.equal(out.spoken[1].text,'七分成三和四');
    sound.toggle();assert.equal(out.canceled,2);sound.say('welcome');assert.equal(out.spoken.length,2);
  }finally{cleanup();}
});
test('unavailable local Mandarin does not trigger remote synthesis or disable local chimes',()=> {
  const {sound,out,canvas,cleanup}=setup([{lang:'zh-CN',localService:false},{lang:'en-US',localService:true}]);
  try{
    sound.say('three-plus-four');assert.equal(out.spoken.length,0);assert.equal(canvas.dataset.speechState,'no-local-zh');
    sound.success();assert.equal(out.tones,0);
    sound.unlock();sound.success();assert.equal(out.resumed,1);assert.equal(out.tones,4);assert.equal(canvas.dataset.audioState,'running');
    sound.toggle();sound.success();assert.equal(out.tones,4);
  }finally{cleanup();}
});
