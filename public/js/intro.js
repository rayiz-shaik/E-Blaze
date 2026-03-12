/* intro.js — Gold circuit board canvas */
(function(){
  const canvas=document.getElementById('circuit-canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  let W,H,nodes=[],lines=[],particles=[];
  function resize(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight;init();}
  function init(){
    nodes=[];lines=[];particles=[];
    const cols=Math.floor(W/85),rows=Math.floor(H/85);
    for(let c=0;c<=cols;c++)for(let r=0;r<=rows;r++)
      if(Math.random()>0.42)nodes.push({x:c*85+(Math.random()-.5)*32,y:r*85+(Math.random()-.5)*32,pulse:Math.random()*Math.PI*2,pulseSpeed:0.012+Math.random()*0.02,active:Math.random()>0.38});
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const dx=nodes[j].x-nodes[i].x,dy=nodes[j].y-nodes[i].y,d=Math.sqrt(dx*dx+dy*dy);
      if(d<135&&Math.random()>0.52)lines.push({a:i,b:j,progress:0,speed:0.005+Math.random()*0.01,drawn:false});
    }
    for(let i=0;i<10;i++)spawnParticle();
  }
  function spawnParticle(){if(!lines.length)return;const l=lines[Math.floor(Math.random()*lines.length)];particles.push({lineIdx:lines.indexOf(l),t:0,speed:0.007+Math.random()*0.012});}
  let frame=0;
  function draw(){
    ctx.clearRect(0,0,W,H);frame++;
    if(frame%55===0&&particles.length<18)spawnParticle();
    for(const l of lines){
      if(!l.drawn){l.progress+=l.speed;if(l.progress>=1){l.progress=1;l.drawn=true;}}
      const a=nodes[l.a],b=nodes[l.b];
      const ex=a.x+(b.x-a.x)*l.progress,ey=a.y+(b.y-a.y)*l.progress;
      ctx.beginPath();ctx.moveTo(a.x,a.y);
      const mid=a.x+(b.x-a.x)*0.5;
      if(Math.abs(b.x-a.x)>Math.abs(b.y-a.y)){ctx.lineTo(mid,a.y);ctx.lineTo(mid,ey);ctx.lineTo(ex,ey);}
      else{ctx.lineTo(a.x,(a.y+ey)/2);ctx.lineTo(ex,(a.y+ey)/2);ctx.lineTo(ex,ey);}
      ctx.strokeStyle='rgba(175,138,18,0.16)';ctx.lineWidth=1;ctx.stroke();
    }
    for(const n of nodes){
      n.pulse+=n.pulseSpeed;
      const al=0.28+0.38*Math.abs(Math.sin(n.pulse));
      ctx.beginPath();ctx.arc(n.x,n.y,n.active?2.8:1.8,0,Math.PI*2);
      ctx.fillStyle=n.active?`rgba(245,197,24,${al})`:`rgba(175,138,18,${al*0.45})`;ctx.fill();
      if(n.active){ctx.beginPath();ctx.arc(n.x,n.y,6+2.5*Math.abs(Math.sin(n.pulse)),0,Math.PI*2);ctx.strokeStyle=`rgba(245,197,24,${al*0.22})`;ctx.lineWidth=1;ctx.stroke();}
    }
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.t+=p.speed;
      if(p.t>1){particles.splice(i,1);if(Math.random()>0.3)spawnParticle();continue;}
      const l=lines[p.lineIdx];if(!l){particles.splice(i,1);continue;}
      const a=nodes[l.a],b=nodes[l.b];
      const px=a.x+(b.x-a.x)*p.t,py=a.y+(b.y-a.y)*p.t;
      ctx.beginPath();ctx.arc(px,py,3.2,0,Math.PI*2);ctx.fillStyle='rgba(245,197,24,0.88)';ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize',resize);resize();draw();
  function dismiss(){const el=document.getElementById('intro-screen');el.classList.add('hide');setTimeout(()=>{if(el)el.style.display='none';},950);}
  window.addEventListener('scroll',function h(){if(window.scrollY>50){dismiss();window.removeEventListener('scroll',h);}});
  document.getElementById('intro-screen')?.addEventListener('wheel',e=>{window.scrollBy(0,e.deltaY);},{passive:true});
})();