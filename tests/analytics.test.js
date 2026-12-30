'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {randomUUID}=require('node:crypto');
const code=readFileSync(path.join(__dirname,'../src/analytics.js'),'utf8');
const idKey='thunderreef-stats-id-v1',choiceKey='thunderreef-stats-choice-v1';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function browser({origin='https://pavelvasin.github.io',pathname='/thunder-reef/',storage=new Map(),
  navigator={},fetchImpl=async()=>{},start=1000,denied=false}={}){
  const requests=[],events=[],ids=[],timers=new Map();
  let t=start;
  const context={
    location:{origin,pathname},navigator,document:{hidden:false},
    crypto:{randomUUID(){const v=randomUUID();ids.push(v);return v;}},
    localStorage:{
      getItem(k){if(denied)throw Error('disabled');return storage.get(k)??null;},
      setItem(k,v){storage.set(k,v);},
      removeItem(k){storage.delete(k);}
    },
    performance:{now:()=>t},Date:{now:()=>t},
    setTimeout(fn,ms){timers.set(fn,t+ms);return fn;},
    clearTimeout(fn){timers.delete(fn);},
    fetch(url,options){
      requests.push({url,...options});events.push(JSON.parse(options.body));
      return fetchImpl();
    }
  };
  context.window=context;
  vm.runInNewContext(code,context);
  function advance(ms){
    const end=t+ms;
    while(timers.size){
      const [fn,due]=[...timers].sort((a,b)=>a[1]-b[1])[0];
      if(due>end)break;
      t=due;timers.delete(fn);fn();
    }
    t=end;
  }
  return {stats:context.ReefAnalytics,context,events,requests,ids,advance,storage};
}
const game=()=>({map:4,wave:1,phase:'build'});

test('desktop, local copies and other Pages games do not touch analytics',()=>{
  for(const location of [{origin:'null'},{origin:'http://localhost:3000'},
    {origin:'https://another.github.io'},{pathname:'/other/'},{pathname:'/thunder-reef-test/'}]){
    const storage=new Map([[choiceKey,'yes']]);
    const b=browser({...location,storage});
    assert.equal(b.stats,undefined);
    assert.equal(b.requests.length+b.ids.length,0);
    assert.equal(storage.size,1);
  }
});

test('no events or identifiers before opt-in, or after refusal',()=>{
  const b=browser();
  assert.equal(b.stats.choice,'ask');
  b.stats.start(game(),false);b.stats.sync(game(),'');b.advance(65000);
  b.stats.consent(false);
  b.stats.start(game(),false);b.stats.sync(game(),'');b.advance(65000);
  assert.equal(b.stats.choice,'no');
  assert.equal(b.ids.length+b.requests.length,0);
  assert.equal(b.storage.has(idKey),false);
  assert.equal(browser({storage:b.storage}).stats.choice,'no');
});

test('opt-in posts the agreed wire format with no cookies or referrer',()=>{
  const b=browser(),g=game();
  b.stats.consent(true);b.stats.start(g,false);b.stats.sync(g,'');
  const [open,play]=b.events;
  assert.match(open.visitor,uuid);assert.match(open.view,uuid);assert.match(play.run,uuid);
  assert.deepEqual(open,{v:1,type:'open',visitor:open.visitor,view:open.view});
  assert.deepEqual(play,{...open,type:'play',run:play.run,map:4,wave:1,
    seconds:0,resumed:false,outcome:'playing'});
  for(const request of b.requests){
    assert.equal(request.url,'https://thunder-reef-events.pavel-n-vasin.chatgpt.site/api/events');
    assert.equal(request.method,'POST');
    assert.equal(request.credentials,'omit');
    assert.equal(request.referrerPolicy,'no-referrer');
    assert.equal(request.redirect,'error');
    assert.equal(request.keepalive,true);
    assert.equal(request.headers['Content-Type'],'text/plain');
  }
});

test('visitor survives reload but rotates after 90 days, view changes each load',()=>{
  const first=browser();
  first.stats.consent(true);
  const {storage}=first;
  const second=browser({storage,start:1000+89*86400000});
  assert.equal(second.events[0].visitor,first.events[0].visitor);
  assert.notEqual(second.events[0].view,first.events[0].view);
  const third=browser({storage,start:1000+90*86400000});
  assert.notEqual(third.events[0].visitor,first.events[0].visitor);
  third.stats.consent(false);
  assert.equal(storage.has(idKey),false);
  third.stats.consent(true);
  assert.notEqual(third.events[1].visitor,third.events[0].visitor);
});

