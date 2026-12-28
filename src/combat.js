// Naval combat in logical screen coordinates. The renderer samples the arc
// at normalized time t with a vertical displacement of 4 * height * t * (1-t).
(function (root) {
  'use strict';

  function ReefCombat({point, ships, land, cellAt, W, H}) {
    const duration = (sx,sy,x,y) => .28+Math.hypot(x-sx,y-sy)/680;
    function shell(sx,sy,x,y) {
      const seconds=duration(sx,sy,x,y);
      // Constant vertical acceleration. A longer flight needs a higher apex.
      return {sx,sy,x,y,t:0,duration:seconds,height:38*seconds**2};
    }
    function course(ship,elapsed) {
      const speed=ships[ship.kind].speed*ship.wind;
      const leg=(ship.x0-ship.target)/speed;
      const hold=1.15;
      const t=elapsed%(2*(leg+hold));
      const travel=t<leg+hold ? Math.min(leg,t) : Math.max(0,2*leg+hold-t);
      const outbound=t>=leg+hold/2 && t<2*leg+1.5*hold;
      return {x:ship.x0-speed*travel,outbound};
    }
    function nextGun(guns) {
      return guns.reduce((best,g)=>!best || g.cool<best.cool ? g : best,null);
    }

    // A hot cell needs a full ring of usable ground for a detour. Reserve
    // space for incoming shells too, so simultaneous shots cannot seal a gap.
    function burnable(game,i,reserved) {
      const x=i%W, y=Math.floor(i/W);
      if(x===0 || y===0 || x===W-1 || y===H-1)return false;
      for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++) {
        const j=v*W+u;
        if(!land(game.map,u,v) || game.forts.includes(j) || game.guns.some(g=>g.i===j)
           || game.burning[j] || reserved.includes(j))return false;
      }
      return true;
    }

    return {
      fleetSize() {
        return this.map<3 ? Math.min(5,2+this.wave)
          : Math.min(8,3+this.wave+Math.floor((this.map-3)/2));
      },
      makeFleet() {
        const final=this.wave===this.config.waves;
        const count=this.fleetSize();
        const incendiary=this.map>=3 && (this.wave>=2 || this.map>=5);
        const heavy=Math.floor((this.wave+(this.map>=3?2:0))/2);
        return Array.from({length:count},(_,j)=>{
          let kind=j<heavy?1:0;
          if(incendiary && (j===0 || (j===4 && this.map>=6 && this.wave>=3)))kind=3;
          if(final && j===1)kind=2;
          const spec=ships[kind], hp=kind===2?this.config.bossHp:spec.hp;
          // Each column has its own patrol corridor. Leave the middle of the
          // caldera open for a vanguard sailing between the two capes.
          const rear=j%2, rows=Math.ceil((count-rear)/2);
          let y=rows===1?430:204+456*Math.floor(j/2)/(rows-1);
          if(final && rear && rows===4)y=[204,388,531,660][Math.floor(j/2)];
          let target=this.map>=3?995+rear*340:920+rear*375-(this.map===1?95:0);
          let run=(this.map>=3?145:174)+this.random()*16;
          if(this.map===2) {
            [target,y]=[[1220,206],[565,426],[1270,433],[884,307],[1040,578]][j];
          } else if(this.map===7) {
            // Storm's End has the broadest headland. Shorten each leg so
            // the slow flagship still has clearance when the two lines turn.
            target=rear?(kind===2?1425:1400):1158;
            run=(rear?1498:1255)-target-this.random()*6;
          }
          const x=target+run;
          return {kind,uid:j+1,x,x0:x,y,y0:y,target,hp,max:hp,flash:0,salvos:0,
            delay:(3.5+this.random()*2+j*1.35)/this.config.enemyRate,
            offset:this.random()*Math.PI*2,wind:1+this.random()*.2};
        });
      },
      shipPosition(s,elapsed=this.elapsed) {
        // Sail in, pause to turn, then tack back and forth. Analytic motion
        // lets a shot be resolved at its exact landing time between frames.
        const drift=this.fleet.length>=6?4:10;
        return [course(s,elapsed).x,s.y0+drift*(Math.sin(.74*elapsed+s.offset)-Math.sin(s.offset))];
      },
      outbound(s) {
        return course(s,this.elapsed).outbound;
      },
      reloadTime() {
        return this.config.reload*.82**this.perks.speed;
      },
      flight(x,y) {
        const gun=nextGun(this.guns);
        if(!gun)return 0;
        const [sx,sy]=point(gun.i);
        return duration(sx+19,sy-12,x,y);
      },
      battleDuration() {
        // Allow misses and time to read each turn even with just the starter battery.
        const hp=this.fleet.reduce((sum,s)=>sum+s.max,0);
        const cadence=Math.max(.95,this.reloadTime()/3);
        return Math.max(26,Math.ceil(8+hp*cadence*(this.map<3?1.85:1.52)));
      },
      targetAt(x,y,extra=0) {
        let best=null,dist=Infinity;
        for(const s of this.fleet) {
          const d=Math.hypot(x-s.x,(y-s.y)*1.1);
          if(s.hp>0 && d<dist && d<ships[s.kind].size*.49+extra){best=s;dist=d;}
        }
        return best;
      },
      canAim(x,y) {
        if(!(x>=0 && x<=1600 && y>=0 && y<=900))return false;
        if(this.map===2)return x>=(y<230 || y>628?800:390);
        return x>=(this.map===1?740:795) && !land(this.map,...cellAt(x,y));
      },
      fire(x,y) {
        if(this.phase!=='battle' || this.resolving || !this.canAim(x,y) || this.shootDelay>0)return false;
        const gun=nextGun(this.guns);
        if(!gun || gun.cool>0)return false;
        const [sx,sy]=point(gun.i);
        gun.cool=this.reloadTime();
        this.shootDelay=.95;
        this.shotsFired++;
        const damage=1+Number(this.perks.ball>0 && this.shotsFired%3===0);
        this.projectiles.push({...shell(sx+19,sy-12,x,y),damage});
        this.event('fire',sx+19,sy-12);
        return true;
      },
      thunder(x,y) {
        if(this.phase!=='battle'||this.resolving||!this.bolts)return false;
        const target=this.targetAt(x,y,110) || this.fleet.filter(s=>s.hp>0).sort((a,b)=>b.hp-a.hp)[0];
        if(!target)return false;
        this.bolts--;
        this.event('thunder',target.x,target.y);
        for(const s of this.fleet)if(s.hp>0 && Math.hypot(s.x-target.x,s.y-target.y)<245)this.hit(s,s===target?4:2);
        return true;
      },
      hit(s,damage) {
        s.hp=Math.max(0,s.hp-damage);s.flash=.18;
        this.event('hit',s.x,s.y,-damage);
        if(!s.hp) {
          const points=ships[s.kind].value;
          this.kills++;this.score+=points;
          this.event('sink',s.x,s.y,{kind:s.kind,points,outbound:this.outbound(s)});
        }
      },
      enemy(s) {
        // Limited ammunition keeps the next repair phase playable even
        // when a flagship battle takes a full minute.
        const budget=this.fleet.length+(this.map<3?0:Math.min(3,this.wave));
        if(this.fleet.reduce((n,ship)=>n+ship.salvos,0)>=budget)return;
        const targets=this.walls.map((v,i)=>v?i:-1).filter(i=>i>=0 && !this.projectiles.some(p=>p.wall===i));
        if(!targets.length)return;
        let pool=targets, incendiary=false;
        if(s.kind===3) {
          const hot=this.projectiles.filter(p=>p.incendiary).map(p=>p.wall);
          const spent=this.burning.filter(w=>w===this.wave+1).length;
          if(spent+hot.length<(this.map>=6 && this.wave>=3?2:1)) {
            const safe=targets.filter(i=>burnable(this,i,hot));
            if(safe.length){pool=safe;incendiary=true;}
          }
        }
        const i=pool[Math.floor(this.random()*pool.length)];
        const p=shell(s.x-25,s.y+20,...point(i));
        this.projectiles.push({...p,wall:i,big:s.kind===2,incendiary});
        s.salvos++;
        this.event('enemy',p.sx,p.sy);
      },
      impact(p) {
        if(p.wall!=null) {
          for(const i of (p.big && p.wall%W<W-1?[p.wall,p.wall+1]:[p.wall])) {
            if(!this.walls[i])continue;
            this.walls[i]=0;this.ruins[i]=1;
            if(p.incendiary)this.burning[i]=this.wave+1;
            this.event('breach',...point(i));
          }
          this.scan();
        } else {
          const s=this.targetAt(p.x,p.y);
          if(s)this.hit(s,p.damage);
          else this.event('splash',p.x,p.y);
        }
      },
      advanceFleet(dt) {
        this.elapsed+=dt;
        for(const s of this.fleet)if(s.hp) {
          s.flash=Math.max(0,s.flash-dt);
          [s.x,s.y]=this.shipPosition(s);
          s.delay-=dt;
        }
      },
      tickBattle(dt) {
        this.shootDelay=Math.max(0,this.shootDelay-dt);
        for(const g of this.guns)g.cool=Math.max(0,g.cool-dt);
        // A ship may cross the aim point and leave within a single long frame.
        const due=this.projectiles.filter(p=>(1-p.t)*p.duration<=dt)
          .sort((a,b)=>(1-a.t)*a.duration-(1-b.t)*b.duration);
        let advanced=0;
        for(const p of due) {
          const at=(1-p.t)*p.duration;
          this.advanceFleet(at-advanced);
          advanced=at;
          p.t=1;
          this.impact(p);
        }
        this.advanceFleet(dt-advanced);
        this.projectiles=this.projectiles.filter(p=>p.t<1);
        for(const p of this.projectiles)p.t+=dt/p.duration;
        if(!this.resolving && (!this.timer || this.fleet.every(s=>!s.hp)))this.resolving=.7;
        if(this.resolving) {
          this.resolving=Math.max(.001,this.resolving-dt);
          if(this.resolving<=.001 && !this.projectiles.length)this.finish();
          return;
        }
        for(const s of this.fleet)if(s.hp && s.delay<=0) {
          this.enemy(s);
          s.delay=ships[s.kind].period*1.65/this.config.enemyRate;
        }
      }
    };
  }

  if(typeof module!=='undefined')module.exports=ReefCombat;
  else root.ReefCombat=ReefCombat;
})(globalThis);
