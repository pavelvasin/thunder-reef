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
  for(const lang of ['en','ru'])for(const index of [0,1,2]){
    const settings={lang,volume:.4};
    const g=new Reef.Siege(index,42);
    const inspect=html=>{
      if(lang==='en')assert.doesNotMatch(html.replaceAll('Русский',''),/[А-Яа-яЁё]/);
      else assert.match(html,/[А-Яа-яЁё]/);
    };
    g.offers=['heart','gun','ball'];
    g.reason='Флагман прорвался к маяку';
    for(const mode of ['home','help','maps','settings','pause','reward','lost','won'])
      inspect(ReefUI.screen(mode,g,g,settings,[0,0,0],false));
    for(const phase of ['build','arm','battle']){
      g.phase=phase;
      inspect(ReefUI.hud(g,settings,false));
    }
  }
});
