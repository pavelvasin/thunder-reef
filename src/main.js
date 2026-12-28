(() => {
  'use strict';
  const stage=document.querySelector('#stage'), scene=document.querySelector('#scene');
  const hud=document.querySelector('#hud'), layer=document.querySelector('#layer');
  const toast=document.querySelector('#toast');
  const {Siege,maps,cellAt}=Reef, view=ReefView, ui=ReefUI, sound=ReefAudio;
  const prefix='thunderreef-1-';
  function read(k) {try{return localStorage.getItem(prefix+k);}catch{return null;}}
  function write(k,v) {
    try{if(v==null)localStorage.removeItem(prefix+k);else localStorage.setItem(prefix+k,v);}
    catch{if(k==='save' && !storageWarning){storageWarning=true;say('Игра сохранится только до закрытия окна');}}
  }
  function loadSave(){
    try{const data=read('save');return data?Siege.restore(data):null;}
    catch{write('save',null);return null;}
  }
  let saved=loadSave(), game=null, mode='home', previous='', history=[], scale=1;
  let full=false, aim=null, pressed=false, message=0, storageWarning=false, lastSave=0, lastTime=0;
  const settings={
    lang:read('lang')==='ru'?'ru':'en',
    volume:read('volume')===null ? .5 : Math.min(1,Math.max(0,Number(read('volume'))||0)),
    calm:read('calm')===null?matchMedia('(prefers-reduced-motion: reduce)').matches:read('calm')==='true'
  };
  const records=maps.map((_,i)=>Math.max(0,Number(read('best'+i))||0));
  let oldVolume=settings.volume||.5;
  sound.setVolume(settings.volume);
  stage.classList.toggle('reduced',settings.calm);
  function say(msg){
    if(!msg)return;
    toast.textContent=ReefText.translate(msg,settings.lang);
    toast.classList.add('visible');
    clearTimeout(message);
    message=setTimeout(()=>toast.classList.remove('visible'),1900);
  }
  function language(){
    const ru=settings.lang==='ru';
    document.documentElement.lang=settings.lang;
    document.title=ru?'Громовой риф':'Thunder Reef';
    stage.setAttribute('aria-label',document.title);
    scene.setAttribute('aria-label',ru?'Побережье, крепость и флот':'Coast, fortress and fleet');
    window.webkit?.messageHandlers?.language?.postMessage(settings.lang);
  }
  function fit() {
    scale=Math.min(window.innerWidth/1600,window.innerHeight/900);
    stage.style.transform='scale('+scale+') translate(-50%,-50%)';
    view.resize(scale);
  }
  function save(){
    if(!game)return;
    if(['lost','won'].includes(game.phase)){
      saved=null;
      write('save',null);
      if(game.score>records[game.map]){
        records[game.map]=game.score;
        write('best'+game.map,String(game.score));
      }
    } else {
      saved=game;
      write('save',game.snapshot());
    }
    lastSave=performance.now();
  }
  function layout(){
    const showHUD=game && ['build','arm','battle'].includes(game.phase);
    hud.innerHTML=showHUD?ui.hud(game,settings,full):'';
    if(showHUD)ui.update(game);
    hud.inert=!!mode;
    layer.innerHTML=ui.screen(mode,game,saved,settings,records,full);
    if(mode==='maps')ui.illustrations();
    stage.classList.toggle('home',!game);
    stage.style.backgroundImage='url("assets/'+(game?game.config.art:'title')+'.png")';
    scene.style.cursor='default';
  }
  function screen(next,remember=false){
    if(remember)history.push(mode);
    mode=next;
    pressed=false;aim=null;
    toast.classList.remove('visible');
    sound.scene(game && !mode?(game.phase==='battle'?'battle':'build'):'menu');
    layout();
  }
  function phaseChange(){
    if(!game || previous===game.phase)return;
    previous=game.phase;
    history=[];
    screen(['build','arm','battle'].includes(previous)?'':previous);
    save();
  }
  function start(g){
    game=g;
    view.reset();
    previous='';
    phaseChange();
  }
  function back(){
    if(mode==='pause' || history.length)screen(history.pop()||'');
    else if(!mode && game){save();screen('pause',true);}
  }
  function home(){
    save();game=null;previous='';history=[];
    view.reset();screen('home');
  }
  function volume(n) {
    settings.volume=n;
    if(n)oldVolume=n;
    write('volume',String(n));sound.setVolume(n);
  }
  async function toggleFull(){
    try{
      if(window.webkit?.messageHandlers?.fullscreen)window.webkit.messageHandlers.fullscreen.postMessage('toggle');
      else if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
      else say('Используйте полноэкранный режим окна');
    }catch{say('Используйте полноэкранный режим окна');}
  }
  function onFull(e){
    full=e.type==='reef-fullscreen'?e.detail:!!(document.fullscreenElement||document.webkitFullscreenElement);
    fit();layout();
  }
  function processEvents(){
    if(!game)return;
    for(const ev of game.events.splice(0)){
      if(ev.name==='repair' && ev.data)ev.data=ReefText.translate(ev.data,settings.lang);
      view.effect(ev);
      sound.play(ev.name==='breach'?'hit':ev.name,ev.x==null?0:(ev.x-800)/1000);
    }
  }
  function refresh(){
    processEvents();
    if(previous!==game.phase)phaseChange();
    else {layout();save();}
  }
  function act(a){
    if(a==='language'){
      settings.lang=settings.lang==='ru'?'en':'ru';
      write('lang',settings.lang);
      language();view.reset();layout();return;
    }
    if(a==='back'){back();return;}
    if(a==='home'){home();return;}
    if(a==='sound'){volume(settings.volume?0:oldVolume);layout();return;}
    if(a==='full'){toggleFull();return;}
    if(['help','maps','pause','settings'].includes(a)){
      if(game)save();screen(a,true);return;
    }
    if(a==='resume' && saved){start(saved);return;}
    if(/^map[0-2]$/.test(a)){start(new Siege(+a[3]));return;}
    if(!game)return;
    if(a.startsWith('upgrade-'))game.choose(a.slice(8));
    else if(mode)return;
    else if(a.startsWith('piece'))game.select(+a.slice(5));
    else if(a==='arm')game.arm();
    else if(a==='battle')game.battle();
    else if(a==='undo')game.undo();
    else if(a==='rotate')game.rotate();
    else if(a==='bolt')game.thunder(aim?.x??-999,aim?.y??-999);
    refresh();
  }
  function pointer(e){
    const box=scene.getBoundingClientRect();
    aim={x:(e.clientX-box.left)/scale,y:(e.clientY-box.top)/scale};
    scene.style.cursor=game?.phase==='battle'&&game.canAim(aim.x,aim.y)?'none':'default';
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');
    if(!b || b.disabled)return;
    sound.unlock();
    if(b.dataset.act!=='sound')sound.play('tap');
    act(b.dataset.act);
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='volume'){volume(+e.target.value/100);sound.unlock();}
    if(e.target.id==='motion'){
      settings.calm=e.target.checked;
      write('calm',String(settings.calm));stage.classList.toggle('reduced',settings.calm);
    }
  });
  scene.addEventListener('contextmenu',e=>e.preventDefault());
  scene.addEventListener('pointermove',e=>{if(game&&!mode)pointer(e);});
  scene.addEventListener('pointerleave',()=>{pressed=false;aim=null;});
  window.addEventListener('pointerup',()=>{pressed=false;});
  window.addEventListener('pointercancel',()=>{pressed=false;aim=null;});
  scene.addEventListener('pointerdown',e=>{
    if(!game || mode)return;
    e.preventDefault();pointer(e);sound.unlock();
    if(e.button===2 || e.ctrlKey){act(game.phase==='battle'?'bolt':'rotate');return;}
    if(e.button!==0)return;
    if(game.phase==='battle'){
      if(!game.canAim(aim.x,aim.y)){say('Цельтесь в корабли справа');return;}
      pressed=true;game.fire(aim.x,aim.y);processEvents();
    }else{
      const pos=cellAt(aim.x,aim.y);
      const err=game.phase==='build'?game.build(...pos):game.mount(...pos);
      if(err){say(err);sound.play('error');}
      else {toast.classList.remove('visible');refresh();}
    }
  });
  window.addEventListener('keydown',e=>{
    if(e.metaKey || e.altKey || e.ctrlKey || e.repeat)return;
    sound.unlock();
    if(e.code==='Escape'){e.preventDefault();back();return;}
    if(e.target.matches('input'))return;
    if(e.code==='KeyF'){act('full');return;}
    if(e.code==='KeyM'){act('sound');return;}
    if(mode){
      if(mode==='home' && e.code==='Enter' && !e.target.matches('button'))act(saved?'resume':'maps');
      return;
    }
    const commands={KeyP:'pause',KeyR:'rotate',KeyZ:'undo',Digit1:'piece0',Digit2:'piece1',Digit3:'piece2',Digit4:'piece3'};
    if(e.code==='Space' && game.phase==='battle'){e.preventDefault();act('bolt');}
    else if(e.code==='Enter' && !e.target.matches('button')){
      if(game.phase==='build' && game.secure)act('arm');
      else if(game.phase==='arm')act('battle');
    } else if(commands[e.code])act(commands[e.code]);
  });
  const suspend=()=>{if(game&&!mode){save();screen('pause',true);}};
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();lastTime=0;});
  window.addEventListener('pagehide',save);
  window.addEventListener('resize',fit);
  window.addEventListener('reef-fullscreen',onFull);
  document.addEventListener('fullscreenchange',onFull);
  document.addEventListener('webkitfullscreenchange',onFull);
  function loop(now){
    if(now-lastTime<(mode?30:14)){requestAnimationFrame(loop);return;}
    const dt=lastTime?Math.min(.12,(now-lastTime)/1000):0;
    lastTime=now;
    if(game && !mode){
      if(pressed && aim && game.phase==='battle')game.fire(aim.x,aim.y);
      game.tick(dt);
      processEvents();phaseChange();
      if(!mode){
        ui.update(game);
        if(now-lastSave>1400)save();
      }
    }
    view.render(game,mode?null:aim,mode && game?0:dt,settings.calm);
    requestAnimationFrame(loop);
  }
  language();fit();screen('home');requestAnimationFrame(loop);
})();
