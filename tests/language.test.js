'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Reef=require('../src/game.js');
const runtime={window:{},Reef};
for(const name of ['text','interface']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),runtime);
}
const {ReefUI,ReefText}=runtime.window;
test('English is the default. UI labels and game messages are available in both languages.',()=>{
  const initial=ReefUI.screen('home',null,null,{},[],false);
  assert.match(initial,/Start Game/);
  const strings=fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8')
    .matchAll(/'([^'\n]*[А-Яа-яЁё][^'\n]*)'/g);
  for(const [,value] of strings){
    assert.doesNotMatch(ReefText.translate(value,'en'),/[А-Яа-яЁё]/);
    assert.equal(ReefText.translate(value,'ru'),value);
  }
});
test('both languages cover the menu, game HUD, upgrades and outcomes on every coast',()=>{
  for(const lang of ['en','ru'])for(const index of Reef.maps.keys()){
    const settings={lang,volume:.4};
    const g=new Reef.Siege(index,42);
    const inspect=html=>{
      if(lang==='en')assert.doesNotMatch(html.replaceAll('Русский',''),/[А-Яа-яЁё]/);
      else assert.match(html,/[А-Яа-яЁё]/);
    };
    g.offers=['heart','gun','ball'];
    g.reason='Флагман прорвался к маяку';
    for(const mode of ['home','help','maps','coasts0','coasts1','settings','pause','reward','lost','won'])
      inspect(ReefUI.screen(mode,g,g,settings,[],false));
    for(const phase of ['build','arm','battle']){
      g.phase=phase;
      inspect(ReefUI.hud(g,settings,false));
    }
  }
});
test('campaigns list every coast once and mark victories independently of scores',()=>{
  for(const lang of ['en','ru']){
    const screen=mode=>ReefUI.screen(mode,null,null,{lang},[120,500],false,[false,true]);
    const menu=screen('maps');
    assert.match(menu,lang==='en'?/Demo Campaign/:/Демо-кампания/);
    assert.match(menu,lang==='en'?/Storm Campaign/:/Штормовая кампания/);
    for(const [id,indices] of [[0,[0,1,2]],[1,[3,4,5,6,7]]]){
      assert.ok(menu.includes('data-act="campaign'+id+'"'));
      const panel=screen('coasts'+id);
      assert.deepEqual(Array.from(panel.matchAll(/data-coast="(\d+)"/g),m=>+m[1]),indices);
      for(const i of indices)assert.ok(panel.includes('data-act="map'+i+'"'));
      assert.equal((panel.match(/class="cleared"/g)||[]).length,id?0:1);
    }
  }
});
test('results add carried score and never continue across campaign boundaries',()=>{
  for(const i of Reef.maps.keys()){
    const g=new Reef.Siege(i,42);
    g.campaignScore=1234;
    g.score=300;
    const win=ReefUI.screen('won',g,null,{},[],false);
    assert.match(win,/Campaign score 1534/);
    assert.equal(win.includes('data-act="next"'),i!==2 && i!==7);
    assert.equal(win.includes('data-act="campaign1"'),i===2);
  }
});
test('construction explains free placement and shows the current and next pieces',()=>{
  for(const lang of ['en','ru']){
    const g=new Reef.Siege(0,42);
    const hud=()=>ReefUI.hud(g,{lang},false);
    const first=hud();
    assert.match(first,lang==='en'?/Now.*Next/:/Сейчас.*Далее/);
    assert.match(first,lang==='en'?/top tile of the gap/:/верхней клетке пролома/);
    g.rotate();
    const help=ReefUI.screen('help',null,null,{lang},[],false);
    for(const text of [help,hud()]){
      assert.match(text,lang==='en'?/mouse or arrow keys/:/мышью или стрелками/);
      assert.match(text,lang==='en'?/Click or press Space/:/Щелчок или пробел/);
    }
  }
});
test('construction shows two four-block previews and localized fire warnings',()=>{
  const g=new Reef.Siege(7,42);
  g.burning[0]=1;
  for(const lang of ['en','ru']){
    const html=ReefUI.hud(g,{lang},false);
    assert.equal((html.match(/<i style=/g)||[]).length,8);
    assert.match(html,lang==='en'?/Fire blocks/:/На горящих клетках/);
    for(const action of ['rotate','skip','undo'])assert.ok(html.includes('data-act="'+action+'"'));
    assert.doesNotMatch(html,/data-act="piece/);
    const help=ReefUI.screen('help',null,null,{lang},[],false);
    assert.match(help,lang==='en'?/click once per shot/i:/Один щелчок/);
  }
});
test('telemetry tracks the aimed point, gun and global reload, and live fire ships',()=>{
  for(const lang of ['en','ru']){
    const ru=lang==='ru';
    const g=new Reef.Siege(7,42);
    g.phase='battle';
    g.guns=[{cool:.2},{cool:.7}];
    g.fleet=[{kind:3,hp:1}];
    g.shootDelay=.5;
    g.canAim=(x,y)=>x===1234&&y===400;
    g.flight=()=>1.6;
    const html=ReefUI.hud(g,{lang},false);
    const label=attr=>html.match(new RegExp('data-'+attr+'="([^"]+)"'))[1];
    const nodes={};
    const get=id=>nodes[id]??={style:{},classList:{toggle(){}}};
    get('#reload').dataset={ready:label('ready'),wait:label('wait')};
    runtime.document={documentElement:{lang},querySelector:get,querySelectorAll:()=>[]};
    try{
      ReefUI.update(g,{x:1234,y:400});
      assert.equal(get('#flight').textContent,ru?'1,6':'1.6');
      assert.equal(get('#reload').textContent,ru?'Зарядка 0,5 с':'Reload 0.5 s');
      assert.equal(get('#fire-alert').hidden,false);
      g.shootDelay=0;
      g.fleet[0].hp=0;
      ReefUI.update(g,null);
      assert.equal(get('#flight').textContent,'—');
      assert.equal(get('#reload').textContent,ru?'Зарядка 0,2 с':'Reload 0.2 s');
      assert.equal(get('#fire-alert').hidden,true);
      g.guns[0].cool=0;
      ReefUI.update(g,null);
      assert.equal(get('#reload').textContent,ru?'Готово':'Ready');
    }finally{delete runtime.document;}
  }
});
