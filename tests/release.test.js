const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const { runInNewContext } = require('node:vm');
const original = require('../src/game.js');

const read = name => readFileSync(resolve(__dirname, '..', name));
const html = read('index.html').toString();
const js = read('web/reef.min.js').toString();

function boot() {
  const listen = {};
  const canvas = { setTransform(){} };
  const el = {
    style:{}, classList:{toggle(){}, remove(){}}, setAttribute(){},
    addEventListener(){}, getContext(){return canvas;}
  };
  let next, frames=0, seconds=0;
  const env = {
    Image:class {}, location:{origin:'file://'}, performance:{now:()=>0},
    localStorage:{getItem:()=>null,setItem(){}},
    innerWidth:1600,innerHeight:900,devicePixelRatio:1,
    matchMedia:()=>({matches:true}),
    addEventListener(type,fn){listen[type]=fn;},
    document:{
      documentElement:{},
      createElement:()=>({}),querySelector:()=>el,querySelectorAll:()=>[],
      addEventListener(type,fn){listen[type]=fn;}
    },
    requestAnimationFrame(fn){
      assert.equal(next,undefined,'duplicate frame request');
      next=fn;
      return 1;
    }
  };
  env.window=env;
  runInNewContext(js,env,{filename:'web/reef.min.js'});
  env.ReefView.render=(g,mouse,dt)=>{frames++;seconds+=dt;};
  env.ReefUI.update=()=>{};
  return {
    env,click:act=>listen.click({target:{closest:()=>({dataset:{act}})}}),
    frame(now){const fn=next; next=undefined; fn?.(now);},
    read:()=>({frames,seconds,pending:!!next})
  };
}

test('the offline entry uses a single versioned script and style, and loads no original PNGs',()=>{
  assert.equal(html.match(/<script /g).length,1);
  assert.equal(html.match(/rel="stylesheet"/g).length,1);
  assert.doesNotMatch(html,/assets\/|src\/|https?:/);
  const {env}=boot();
  const urls=[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1]);
  for(const name of [...env.Reef.maps.map(m=>m.art),'fireship']){
    urls.push(env.Reef.artUrl(name), env.Reef.artUrl(name,true));
  }
  urls.push(env.Reef.artUrl('units'));
  assert.ok(urls.includes(env.Reef.artUrl('title')));
  for(const url of urls){
    const [file,hash]=url.split('?v=');
    assert.match(file,/^web\//);
    const data=read(file);
    assert.equal(hash,createHash('sha256').update(data).digest('hex').slice(0,12),file);
    if(file.startsWith('web/thumb/'))assert.ok(data.length < 150000, file);
  }
  assert.ok(read('web/icon.png').length < 25000);
  assert.ok(read('web/title.webp').length + Buffer.byteLength(js) +
    read('web/reef.min.css').length + Buffer.byteLength(html) < 500000);
  assert.equal(env.ReefAnalytics,undefined);
});

test('the minified browser game and editable rules exchange saves on every coast',()=>{
  const {env}=boot();
  for(let i=0;i<8;i++){
    const source=new original.Siege(i,123);
    const min=new env.Reef.Siege(i,123);
    assert.equal(min.snapshot(),source.snapshot());
    for(const g of [source,min]){
      g.rotate();g.tick(.02);g.skip();g.tick(.02);
    }
    assert.equal(env.Reef.Siege.restore(source.snapshot()).snapshot(),min.snapshot());
    assert.equal(original.Siege.restore(min.snapshot()).snapshot(),source.snapshot());
  }
});

test('render deadlines keep time on different displays and stop when paused',()=>{
  for(const hz of [60,75,90,120,144,165]){
    const {frame,read,click}=boot();
    frame(1);
    assert.equal(read().pending,false,'reduced-motion menu should be idle');
    click('map0');
    for(let i=0;i<=2*hz;i++)frame(100+i*1000/hz);
    assert.ok(Math.abs(read().frames-122)<=1, hz+' Hz');
    assert.ok(Math.abs(read().seconds-2)<.02, hz+' Hz');
    click('pause');frame(2200);
    assert.equal(read().pending,false);
    const paused=read().seconds;
    click('back');frame(20000);
    assert.equal(read().seconds,paused,'first frame after pause');
    assert.equal(read().pending,true);
  }
});
