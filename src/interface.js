(() => {
  'use strict';
  const {maps,upgrades}=Reef;
  const paths={
    sound:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 010 8 M19 5a10 10 0 010 14',
    mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6',
    full:'M9 4H4v5 M15 4h5v5 M20 15v5h-5 M4 15v5h5',
    small:'M4 9h5V4 M20 9h-5V4 M15 20v-5h5 M9 20v-5H4',
    play:'M6 3l14 9-14 9z',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14 M5 9l4 1 M15 10l4-1',
    settings:'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m4 0h10 M14 6a2 2 0 11-4 0 2 2 0 014 0M19 12a2 2 0 11-4 0 2 2 0 014 0M10 18a2 2 0 11-4 0 2 2 0 014 0',
    close:'M5 5l14 14M19 5L5 19',
    pause:'M8 5v14m8-14v14',
    wall:'M3 4h4v4h3V4h4v4h3V4h4v6l-2 2v8H5v-8l-2-2z M5 13h14M10 13v3m4 1v3M5 16.5h14',
    coin:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 6l5 6-5 6-5-6z',
    undo:'M9 5L3 11l6 6M3 11h11q7 0 7 7',
    rotate:'M20 5v6h-6M20 11a8 8 0 10-1.5 6',
    clock:'M21 13a9 9 0 11-18 0 9 9 0 0118 0M12 8v5l3 2M10 1h4',
    bolt:'M14 2L4 14h7l-1 8 10-13h-7z',
    target:'M20 12a8 8 0 11-16 0 8 8 0 0116 0M2 12h5m10 0h5M12 2v5m0 10v5 M13 12a1 1 0 11-2 0 1 1 0 012 0',
    fire:'M11 2c1 6-7 8-7 13a8 8 0 0016 0c0-3-1-6-4-8 0 2-1 4-2 4 1-4-1-7-3-9z M12 13c0 3-3 4-3 6a3 3 0 006 0c0-2-1-4-3-6z',
    ship:'M3 15l3 5h12l3-5z M12 15V2L4 12h8M15 5l5 7h-5z',
    heart:'M12 21L4 13C-3 5 7 0 12 7c5-7 15-2 8 6z',
    cannon:'M11 16l8-6 1 1 2-1-4-7-2 1v2L4 10l-1 3 M12 17a5 5 0 11-10 0 5 5 0 0110 0M8 17a1 1 0 11-2 0 1 1 0 012 0M12 19h8',
    swords:'M3 3l4 1 12 13-2 2L4 7zM21 3l-4 1-5 5m-3 3-4 5 2 2 5-5m2-2 6-5zM15 20l5-5m-2 3 3 3M4 15l5 5m-3-2-3 3',
    arrow:'M3 12h17M14 5l7 7-7 7',
    anchor:'M12 8a3 3 0 110-6 3 3 0 010 6v13M7 11h10 M3 15q1 5 9 7 8-2 9-7M2 18l1-4 4 2m15 2-1-4-4 2'
  };
  const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>';
  const btn=(act,txt,symbol='',style='metal',attr='')=>'<button class="'+style+'" data-act="'+act+'" '+attr+'>'+(symbol?icon(symbol):'')+txt+'</button>';
  const pad=(act,name,ic=act,extra='')=>btn(act,'',ic,'pad '+extra,'title="'+name+'" aria-label="'+name+'"');
  const gold=(act,txt,ic)=>btn(act,txt,ic,'metal gold');
  const title=(a,b)=>'<div class="kicker">'+a+'</div><h2>'+b+'</h2>';
  const rule=(symbol,h,p)=>'<section>'+icon(symbol)+'<div><h3>'+h+'</h3><p>'+p+'</p></div></section>';
  const val=(symbol,txt,cls='',label='')=>'<div class="val '+cls+'"'+(label?' title="'+label+'"':'')+'>'+icon(symbol)+txt+'</div>';
  const stats=(g,t)=>'<div class="stats">'+[[g.score,t('Score','Очки')],[g.kills,t('Ships sunk','Потоплено')],[g.wave+' / '+g.config.waves,t('Waves','Волны')]].map(([v,k])=>'<div><b>'+v+'</b><span class="minor">'+k+'</span></div>').join('')+'</div>';
  function language(settings){
    const ru=settings.lang==='ru';
    const t=(english,russian)=>ru?russian:english;
    const tr=text=>window.ReefText.translate(text,t('en','ru'));
    const change=t('Switch to Russian','Переключить на английский');
    const toggle=(wide=false)=>btn('language',
      '<span lang="en" class="'+t('selected','')+'">'+(wide?'English':'EN')+'</span>'+
      '<span lang="ru" class="'+t('','selected')+'">'+(wide?'Русский':'RU')+'</span>',
      '','pad lang-switch','aria-label="'+change+'" title="'+change+'"');
    return {t,tr,toggle};
  }
  const soundPad=(settings,t)=>pad('sound',t(settings.volume?'Mute':'Unmute',settings.volume?'Выключить звук':'Включить звук')+' (M)',settings.volume?'sound':'mute');
  const fullPad=(full,t)=>pad('full',t(full?'Exit full screen':'Full screen',full?'Выйти из полноэкранного режима':'На весь экран')+' (F)',full?'small':'full');
  const split='<div class="split"></div>';
  const crest='<div class="crest"><b></b><svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="31" stroke-width="2.5"/><circle r="26"/><circle r="34" stroke-width="3" stroke-dasharray="1 5.7"/></g>'+
    Array.from({length:8},(_,i)=>'<g transform="rotate('+i*45+') scale('+(i%2?.66:1)+')"><path d="M0-49L-8 0H8Z" fill="#ffd481" stroke="#fff2c5"/><path d="M0-49V0H8Z" fill="#ad682c"/></g>').join('')+'<circle r="7" fill="#0e384a" stroke="#ffdd86" stroke-width="3"/></svg><b></b></div>';
  const decor='<svg class="swash" viewBox="0 0 640 74"><g id="wing" transform="scale(.52 1)" fill="currentColor"><path d="M3 35l116-4 10 4-10 4z M29 44l77-1 7 3-26 1z M10 29l84-3 18 1-15 2z M106 22q23-1 39 12-20-8-39-12M106 49q23 1 39-12-20 8-39 12M133 35l10-5 10 5-10 5z"/></g><use href="#wing" transform="translate(640 0) scale(-1 1)"/></svg>';
  function menu(saved,settings,full,t,toggle) {
    const controls=toggle()+soundPad(settings,t)+pad('settings',t('Settings','Настройки'))+fullPad(full,t);
    return '<div class="tools">'+controls+'</div><div class="main-menu"><div class="brand" lang="'+t('en','ru')+'">'+crest+
      '<h1><span>'+t('THUNDER','ГРОМОВОЙ')+'</span> <span>'+t('REEF','РИФ')+'</span></h1>'+decor+'</div><nav class="stack">'+
      (saved?gold('resume',t('Continue','Продолжить'),'play')+btn('maps',t('New Game','Новая игра'),'swords'):gold('maps',t('Start Game','Начать игру'),'swords'))+
      btn('help',t('How to Play','Как играть'),'book')+'</nav></div>';
  }
  function screen(mode,g,saved,settings,records,full){
    const {t,tr,toggle}=language(settings);
    const panel=(text,close=true)=>'<div class="shade"><section class="panel" role="dialog" aria-modal="true">'+(close?pad('back',t('Back','Назад'),'close','close'):'')+text+'</section></div>';
    const brand=t('Thunder Reef','Громовой риф'),help=t('How to Play','Как играть'),options=t('Settings','Настройки');
    switch(mode){
      case 'home': return menu(saved,settings,full,t,toggle);
      case 'maps': return panel(title(brand,t('Choose a Coast','Выберите побережье'))+
        '<div class="cards">'+maps.map((m,i)=>btn('map'+i,
          '<div class="art" style="background-image:url(assets/'+m.art+'.png)"><canvas width="700" height="480"></canvas><span class="tag">'+tr(m.level)+'</span></div>'+
          '<h3>'+tr(m.name)+'</h3><p>'+tr(m.hint)+'</p><div class="minor">'+m.waves+t(' waves',m.waves===4?' волны':' волн')+'　·　'+t('Best','Рекорд')+' '+(+records[i]||0)+'</div>','','card')).join('')+'</div>'+
          (saved?'<div class="hint">'+t('Starting a new game will replace your saved game.','Новый поход заменит сохранённую игру.')+'</div>':''));
      case 'help':return panel(title(t('Coastal Defense Manual','Наставление коменданту'),help)+'<div class="rules">'+
        rule('wall',t('Seal the wall','Замкните стену'),t(
          'Click to fill the golden gaps around the lighthouse. Press 1–4 to choose a piece. Press R or right-click to rotate it. The first timer starts when you place a piece.',
          'Закройте золотые проломы вокруг маяка. Для поворота фигуры нажмите R или правую кнопку мыши. Клавиши 1–4 меняют фигуру. Первый отсчёт начнётся после вашего хода.'))+
        rule('cannon',t('Arm the coast','Укрепите берег'),t(
          'Each watchtower you enclose gives you an extra cannon. Place cannons inside the walls. Any you leave in reserve deploy automatically before battle.',
          'Окружите стеной отдельную башню, чтобы получить ещё одну пушку. Ставьте орудия внутри защищённой зоны. Свободные орудия сами займут позиции перед боем.'))+
        rule('target',t('Sink the fleet','Потопите флот'),t(
          'Aim at the sails and hold the left mouse button to fire. Bars under your cannons show reload progress. Press Space to strike your target and nearby ships with lightning.',
          'Наведите прицел на паруса и удерживайте левую кнопку мыши. Полоски под пушками показывают перезарядку. Нажмите пробел для удара молнии по цели и соседним кораблям.'))+
        rule('heart',t('Keep the beacon lit','Сохраните огонь'),t(
          'Each ship that survives costs you one life. Choose upgrades and repair your walls between waves. To win, sink the purple flagship in the final wave.',
          'Каждое уцелевшее судно отнимает жизнь. В последней волне обязательно потопите фиолетовый флагман. Между волнами выбирайте улучшения и чините стены.'))+
        '</div><div class="center">'+gold('back',t('Got It','Понятно'))+'</div>');
      case 'settings':return panel(title(brand,options)+
        '<div class="setting">'+t('Language','Язык')+toggle(true)+'</div>'+
        '<label class="setting">'+t('Volume','Громкость')+'<input id="volume" type="range" min="0" max="100" value="'+Math.round(settings.volume*100)+'"></label>'+
        '<label class="setting">'+t('Reduce motion','Меньше движения')+'<input id="motion" type="checkbox" '+(settings.calm?'checked':'')+'></label>'+
        '<div class="center">'+gold('back',t('Done','Готово'))+'</div>');
      case 'pause':return panel(title(tr(g.config.name)+'  ·  '+t('Wave ','Волна ')+g.wave,t('Paused','Пауза'))+
        '<div class="stack">'+gold('back',t('Resume','Продолжить'),'play')+btn('help',help,'book')+btn('settings',options,'settings')+btn('home',t('Main Menu','В главное меню'),'anchor')+'</div>');
      case 'reward':return panel(title(tr(g.config.name)+'  ·  '+t('Score ','Очки ')+g.score,t('Wave '+g.wave+' Cleared','Волна '+g.wave+' отбита'))+
        '<div class="cap">'+(g.escaped?t('You lost '+g.escaped+(g.escaped===1?' life. ':' lives. '),'Маяк потерял '+g.escaped+' ед. прочности. '):'')+
        t('Choose an upgrade for the remaining waves.','Выберите улучшение для следующих волн.')+'</div>'+
        '<div class="cards">'+g.offers.map(key=>{
          const u=upgrades.find(v=>v.key===key);
          return btn('upgrade-'+key,'<span class="reward center">'+icon(u.icon)+'</span><h3>'+tr(u.name)+'</h3><p>'+tr(u.text)+'</p>','','card');
        }).join('')+'</div>',false);
      case 'won':case 'lost':{
        const win=mode==='won';
        return panel(crest+title(tr(g.config.name),win?t('The Beacon Stands!','Маяк выстоял!'):t('The Light Has Gone Out','Огонь погас'))+
          '<div class="cap">'+(win?t('The flagship has sunk. The coast is safe.','Флагман потоплен. Берег в безопасности.'):tr(g.reason))+'</div>'+stats(g,t)+
          '<footer>'+btn('home',t('Main Menu','В меню'))+(win && g.map<2?gold('map'+(g.map+1),t('Next Coast','Следующий берег'),'arrow'):gold('map'+g.map,t(win?'Play Again':'Try Again','Ещё раз'),'rotate'))+'</footer>',false);
      }
      default:return '';
    }
  }
  function illustrations() {
    document.querySelectorAll('.art canvas').forEach((el,i)=>{
      const c=el.getContext('2d');
      ReefView.sprite(c,3,i===2?87:176,265,i===2?135:160);
      ReefView.sprite(c,i,i===2?419:522,248,213);
    });
  }
  function piece(g,n,t){
    const pts=Reef.pieces[n].map(([a,b])=>{
      if(n===g.piece)for(let i=0;i<g.rot;i++)[a,b]=[-b,a];
      return [a,b];
    });
    const mid=k=>(Math.min(...pts.map(p=>p[k]))+Math.max(...pts.map(p=>p[k])))/2;
    const html=pts.map(([a,b])=>'<i style="left:'+(30+(a-mid(0))*12)+'px;top:'+(30+(b-mid(1))*12)+'px"></i>').join('');
    const label=t(['Two blocks','Corner','Four blocks','Single block'][n],['Два блока','Угол','Четыре блока','Один блок'][n])+' ('+(n+1)+')';
    return btn('piece'+n,'<small>'+(n+1)+'</small>'+html,'','tile'+(n===g.piece?' on':''),'aria-label="'+label+'" title="'+label+'" aria-pressed="'+(n===g.piece)+'"');
  }
  function hud(g,settings,full) {
    const {t,tr}=language(settings);
    const build=g.phase==='build',arm=g.phase==='arm';
    const hint=(h,p,action='',ok=false)=>'<div class="plate instruction"><div><b class="'+(ok?'good':'')+'">'+h+'</b><p>'+p+'</p></div>'+action+'</div>';
    let tools='',instruction='';
    const shortcut=(name,key)=>'aria-label="'+name+'" title="'+name+' ('+key+')" ';
    const undo=btn('undo','','undo','tile',shortcut(t('Undo','Отменить ход'),'Z')+(g.history.length?'':'disabled'));
    if(build){
      tools=val('wall',g.stock,'stock',t('Wall blocks left','Осталось блоков стены'))+split+[0,1,2,3].map(n=>piece(g,n,t)).join('')+
        btn('rotate','<small>R</small>','rotate','tile',shortcut(t('Rotate','Повернуть'),'R'))+undo;
      instruction=hint(g.secure?tr('Маяк защищён'):t('Seal the wall around the lighthouse','Замкните стену вокруг маяка'),
        g.secure?t('Enclose watchtowers to earn extra cannons.','Окружите башни, чтобы получить больше пушек.'):
          (!g.started?t('Fill the golden gaps. Your first move starts the timer.','Закройте золотые проломы. Таймер ждёт первого хода.'):
          t('Press R or right-click to rotate. Press 4 for one block.','Поворот — R или правая кнопка. Один блок — 4.')),
        btn('arm',t('Place Cannons','К орудиям'),'','metal gold',g.secure?'':'disabled'),g.secure);
    }else if(arm){
      tools=val('cannon',t('Cannons','Пушки')+'　'+g.guns.length+' / '+g.capacity)+split+undo;
      instruction=hint(g.spare?t('Position your cannons','Выберите места для пушек'):t('Cannons ready','Орудия готовы'),
        g.spare?t('Click the turquoise tiles. The remaining cannons deploy automatically.','Нажмите на бирюзовые клетки. Остальные пушки встанут сами.'):
          t('Aim at a ship and hold the left mouse button to fire.','Удерживайте левую кнопку мыши над кораблём.'),
        gold('battle',t('To Battle','В бой'),'swords'),!g.spare);
    }else{
      const aim=g.wave===g.config.waves?t('Sink the purple flagship','Цель — фиолетовый флагман'):t('Sink the ships','Потопите корабли');
      tools=val('ship','<span id="enemies"></span>','',t('Ships left','Осталось кораблей'))+split+
        val('cannon','<span class="ammo">'+g.guns.map(()=>'<i></i>').join('')+'</span>','',t('Loaded cannons','Заряженные пушки'));
      instruction=hint(aim,t('Hold the left mouse button to fire. Press Space to call down lightning.','Удерживайте кнопку мыши для огня. Пробел — удар по цели.'),
        btn('bolt',t('Lightning','Молния')+' × '+g.bolts+' <kbd>'+t('Space','Пробел')+'</kbd>','bolt','metal bolt-btn',g.bolts?'':'disabled'));
    }
    const time=arm?'':split+val('clock','<span id="clock"></span>','',t('Seconds left','Осталось секунд'))+'<div class="bar"><div></div></div>';
    const phase=build?(g.wave===1?t('Build','Строительство'):t('Repair','Ремонт')):arm?t('Cannons','Орудия'):t('Battle','Сражение');
    return '<div class="plate left-hud"><div class="map-name">'+tr(g.config.name)+'</div>'+split+'<div class="val">'+t('Wave ','Волна ')+g.wave+' / '+g.config.waves+'</div></div>'+
      '<div class="watch"><div class="cap">'+icon(build?'wall':arm?'cannon':'swords')+phase+'</div>'+time+'</div>'+
      '<div class="row right-hud"><div class="plate">'+val('heart',g.hp,'life',t('Lives left','Осталось жизней'))+split+val('coin','<span id="score">'+g.score+'</span>','',t('Score','Очки'))+'</div>'+
      soundPad(settings,t)+fullPad(full,t)+pad('pause',t('Pause','Пауза')+' (Esc)')+'</div>'+
      '<div class="bottom"><div class="plate">'+tools+'</div>'+instruction+'</div>';
  }
  function update(g) {
    const clock=document.querySelector('#clock');
    if(!clock)return;
    const secs=Math.ceil(g.timer);
    if(clock.textContent!==String(secs))clock.textContent=secs;
    document.querySelector('.watch').classList.toggle('danger',secs<7);
    document.querySelector('.bar div').style.transform='scaleX('+(g.timer/g.limit)+')';
    const score=document.querySelector('#score');
    if(score.textContent!==String(g.score))score.textContent=g.score;
    if(g.phase==='battle'){
      const enemies=document.querySelector('#enemies'),left=g.fleet.filter(s=>s.hp>0).length;
      if(enemies.textContent!==String(left))enemies.textContent=left;
      document.querySelectorAll('.ammo i').forEach((p,i)=>p.classList.toggle('ready',g.guns[i]?.cool<=0));
    }
  }
  window.ReefUI={hud,update,screen,illustrations};
})();
