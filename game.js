(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const keys = new Set();
  const player = {x:210,y:385,z:0,hp:100,score:0,vy:0,jump:0,attack:0,face:1,inv:0};
  let enemies=[], started=false, last=0, spawnClock=0, gameOver=false;
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const startScreen=document.getElementById('start-screen');
  const toast=document.getElementById('toast');
  function say(s){toast.textContent=s;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1400)}
  function start(){started=true;gameOver=false;player.hp=100;player.score=0;player.x=210;player.z=0;enemies=[];startScreen.classList.add('hidden');say('DERROTE OS CAPANGAS!')}
  document.getElementById('start-button').addEventListener('click',start);
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k==='j'&&started&&!gameOver)player.attack=0.22;if(k==='enter'&&(!started||gameOver))start()});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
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
    for(const x of [330,700]){ctx.strokeStyle='#725b43';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(x,318);ctx.quadraticCurveTo(x-15,260,x+5,210);ctx.stroke();for(let i=0;i<6;i++){ctx.strokeStyle='#286e58';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x+5,212);ctx.quadraticCurveTo(x+rand(-65,65),rand(165,205),x+rand(-90,90),rand(175,220));ctx.stroke()}}
    ctx.fillStyle='#263c4c';ctx.font='bold 15px sans-serif';ctx.fillText('PRAIA DE IRACEMA',24,294);
  }
  function fighter(x,y,z,color,isEnemy=false,attack=0,jump=0){
    const scale=.72+z*.28, foot=y+jump, w=scale;
    ctx.save();ctx.translate(x,foot);ctx.scale(w,w);
    // shadow
    ctx.fillStyle='#26313a55';ctx.beginPath();ctx.ellipse(0,0,23,7,0,0,Math.PI*2);ctx.fill();
    // legs
    polygon([[-13,-34],[-2,-34],[-4,-5],[-18,-3]],'#26354b');polygon([[2,-34],[14,-34],[18,-5],[5,-3]],'#1d2a3c');
    ctx.fillStyle='#f5f0df';ctx.fillRect(-20,-7,17,7);ctx.fillRect(5,-7,17,7);
    // torso
    polygon([[-17,-76],[15,-76],[19,-37],[-16,-37]],color);
    // neck and head
    ctx.fillStyle='#a9664b';ctx.fillRect(-6,-84,12,12);ctx.fillStyle='#b97757';ctx.beginPath();ctx.arc(0,-96,16,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#402d2a';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#201d24';ctx.beginPath();ctx.arc(-1,-102,16,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-15,-102,30,6);
    // eyes
    ctx.fillStyle='#201d24';ctx.fillRect(5,-98,3,3);
    // arms / punch
    ctx.strokeStyle='#a9664b';ctx.lineWidth=10;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,-70);ctx.lineTo(-24,-49);ctx.stroke();
    ctx.beginPath();ctx.moveTo(14,-70);ctx.lineTo(attack>0?39:24,-(attack>0?62:49));ctx.stroke();
    ctx.fillStyle=isEnemy?'#e7d9c6':'#e83e39';ctx.beginPath();ctx.arc(attack>0?39:24,-(attack>0?62:49),7,0,Math.PI*2);ctx.fill();
    if(!isEnemy){ctx.fillStyle='#d92f39';ctx.fillRect(-17,-40,34,5)}
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);background();
    const actors=[...enemies.map(e=>({x:e.x,z:e.z,fn:()=>fighter(e.x,e.y,e.z,'#6c4d82',true,e.hit)})),{x:player.x,z:player.z,fn:()=>fighter(player.x,player.y,player.z,'#202a3d',false,player.attack,player.jump)}].sort((a,b)=>a.z-b.z);
    actors.forEach(a=>a.fn());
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
    if(dx)player.face=Math.sign(dx);player.x=clamp(player.x+dx*speed,35,W-35);player.z=clamp(player.z+dz*dt*.8,0,1);
    if((keys.has(' ')||keys.has('space'))&&player.jump===0)player.vy=390;
    if(player.vy){player.jump+=player.vy*dt;player.vy-=950*dt;if(player.jump<0){player.jump=0;player.vy=0}}
    if(player.attack>0){player.attack=Math.max(0,player.attack-dt);if(player.attack>.12){for(const e of enemies){if(!e.hit&&Math.abs(e.x-player.x)<78&&Math.abs(e.z-player.z)<.24){e.hit=.16;e.hp--;if(e.hp<=0){e.dead=true;player.score+=250;say('BOA! +250');}}}}}
    spawnClock-=dt;if(spawnClock<=0&&enemies.length<4){enemies.push({x:rand(560,900),y:390,z:rand(.12,.85),hp:2,hit:0,dead:false});spawnClock=rand(2.8,4.4)}
    for(const e of enemies){e.hit=Math.max(0,e.hit-dt);if(e.dead)continue;const diff=player.x-e.x;if(Math.abs(diff)>38)e.x+=Math.sign(diff)*65*dt;else if(Math.abs(e.z-player.z)<.3&&Math.random()<dt*.8&&player.inv<=0){player.hp=Math.max(0,player.hp-8);player.inv=.6;say('EI! CUIDADO!')}}
    enemies=enemies.filter(e=>!e.dead);
    player.inv=Math.max(0,player.inv-dt);
    if(player.hp<=0){gameOver=true;say('TENTE DE NOVO!')}
  }
  function frame(t){const dt=Math.min((t-last)/1000||0,.033);last=t;update(dt);draw();requestAnimationFrame(frame)}
  draw();requestAnimationFrame(frame);
})();