test('elapsed seconds exclude pause, hidden windows and upgrade choices',()=>{
  const b=browser(),g=game();
  b.stats.consent(true);b.stats.start(g,true);b.stats.sync(g,'');
  b.advance(20000);b.stats.sync(g,'pause');b.stats.sync(g,'pause');
  b.advance(50000);b.stats.sync(g,'');
  b.advance(10000);g.phase='arm';b.stats.sync(g,'');
  b.advance(2000);g.phase='battle';b.stats.sync(g,'');
  b.advance(3000);b.context.document.hidden=true;b.stats.sync(g,'');
  b.advance(50000);b.context.document.hidden=false;b.stats.sync(g,'');
  b.advance(5000);g.phase='reward';b.stats.sync(g,'reward');
  b.advance(50000);g.phase='build';g.wave++;b.stats.sync(g,'');
  assert.deepEqual(b.events.slice(1).map(r=>[r.seconds,r.wave]),
    [[0,1],[20,1],[30,1],[35,1],[40,1],[40,2]]);
  b.advance(20000);
  assert.equal(b.events.at(-1).seconds,60);
  assert.ok(b.events.slice(1).every(r=>r.run===b.events[1].run && r.resumed && r.outcome==='playing'));
  g.phase='won';b.stats.sync(g,'won');b.stats.sync(null,'home');
  b.advance(90000);
  assert.equal(b.events.at(-1).outcome,'won');
  assert.equal(b.events.filter(r=>r.outcome==='won').length,1);
});

test('each stage gets a new run and endings are sent once',()=>{
  const b=browser(),g=game();
  b.stats.consent(true);
  b.stats.start(g,false);b.stats.sync(g,'');b.advance(2200);
  b.stats.sync(null,'home');b.stats.end('left');
  b.stats.start(g,true);b.stats.sync(g,'');
  g.phase='lost';b.stats.sync(g,'lost');b.stats.sync(g,'lost');b.stats.end('left');
  assert.deepEqual(b.events.slice(1).map(r=>r.outcome),['playing','left','playing','lost']);
  assert.notEqual(b.events[1].run,b.events[3].run);
  assert.equal(b.events[1].view,b.events[3].view);
  assert.equal(b.events[2].seconds,2);
});

test('DNT and GPC take precedence even if the browser was opted in',()=>{
  for(const setting of [{doNotTrack:'1'},{globalPrivacyControl:true}]){
    const b=browser();b.stats.consent(true);
    const current=browser({storage:b.storage,navigator:setting});
    current.stats.consent(true);current.stats.start(game(),false);
    assert.equal(current.stats.choice,'blocked');
    assert.equal(current.events.length+current.ids.length,0);
    assert.equal(current.storage.has(idKey),false);
    const c=browser();c.stats.consent(true);c.stats.start(game(),true);c.stats.sync(game(),'');
    Object.assign(c.context.navigator,setting);
    c.advance(60000);
    assert.equal(c.events.length,2);
    assert.equal(c.storage.has(idKey),false);
  }
});

test('revoking consent ends collection in this and other open tabs',()=>{
  const first=browser();first.stats.consent(true);
  const second=browser({storage:first.storage});
  for(const b of [first,second]){b.stats.start(game(),false);b.stats.sync(game(),'');}
  first.stats.consent(false);
  second.stats.storage(choiceKey);
  for(const b of [first,second]){
    b.advance(60000);b.stats.end('left');
    assert.equal(b.events.length,2);
    assert.equal(b.storage.has(idKey),false);
  }
});

test('missing storage, rejected requests and offline errors cannot block play',async()=>{
  const disabled=browser({denied:true});
  assert.equal(disabled.stats.choice,null);
  assert.equal(disabled.events.length,0);
  for(const fetchImpl of [()=>{throw Error('offline');},()=>Promise.reject(Error('denied'))]){
    const b=browser({fetchImpl});
    b.stats.consent(true);b.stats.start(game(),false);b.stats.sync(game(),'');
    b.advance(35000);b.stats.end('won');
    await Promise.resolve();
  }
});
