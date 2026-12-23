(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const keys = new Set();
  const player = {x:210,y:385,z:.5,hp:100,score:0,vy:0,jump:0,attack:0,face:1,inv:0,walkTime:0,moving:false};
  let enemies=[], started=false, last=0, spawnClock=0, gameOver=false;
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const startScreen=document.getElementById('start-screen');
  const toast=document.getElementById('toast');
  function say(s){toast.textContent=s;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1400)}
  function start(){started=true;gameOver=false;player.hp=100;player.score=0;player.x=210;player.z=.5;enemies=[];startScreen.classList.add('hidden');say('DERROTE OS CAPANGAS!')}
  document.getElementById('start-button').addEventListener('click',start);
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k==='j'&&started&&!gameOver&&player.attack<=0){player.attack=0.32;player.attackHit=false;}if(k==='enter'&&(!started||gameOver))start()});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  // Controles por toque: segurou = movimento contínuo; soltou = para imediatamente.
  document.querySelectorAll('.touch-controls [data-key]').forEach(button=>{
    const key=button.dataset.key.toLowerCase();
    const release=()=>keys.delete(key);
    button.addEventListener('pointerdown',e=>{e.preventDefault();if(!started||gameOver)return;button.setPointerCapture?.(e.pointerId);keys.add(key);if(key==='j'&&player.attack<=0){player.attack=.32;player.attackHit=false}});
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()});
  function polygon(points,fill,stroke='#182333',lw=3){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}
  function background(){
    const sky=ctx.createLinearGradient(0,0,0,330);sky.addColorStop(0,'#f28b69');sky.addColorStop(.55,'#f8b17b');sky.addColorStop(1,'#f6d09b');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ffe0a0';ctx.beginPath();ctx.arc(755,105,43,0,Math.PI*2);ctx.fill();
    // mar and distant coastline
    ctx.fillStyle='#2c9eaa';ctx.fillRect(0,205,W,118);for(let i=0;i<8;i++){ctx.strokeStyle='#a5e1d4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(i*145-20,245+(i%3)*13);ctx.lineTo(i*145+85,245+(i%3)*13);ctx.stroke()}
    // skyline of Praia de Iracema / Beira-Mar
    polygon([[0,222],[0,160],[44,160],[44,137],[78,137],[78,175],[112,175],[112,146],[144,146],[144,195],[185,195],[185,130],[224,130],[224,183],[268,183],[268,155],[307,155],[307,215]],'#d96f59');
    polygon([[470,221],[470,173],[507,173],[507,130],[544,130],[544,184],[579,184],[579,151],[615,151],[615,198],[654,198],[654,165],[696,165],[696,218]],'#c96a5c');
    // iconic bridge silhouette
    ctx.strokeStyle='#f4e4c7';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(0,225);ctx.lineTo(420,225);ctx.lineTo(470,210);ctx.lineTo(960,210);ctx.stroke();
    ctx.strokeStyle='#263c4c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(420,225);ctx.lineTo(470,210);ctx.lineTo(960,210);ctx.stroke();
    // boardwalk
    ctx.fillStyle='#e5c18e';ctx.fillRect(0,315,W,225);ctx.fillStyle='#b58c68';for(let x=-40;x<W;x+=80){ctx.fillRect(x,320,2,220)}
    ctx.strokeStyle='#f3d6a8';ctx.lineWidth=3;for(let y=350;y<540;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    // lamps and palm silhouettes
    for(const x of [90,410,835]){ctx.strokeStyle='#34414a';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,315);ctx.lineTo(x,195);ctx.stroke();ctx.fillStyle='#34414a';ctx.fillRect(x-15,192,30,7)}
    for(const x of [330,700]){ctx.strokeStyle='#725b43';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(x,318);ctx.quadraticCurveTo(x-15,260,x+5,210);ctx.stroke();for(let i=0;i<6;i++){ctx.strokeStyle='#286e58';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x+5,212);ctx.quadraticCurveTo(x+[-52,-34,-12,25,48,65][i],180+(i%3)*7,x+[-78,-48,-18,18,52,82][i],184+(i%2)*12);ctx.stroke()}}
    
  }
  // Sprite sheet original do personagem: 4 quadros de caminhada e 4 de salto/ataque.
  // Folha de sprites 4x2 já versionada em /assets. Cada quadro preserva
  // o desenho original: primeira linha = caminhada; segunda = ação/salto.
  const heroSheet=new Image();
  let spriteReady=false;
  let spriteAttempt=0;
  const spritePaths=['assets/iracema-player-sprites.png','/assets/iracema-player-sprites.png'];
  heroSheet.onload=()=>{spriteReady=heroSheet.naturalWidth>0&&heroSheet.naturalHeight>0;};
  heroSheet.onerror=()=>{
    spriteReady=false;
    spriteAttempt++;
    if(spriteAttempt<spritePaths.length){heroSheet.src=spritePaths[spriteAttempt]+'?v=2feb009';}
    else{console.error('Não foi possível carregar os sprites. Verifique o deploy e o caminho /assets/iracema-player-sprites.png');}
  };
  heroSheet.src=spritePaths[0]+'?v=2feb009';
  function fighter(x,y,z,color,isEnemy=false,attack=0,jump=0,walkTime=0,moving=false,face=1){
    const scale=.72+z*.28;
    if(isEnemy){
      ctx.save();ctx.translate(x,y-jump);ctx.scale(scale,scale);
      ctx.fillStyle='#26313a55';ctx.beginPath();ctx.ellipse(0,jump,23,7,0,0,Math.PI*2);ctx.fill();
      polygon([[-13,-34],[-2,-34],[-4,-5],[-18,-3]],'#26354b');polygon([[2,-34],[14,-34],[18,-5],[5,-3]],'#1d2a3c');
      ctx.fillStyle='#f5f0df';ctx.fillRect(-20,-7,17,7);ctx.fillRect(5,-7,17,7);
      polygon([[-17,-76],[15,-76],[19,-37],[-16,-37]],color);
      ctx.fillStyle='#a9664b';ctx.fillRect(-6,-84,12,12);ctx.beginPath();ctx.arc(0,-96,16,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#402d2a';ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle='#201d24';ctx.beginPath();ctx.arc(-1,-102,16,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-15,-102,30,6);
      ctx.fillStyle='#201d24';ctx.fillRect(5,-98,3,3);
      ctx.strokeStyle='#a9664b';ctx.lineWidth=10;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,-70);ctx.lineTo(-24,-49);ctx.stroke();ctx.beginPath();ctx.moveTo(14,-70);ctx.lineTo(attack>0?39:24,-(attack>0?62:49));ctx.stroke();
      ctx.fillStyle='#e7d9c6';ctx.beginPath();ctx.arc(attack>0?39:24,-(attack>0?62:49),7,0,Math.PI*2);ctx.fill();ctx.restore();return;
    }
    const groundY=320+z*190;
    const drawW=112*scale, drawH=149*scale;
    ctx.save();
    ctx.fillStyle='#26313a55';ctx.beginPath();ctx.ellipse(x,groundY+2,drawW*.30,6*scale,0,0,Math.PI*2);ctx.fill();
    if(spriteReady){
      const fw=heroSheet.naturalWidth/4, fh=heroSheet.naturalHeight/2;
      let col=0,row=0;
      if(jump>0){row=1;col=1;}
      else if(attack>0){row=1;col=Math.min(3,4-Math.ceil(attack/.32*4));}
      else if(moving){row=0;col=Math.floor(walkTime/2.5)%4;}
      const bob=moving&&jump===0?Math.abs(Math.sin(walkTime*1.25))*2:0;
      ctx.translate(x,groundY-jump+bob);
      ctx.scale(face,1);
      ctx.drawImage(heroSheet,col*fw,row*fh,fw,fh,-drawW/2,-drawH,drawW,drawH);
    }
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);background();
    // A tela inicial deve exibir somente o cenário: não desenhe o fallback
    // geométrico do jogador por trás do menu antes de iniciar a partida.
    const actors=enemies.map(e=>({x:e.x,z:e.z,fn:()=>fighter(e.x,320+e.z*190,e.z,'#6c4d82',true,e.hit)}));
    if(started){
      actors.push({x:player.x,z:player.z,fn:()=>fighter(player.x,320+player.z*190,player.z,'#202a3d',false,player.attack,player.jump,player.walkTime,player.moving,player.face)});
    }
    actors.sort((a,b)=>a.z-b.z).forEach(a=>a.fn());
    // foreground graphic accents
    ctx.fillStyle='#182333';ctx.fillRect(0,0,W,5);
    if(gameOver){ctx.fillStyle='#111827bb';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='900 48px sans-serif';ctx.fillText('FIM DE JOGO',W/2,H/2);ctx.font='16px monospace';ctx.fillText('APERTE ENTER PARA TENTAR DE NOVO',W/2,H/2+38);ctx.textAlign='left'}
    document.getElementById('health').style.width=player.hp+'%';document.getElementById('score').textContent=String(player.score).padStart(6,'0');
  }
  function update(dt){
    if(!started||gameOver)return;
    const speed=220*dt;let dx=0,dz=0;
    if(keys.has('a')||keys.has('arrowleft'))dx-=1;if(keys.has('d')||keys.has('arrowright'))dx+=1;
    if(keys.has('w')||keys.has('arrowup'))dz-=1;if(keys.has('s')||keys.has('arrowdown'))dz+=1;
    if(dx)player.face=Math.sign(dx);player.moving=!!(dx||dz);player.walkTime=(player.walkTime||0)+dt*(player.moving?10:2.5);player.x=clamp(player.x+dx*speed,35,W-35);player.z=clamp(player.z+dz*dt*.8,.05,.95);
    if((keys.has(' ')||keys.has('space'))&&player.jump===0)player.vy=430;
    if(player.vy){player.jump+=player.vy*dt;player.vy-=1050*dt;if(player.jump<0){player.jump=0;player.vy=0}}
    if(player.attack>0){player.attack=Math.max(0,player.attack-dt);if(!player.attackHit&&player.attack<.24){player.attackHit=true;for(const e of enemies){const inFront=(e.x-player.x)*player.face>0;if(inFront&&Math.abs(e.x-player.x)<92&&Math.abs(e.z-player.z)<.2){e.hit=.24;e.hp--;if(e.hp<=0){e.dead=true;player.score+=250;say('BOA! +250');}}}}}
    spawnClock-=dt;if(spawnClock<=0&&enemies.length<4){enemies.push({x:rand(560,900),y:390,z:rand(.12,.85),hp:2,hit:0,dead:false});spawnClock=rand(2.8,4.4)}
    for(const e of enemies){e.hit=Math.max(0,e.hit-dt);if(e.dead)continue;const diff=player.x-e.x;if(Math.abs(diff)>42)e.x+=Math.sign(diff)*65*dt;e.z+=clamp(player.z-e.z,-1,1)*dt*.32;if(Math.abs(diff)<=42&&Math.abs(e.z-player.z)<.22&&Math.random()<dt*.8&&player.inv<=0){player.hp=Math.max(0,player.hp-8);player.inv=.6;say('EI! CUIDADO!')}}
    enemies=enemies.filter(e=>!e.dead);
    player.inv=Math.max(0,player.inv-dt);
    if(player.hp<=0){gameOver=true;say('TENTE DE NOVO!')}
  }
  function frame(t){const dt=Math.min((t-last)/1000||0,.033);last=t;update(dt);draw();requestAnimationFrame(frame)}
  draw();requestAnimationFrame(frame);
})();