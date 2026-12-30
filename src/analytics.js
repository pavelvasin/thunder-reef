// Only the hosted game can offer analytics. File copies, previews and the
// desktop app never read or write analytics preferences or contact a server.
(() => {
  'use strict';
  if(location.origin!=='https://pavelvasin.github.io' || !location.pathname.startsWith('/thunder-reef/'))return;
  if(!window.crypto?.randomUUID || !window.fetch)return;

  const endpoint='https://thunder-reef-events.pavel-n-vasin.chatgpt.site/api/events';
  const choiceKey='thunderreef-stats-choice-v1', idKey='thunderreef-stats-id-v1';
  const lifetime=90*24*60*60*1000, period=30000;
  const optedOut=()=>navigator.globalPrivacyControl===true ||
    [navigator.doNotTrack,window.doNotTrack,navigator.msDoNotTrack].some(v=>v==='1'||v==='yes');
  let choice, page=null, run=null, alarm=null;

  function stop(){
    clearTimeout(alarm);
    alarm=null;
    run=null;
    page=null;
  }
  function loadChoice(){
    stop();
    try{
      const saved=localStorage.getItem(choiceKey);
      if(optedOut()){
        if(saved==='yes')localStorage.setItem(choiceKey,'no');
        localStorage.removeItem(idKey);
        choice='blocked';
        return;
      }
      choice=saved==='yes' || saved==='no'?saved:'ask';
      if(choice!=='yes'){localStorage.removeItem(idKey);return;}
      let device;
      try{device=JSON.parse(localStorage.getItem(idKey));}catch{}
      const now=Date.now();
      if(!Number.isFinite(device?.born) || device.born>now || device.born+lifetime<=now ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(device.id)){
        device={id:crypto.randomUUID(),born:now};
        localStorage.setItem(idKey,JSON.stringify(device));
      }
      page={visitor:device.id,view:crypto.randomUUID(),expires:device.born+lifetime};
      send({type:'open'});
    }catch{stop();choice=null;}
  }
  function consent(allow){
    stop();
    try{
      localStorage.setItem(choiceKey,allow?'yes':'no');
      loadChoice();
    }catch{choice=null;}
  }
  function send(payload){
    if(!page)return;
    try{
      // Recheck at each write in case a suspended tab missed a storage event.
      if(optedOut() || localStorage.getItem(choiceKey)!=='yes' || Date.now()>=page.expires){
        loadChoice();
        return;
      }
      const body=JSON.stringify({v:1,view:page.view,visitor:page.visitor,...payload});
      fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body,
        credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:true}).catch(()=>{});
    }catch{stop();}
  }
  // Every report is a cumulative snapshot. Pausing never ends a run, and
  // simultaneous blur, visibility and page events cannot add duplicate time.
  function report(outcome='playing'){
    if(!run)return;
    const seconds=Math.min(86400,Math.floor(run.ms/1000));
    const {id,map,wave,resumed}=run;
    const signature=[outcome,wave,seconds].join('/');
    if(signature===run.last)return;
    run.last=signature;
    send({type:'play',run:id,map,wave,seconds,resumed,outcome});
  }
  function accrue(){
    if(run.since===null)return;
    const now=performance.now();
    run.ms+=Math.max(0,now-run.since);
    run.since=now;
  }
  function schedule(){
    clearTimeout(alarm);
    if(!run || run.since===null || run.ms>=86400000)return;
    alarm=setTimeout(()=>{
      if(!run || run.since===null)return;
      accrue();
      report();
      schedule();
    },Math.ceil(period-run.ms%period));
  }
  function end(outcome){
    if(!run)return;
    accrue();report(outcome);
    clearTimeout(alarm);run=null;
  }
  function start(game,resumed){
    if(!page)return;
    end('left');
    if(!page)return;
    try{
      run={id:crypto.randomUUID(),map:game.map,wave:game.wave,resumed,
        ms:0,since:null,last:''};
      report();
    }catch{stop();}
  }
  function sync(game,mode){
    if(!run)return;
    if(!game){end('left');return;}
    const changed=run.wave!==game.wave;
    run.wave=game.wave;
    if(game.phase==='won' || game.phase==='lost'){end(game.phase);return;}
    const active=!mode && !document.hidden && ['build','arm','battle'].includes(game.phase);
    const wasActive=run.since!==null;
    accrue();
    run.since=active?performance.now():null;
    if(changed || (wasActive && !active))report();
    schedule();
  }
  function storage(key){
    if(key!==choiceKey && key!==null)return false;
    loadChoice();
    return true;
  }

  loadChoice();
  window.ReefAnalytics={get choice(){return choice;},consent,storage,start,sync,end};
})();
