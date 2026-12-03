// Public build: local device speech and original synth tones. No recorded voices.
const phrases = Object.freeze({
  n1:'一',n2:'二',n3:'三',n4:'四',n5:'五',n6:'六',n7:'七',n8:'八',n9:'九',n10:'十',
  plus:'加',equals:'等于',and:'和',into:'分成',
  combine:'把我和朋友放在一起吧。',welcome:'欢迎来到彩虹小岛。',
  'three-plus-four':'三加四等于七。',reshape:'变个样子，还是一样多。'
});
const speechText = names => (Array.isArray(names) ? names : [names]).map(n=>phrases[n] || '').join('');
export class Sound {
  constructor(){this.enabled=true;this.ctx=null;this.used=new Set();this.utterance=null;}
  unlock(){
    if(!this.enabled)return;
    try{
      const A=window.AudioContext||window.webkitAudioContext;
      if(!A)return;
      if(!this.ctx||this.ctx.state==='closed'){
        const c=this.ctx=new A();
        c.onstatechange=()=>{if(c===this.ctx)document.getElementById('world').dataset.audioState=c.state;};
      }
      try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
      const c=this.ctx;
      if(c.state!=='running')c.resume().catch(()=>{});
      document.getElementById('world').dataset.audioState=c.state;
    }catch{}
  }
  stop(){try{if(this.utterance)window.speechSynthesis?.cancel();}catch{}this.utterance=null;}
  say(names){
    if(!this.enabled||document.hidden)return;
    this.stop();
    const text=speechText(names),out=window.speechSynthesis;
    if(!text||!out||typeof window.SpeechSynthesisUtterance!=='function')return;
    try{
      const zh=out.getVoices().filter(v=>v.localService&&/^zh(?:[-_]|$)/i.test(v.lang));
      const voice=zh.find(v=>/^zh[-_](cn|hans)(?:[-_]|$)/i.test(v.lang))||zh[0];
      const canvas=document.getElementById('world');
      if(!voice){canvas.dataset.speechState='no-local-zh';return;}
      const u=new window.SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.88;u.pitch=1.08;
      this.utterance=u;
      u.onstart=()=>{if(this.utterance===u)canvas.dataset.speechState='speaking';};
      u.onend=()=>{if(this.utterance===u){this.utterance=null;canvas.dataset.speechState='finished';}};
      u.onerror=()=>{if(this.utterance===u){this.utterance=null;canvas.dataset.speechState='unavailable';}};
      out.speak(u);
      for(const n of (Array.isArray(names)?names:[names]))this.used.add(n);
      canvas.dataset.speechState='queued';
    }catch{}
  }
  tone(freq=440,length=.13,delay=0,type='sine',vol=.07){
    if(!this.enabled||!this.ctx||this.ctx.state!=='running'||document.hidden)return;
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.84,t+length);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g);g.connect(c.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+length+.03);
  }
  success(){[523.25,659.25,783.99,1046.5].forEach((f,i)=>this.tone(f,.3,i*.09,'sine',.06));}
  toggle(){this.enabled=!this.enabled;if(!this.enabled)this.stop();else{this.unlock();this.tone(660);this.tone(880,.15,.12);}return this.enabled;}
}
