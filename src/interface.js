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
    skip:'M5 5l10 7-10 7z M19 5v14',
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
  function analyticsNote(t){
    return t('Share visits, play time and results with a random browser ID that lasts up to 90 days.',
      'Передавать данные о посещениях, времени игры и результатах со случайным ID браузера на срок до 90 дней.');
  }
  function analyticsPrompt(choice,t){
    if(choice!=='ask')return '';
    return '<aside class="analytics-prompt plate" aria-labelledby="analytics-title">'+
      '<div><h3 id="analytics-title">'+t('Share game stats?','Поделиться статистикой?')+'</h3>'+
      '<p>'+analyticsNote(t)+' '+t('Change this in Settings.','Выбор можно изменить в настройках.')+'</p></div>'+
      '<div class="row">'+btn('analytics-no',t('Decline','Нет'),'','metal')+
      btn('analytics-yes',t('Allow','Разрешить'),'','metal')+'</div></aside>';
  }
  function analyticsSetting(choice,t){
    if(!choice)return '';
    const note=choice==='blocked'?t('Disabled by your browser’s privacy preferences.',
      'Отключено настройками конфиденциальности браузера.'):analyticsNote(t);
    return '<label class="setting analytics-setting"><span>'+t('Share game stats','Делиться статистикой')+
      '<small>'+note+'</small></span><input type="checkbox" id="analytics" '+
      (choice==='yes'?'checked':choice==='blocked'?'disabled':'')+'></label>';
  }
  function menu(saved,settings,full,t,toggle) {
    const controls=toggle()+soundPad(settings,t)+pad('settings',t('Settings','Настройки'))+fullPad(full,t);
    return '<div class="tools">'+controls+'</div><div class="main-menu"><div class="brand" lang="'+t('en','ru')+'">'+crest+
      '<h1><span>'+t('THUNDER','ГРОМОВОЙ')+'</span> <span>'+t('REEF','РИФ')+'</span></h1>'+decor+'</div><nav class="stack">'+
      (saved?gold('resume',t('Continue','Продолжить'),'play')+btn('maps',t('New Game','Новая игра'),'swords'):gold('maps',t('Start Game','Начать игру'),'swords'))+
      btn('help',t('How to Play','Как играть'),'book')+'</nav></div>'+analyticsPrompt(settings.analytics,t);
  }
  const campaignName=(id,t)=>id?t('Storm Campaign','Штормовая кампания'):t('Demo Campaign','Демо-кампания');
  const range=id=>id?[3,maps.length]:[0,3];
  const art=(index,label,done=false)=>'<div class="art" style="background-image:url('+Reef.artUrl(maps[index].art,true)+')">'+
    '<canvas data-coast="'+index+'" width="800" height="450"></canvas>'+
    (index>=3&&index%2?'<img class="fireship" alt="" src="'+Reef.artUrl('fireship',true)+'">':'')+'<span class="tag">'+label+'</span>'+
    (done?'<span class="cleared">'+done+'</span>':'')+'</div>';
  function campaigns(t,cleared){
    return '<div class="cards campaigns">'+[0,1].map(id=>{
      const [start,end]=range(id);
      const count=end-start,won=cleared.slice(start,end).filter(Boolean).length;
      const difficulty=id?t('Advanced','Сложно'):t('Easy','Легко');
      const summary=id?t('Aim ahead of fast ships and rebuild around burning ground.','Стреляйте с упреждением и стройте стены в обход пожаров.'):
        t('Patch the walls, command your guns and save the lighthouse.','Чините стены, командуйте батареей и спасите маяк.');
      return btn('campaign'+id,art(id?end-1:start,difficulty)+
        '<h3>'+campaignName(id,t)+'</h3><p>'+summary+'</p><div class="route minor">'+
        count+t(' stages',id?' этапов':' этапа')+(won?t(' · Cleared ',' · Пройдено ')+won:'')+icon('arrow')+'</div>','','card');
    }).join('')+'</div>';
  }
  function coasts(id,t,tr,records,cleared,saved){
    const [start,end]=range(id);
    const cards=maps.slice(start,end).map((m,j)=>{
      const i=start+j;
      const waveWord=t(m.waves===1?' wave':' waves',m.waves===1?' волна':m.waves<5?' волны':' волн');
      return btn('map'+i,art(i,t('Stage ','Этап ')+(j+1),cleared[i]&&t('Cleared','Пройдено'))+
        '<h3>'+tr(m.name)+'</h3><p>'+tr(m.hint)+'</p><div class="minor">'+m.waves+waveWord+' · '+t('Best','Рекорд')+' '+(+records[i]||0)+'</div>','','card');
    }).join('');
    return title(t('Choose a Coast','Выберите побережье'),campaignName(id,t))+
      '<div class="cards coasts'+(id?' wide':'')+'">'+cards+'</div>'+
      '<div class="hint">'+(saved?t('Starting a stage will replace your saved game.','Новый поход заменит сохранённую игру.'):
        t('Start from the first coast to carry your score forward, or pick any stage to practise.','Начните с первого берега, чтобы копить очки, или выберите любой этап для тренировки.'))+'</div>'+
      '<div class="center">'+gold('map'+start,t('Start Campaign','Начать кампанию'),'play')+'</div>';
  }
  function screen(mode,g,saved,settings,records,full,cleared=[]){
    const {t,tr,toggle}=language(settings);
    const panel=(text,close=true)=>'<div class="shade"><section class="panel" role="dialog" aria-modal="true">'+(close?pad('back',t('Back','Назад'),'close','close'):'')+text+'</section></div>';
    const brand=t('Thunder Reef','Громовой риф'),help=t('How to Play','Как играть'),options=t('Settings','Настройки');
    switch(mode){
      case 'home': return menu(saved,settings,full,t,toggle);
      case 'maps':return panel(title(brand,t('Choose a Campaign','Выберите кампанию'))+campaigns(t,cleared));
      case 'coasts0':case 'coasts1':return panel(coasts(mode==='coasts1'?1:0,t,tr,records,cleared,saved));
      case 'help':return panel(title(t('Coastal Defense Manual','Наставление коменданту'),help)+'<div class="rules">'+
        rule('wall',t('Place wall pieces','Ставьте участки стены'),t(
          'Move the piece anywhere with the mouse or arrow keys. Rotate with R or right-click. Click or press Space to place it. Next shows the upcoming piece. X skips a piece and Z undoes a move.',
          'Перемещайте фигуру по всему полю мышью или стрелками. Для поворота нажмите R или правую кнопку мыши. Щелчок или пробел ставит фигуру. В окне «Далее» видна следующая. X пропускает фигуру, Z отменяет ход.'))+
        rule('cannon',t('Arm the coast','Укрепите берег'),t(
          'Seal the golden gaps around the lighthouse. Pieces can overlap walls. Each watchtower you enclose grants another cannon. Place guns inside the walls or let them deploy automatically.',
          'Закройте золотые проломы вокруг маяка. Фигуры можно накладывать на стены. Каждая окружённая башня даёт ещё одну пушку. Расставьте пушки внутри стен или доверьте расстановку игре.'))+
        rule('target',t('Sink the fleet','Потопите флот'),t(
          'Aim ahead of a ship and click once per shot. Distant shots fly higher and take longer. Watch the reload indicator. Press Space to strike nearby ships with lightning.',
          'Цельтесь с упреждением. Один щелчок — один выстрел. Чем дальше цель, тем выше и дольше летит ядро. Следите за перезарядкой. Пробел вызывает молнию в точке прицела.'))+
        rule('fire',t('Build around fires','Обходите огонь'),t(
          'In the Storm Campaign, ships with flames on their sails fire incendiary shells. Burning tiles block construction through the next repair round.',
          'В штормовой кампании корабли с пламенем на парусах стреляют зажигательными ядрами. До конца следующего ремонта на горящих клетках нельзя строить.'))+
        rule('heart',t('Keep the beacon lit','Защитите маяк'),t(
          'Each surviving ship costs one life. Upgrade and repair between waves. Sink the purple flagship in the final wave to win.',
          'Каждое уцелевшее судно отнимает жизнь. Между волнами улучшайте оборону и чините стены. В последней волне потопите фиолетовый флагман.'))+
        '</div><div class="center">'+gold('back',t('Got It','Понятно'))+'</div>');
      case 'settings':return panel(title(brand,options)+
        '<div class="setting">'+t('Language','Язык')+toggle(true)+'</div>'+
        '<label class="setting">'+t('Volume','Громкость')+'<input id="volume" type="range" min="0" max="100" value="'+Math.round(settings.volume*100)+'"></label>'+
        '<label class="setting">'+t('Reduce motion','Меньше движения')+'<input id="motion" type="checkbox" '+(settings.calm?'checked':'')+'></label>'+
        analyticsSetting(settings.analytics,t)+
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
        const win=mode==='won',id=g.map>=3?1:0;
        const last=g.map===range(id)[1]-1;
        const next=!last?gold('next',t('Next Coast','Следующий берег'),'arrow'):
          !id?gold('campaign1',campaignName(1,t),'arrow'):gold('map'+g.map,t('Play Again','Ещё раз'),'rotate');
        const result=last?t('Final Coast Secured!','Последний берег защищён!'):t('The Beacon Stands!','Маяк выстоял!');
        return panel(crest+title(tr(g.config.name),win?result:t('The Light Has Gone Out','Огонь погас'))+
          '<div class="cap">'+(win?t('The flagship has sunk. The coast is safe.','Флагман потоплен. Берег в безопасности.'):tr(g.reason))+'</div>'+stats(g,t)+
          '<div class="cap">'+t('Campaign score','Очки за поход')+' '+((g.campaignScore||0)+g.score)+'</div>'+
          '<footer>'+btn('home',t('Main Menu','В меню'))+(win?next:gold('map'+g.map,t('Try Again','Ещё раз'),'rotate'))+'</footer>',false);
      }
      default:return '';
    }
  }
  function illustrations() {
    document.querySelectorAll('.art canvas').forEach(el=>{
      const i=+el.dataset.coast,c=el.getContext('2d');
      const [x,y]=Reef.point(Reef.id(...maps[i].home));
      c.clearRect(0,0,el.width,el.height);
      ReefView.sprite(c,3,Math.max(94,x/2),Math.max(250,Math.min(300,y/2)),168);
      if(!el.parentElement.querySelector('.fireship'))ReefView.sprite(c,i<3?i:i===4?1:2,597,242,255);
    });
  }
  function piece(n,rot,label,active){
    const pts=Reef.pieces[n].map(([a,b])=>{
      for(let i=0;i<rot;i++)[a,b]=[-b,a];
      return [a,b];
    });
    const mid=k=>(Math.min(...pts.map(p=>p[k]))+Math.max(...pts.map(p=>p[k])))/2;
    const html=pts.map(([a,b])=>'<i style="left:'+(38+(a-mid(0))*11)+'px;top:'+(21+(b-mid(1))*11)+'px"></i>').join('');
    return '<div class="preview"><span>'+label+'</span><div class="tile'+(active?' on':'')+'">'+html+'</div></div>';
  }
  let controls;
  function hud(g,settings,full) {
    controls=null;
    const {t,tr}=language(settings);
    const build=g.phase==='build',arm=g.phase==='arm';
    const hint=(h,p,action='',ok=false)=>'<div class="plate instruction"><div><b class="'+(ok?'good':'')+'">'+h+'</b><p>'+p+'</p></div>'+action+'</div>';
    let tools='',instruction='';
    const shortcut=(name,key)=>'aria-label="'+name+'" title="'+name+' ('+key+')" ';
    const undo=btn('undo','<small>Z</small>','undo','tile',shortcut(t('Undo','Отменить ход'),'Z')+(g.history.length?'':'disabled'));
    if(build){
      tools=val('wall',g.stock,'stock',t('Wall blocks left','Осталось блоков стены'))+split+
        piece(g.piece,g.rot,t('Now','Сейчас'),true)+piece(g.next,0,t('Next','Далее'),false)+split+
        btn('rotate','<small>R</small>','rotate','tile',shortcut(t('Rotate','Повернуть'),'R'))+
        btn('skip','<small>X</small>','skip','tile',shortcut(t('Skip piece','Пропустить фигуру'),'X'))+undo;
      const hot=g.burning.some(Boolean);
      instruction=hint(g.secure?tr('Маяк защищён'):t('Seal the wall around the lighthouse','Замкните стену вокруг маяка'),
        hot?'<span class="fire-alert">'+t('Fire blocks these tiles for this repair round. Build around them.','На горящих клетках в этот раунд строить нельзя. Обведите огонь стеной.')+'</span>':
          g.secure?t('Enclose watchtowers to earn extra cannons.','Окружите башни, чтобы получить больше пушек.'):
          !g.started?t('Press Space to place the first piece, or click the top tile of the gap.','Нажмите пробел, чтобы поставить первую фигуру, или щёлкните по верхней клетке пролома.'):
          t('Move with the mouse or arrow keys. R rotates. Click or press Space to place.','Двигайте мышью или стрелками. R — поворот. Щелчок или пробел — поставить.'),
        btn('arm',t('Place Cannons','К орудиям'),'','metal gold',g.secure?'':'disabled'),g.secure);
    }else if(arm){
      tools=val('cannon',t('Cannons','Пушки')+'　'+g.guns.length+' / '+g.capacity)+split+undo;
      instruction=hint(g.spare?t('Position your cannons','Выберите места для пушек'):t('Cannons ready','Орудия готовы'),
        g.spare?t('Click the turquoise tiles. The remaining cannons deploy automatically.','Нажмите на бирюзовые клетки. Остальные пушки встанут сами.'):
          t('Aim ahead of moving ships. Click once per shot.','Цельтесь с упреждением. Один щелчок — один выстрел.'),
        gold('battle',t('To Battle','В бой'),'swords'),!g.spare);
    }else{
      const aim=g.wave===g.config.waves?t('Sink the purple flagship','Цель — фиолетовый флагман'):t('Sink the ships','Потопите корабли');
      const warning=g.fleet.some(s=>s.kind===3)?'<span id="fire-alert" class="fire-alert">'+icon('fire')+t('Incendiary ships','Зажигательные ядра')+'</span>':'';
      tools=val('ship','<span id="enemies"></span>','',t('Ships left','Осталось кораблей'))+split+
        val('cannon','<div class="battery"><span class="ammo">'+g.guns.map(()=>'<i></i>').join('')+'</span>'+
          '<span id="reload" data-ready="'+t('Ready','Готово')+'" data-wait="'+t('Reload','Зарядка')+'"></span></div>','',t('Loaded cannons','Заряженные пушки'))+split+
        '<div class="flight">'+t('Flight time','Полёт ядра')+'<b><span id="flight">—</span> '+t('s','с')+'</b></div>';
      instruction=hint(aim+warning,t('Aim ahead of moving ships. Click once per shot.','Цельтесь с упреждением. Один щелчок — один выстрел.'),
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
  function update(g,aim) {
    if(!controls){
      const get=selector=>document.querySelector(selector);
      controls={clock:get('#clock'),watch:get('.watch'),bar:get('.bar div'),score:get('#score')};
      if(g.phase==='battle')Object.assign(controls,{
        enemies:get('#enemies'),ammo:document.querySelectorAll('.ammo i'),
        warning:get('#fire-alert'),reload:get('#reload'),flight:get('#flight')
      });
    }
    const {clock,watch,bar,score}=controls;
    if(!clock)return;
    const secs=Math.ceil(g.timer);
    if(controls.seconds!==secs){
      controls.seconds=secs;
      clock.textContent=secs;
      watch.classList.toggle('danger',secs<7);
    }
    const progress=Math.round(1000*g.timer/g.limit);
    if(controls.progress!==progress){
      controls.progress=progress;
      bar.style.transform='scaleX('+(progress/1000)+')';
    }
    if(score.textContent!==String(g.score))score.textContent=g.score;
    if(g.phase==='battle'){
      const {enemies,ammo,warning,reload,flight}=controls;
      let left=0,fire=false;
      for(const ship of g.fleet)if(ship.hp>0){left++;if(ship.kind===3)fire=true;}
      if(enemies.textContent!==String(left))enemies.textContent=left;
      let earliest=Infinity;
      for(let i=0;i<g.guns.length;i++){
        const cool=g.guns[i].cool;
        earliest=Math.min(earliest,cool);
        ammo[i]?.classList.toggle('ready',cool<=0);
      }
      if(warning && warning.hidden!==!fire)warning.hidden=!fire;
      const delay=Math.max(g.shootDelay,earliest);
      const ru=document.documentElement.lang==='ru';
      const seconds=value=>value.toFixed(1).replace('.',ru?',':'.');
      const status=delay>0?reload.dataset.wait+' '+seconds(Math.ceil(delay*10)/10)+(ru?' с':' s'):reload.dataset.ready;
      if(status!==reload.textContent)reload.textContent=status;
      reload.classList.toggle('ready',delay<=0);
      const duration=aim&&g.canAim(aim.x,aim.y)?seconds(g.flight(aim.x,aim.y)):'—';
      if(flight.textContent!==duration)flight.textContent=duration;
    }
  }
  window.ReefUI={hud,update,screen,illustrations};
})();
