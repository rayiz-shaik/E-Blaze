/* bg-canvas.js — Hero background */
(function(){
  const canvas=document.getElementById('bg-canvas');if(!canvas)return;
  const ctx=canvas.getContext('2d');let W,H,particles=[],waves=[];
  function resize(){W=canvas.width=canvas.offsetWidth;H=canvas.height=canvas.offsetHeight;initP();initW();}
  function initP(){particles=[];const n=Math.min(65,Math.floor((W*H)/14000));for(let i=0;i<n;i++)particles.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.32,vy:(Math.random()-.5)*.32,r:1+Math.random()*1.8,al:0.14+Math.random()*.38,type:Math.random()>.58?'blue':'gold'});}
  function initW(){waves=[{amp:32,freq:0.007,spd:0.018,phase:0,y:H*.3,color:'rgba(245,197,24,0.07)',w:1.4},{amp:20,freq:0.011,spd:0.027,phase:2,y:H*.55,color:'rgba(26,111,196,0.055)',w:1},{amp:46,freq:0.005,spd:0.012,phase:4,y:H*.72,color:'rgba(245,197,24,0.04)',w:1.8}];}
  function loop(){
    ctx.clearRect(0,0,W,H);
    ctx.strokeStyle='rgba(245,197,24,0.022)';ctx.lineWidth=1;
    const sp=55;for(let x=0;x<W;x+=sp){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=sp){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    for(const w of waves){w.phase+=w.spd;ctx.beginPath();for(let x=0;x<=W;x+=2){const y=w.y+Math.sin(x*w.freq+w.phase)*w.amp;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.strokeStyle=w.color;ctx.lineWidth=w.w;ctx.stroke();}
    const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.5);g.addColorStop(0,'rgba(245,197,24,0.028)');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(const p of particles){p.x+=p.vx;p.y+=p.vy;if(p.x<-4)p.x=W+4;if(p.x>W+4)p.x=-4;if(p.y<-4)p.y=H+4;if(p.y>H+4)p.y=-4;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=p.type==='gold'?`rgba(245,197,24,${p.al})`:`rgba(79,163,224,${p.al})`;ctx.fill();}
    for(let i=0;i<particles.length;i++)for(let j=i+1;j<particles.length;j++){const dx=particles[j].x-particles[i].x,dy=particles[j].y-particles[i].y,d=Math.sqrt(dx*dx+dy*dy);if(d<105){ctx.beginPath();ctx.moveTo(particles[i].x,particles[i].y);ctx.lineTo(particles[j].x,particles[j].y);ctx.strokeStyle=`rgba(245,197,24,${(1-d/105)*.07})`;ctx.lineWidth=.5;ctx.stroke();}}
    const vg=ctx.createRadialGradient(W/2,H/2,H*.26,W/2,H/2,W*.72);vg.addColorStop(0,'transparent');vg.addColorStop(1,'rgba(5,5,5,0.6)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    requestAnimationFrame(loop);
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement);resize();loop();
})();