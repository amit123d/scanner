(function(){
if(document.getElementById('vippro'))return;
const box=document.createElement('div');box.id='vippro';
box.style.cssText='position:fixed;top:55px;left:6px;width:205px;z-index:999999;background:rgba(0,0,25,.96);color:#d7ffe0;border:2px solid #00ff88;border-radius:12px;font:11px Arial;padding:7px;box-shadow:0 0 14px #00ff88,0 0 6px #00ccff;touch-action:none';
box.innerHTML='<div id="vpHead" style="display:flex;justify-content:space-between;align-items:center;cursor:move"><b style="color:#ffe600">VIP PRO 💲 <span id="vpEye" style="display:inline-block;transition:transform .4s">👁️</span></b><span><button id="vpMin">–</button> <button id="vpX">✕</button></span></div><div id="vpBody" style="line-height:1.55">শুরু হচ্ছে...</div><div style="border-top:1px dashed #00ff88;margin:4px 0"></div><div id="vpSig" style="text-align:center;font-size:19px;font-weight:bold;padding:6px;border-radius:8px;background:#333;color:#fff">WAIT</div><div id="vpPred" style="text-align:center;margin-top:3px"></div><div style="margin-top:4px">দাম না পড়লে লেখো: <input id="vpManual" type="number" step="any" style="width:78px;font-size:12px"> <button id="vpSet">ঠিক</button></div>';
document.body.appendChild(box);
let min=false;
document.getElementById('vpX').onclick=()=>box.remove();
document.getElementById('vpMin').onclick=function(){min=!min;document.getElementById('vpBody').style.display=min?'none':'block';this.textContent=min?'+':'–';};
let head=document.getElementById('vpHead'),drag=false,dx,dy;
function st(e){if(e.target.tagName==='BUTTON')return;let p=e.touches?e.touches[0]:e;drag=true;dx=p.clientX-box.offsetLeft;dy=p.clientY-box.offsetTop;}
function mv(e){if(!drag)return;let p=e.touches?e.touches[0]:e;box.style.left=(p.clientX-dx)+'px';box.style.top=(p.clientY-dy)+'px';}
head.addEventListener('touchstart',st);head.addEventListener('mousedown',st);
document.addEventListener('touchmove',mv);document.addEventListener('mousemove',mv);
document.addEventListener('touchend',()=>drag=false);document.addEventListener('mouseup',()=>drag=false);
let samples=[],candles=[],cur=null,worker=null,busy=false,status='OCR লোড হচ্ছে...',manual=null;
let locked=null,lockedMinute=-1,pending=null;
let stats=JSON.parse(localStorage.getItem('vippro_stats')||'{"win":0,"loss":0,"hist":[]}');
document.getElementById('vpSet').onclick=function(){let v=parseFloat(document.getElementById('vpManual').value);if(!isNaN(v)){manual=v;status='হাতে দেওয়া দাম ✅';}};
async function initOCR(){try{
await new Promise((res,rej)=>{let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=res;s.onerror=()=>rej('script আটকেছে');document.head.appendChild(s);});
worker=await Tesseract.createWorker('eng');
await worker.setParameters({tessedit_char_whitelist:'0123456789.',tessedit_pageseg_mode:'7'});
status='OCR তৈরি ✅';
}catch(e){status='OCR আটকেছে ❌ দাম হাতে লেখো';}}
initOCR();
function cropPrice(){
let c=document.querySelector('canvas');if(!c)return null;
let img;try{img=c.getContext('2d').getImageData(0,0,c.width,c.height);}catch(e){return null;}
let d=img.data,minX=c.width,maxX=0,minY=c.height,maxY=0,found=false;
for(let y=0;y<c.height;y+=2)for(let x=Math.floor(c.width*0.6);x<c.width;x+=2){
let i=(y*c.width+x)*4;if(d[i+2]>180&&d[i+1]>100&&d[i]<90){found=true;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
if(!found)return null;
let pad=6,sx=Math.max(0,minX-pad),sy=Math.max(0,minY-pad),sw=Math.min(c.width-sx,maxX-minX+pad*2),sh=Math.min(c.height-sy,maxY-minY+pad*2);
let out=document.createElement('canvas');out.width=sw*3;out.height=sh*3;
let o=out.getContext('2d');o.fillStyle='#fff';o.fillRect(0,0,out.width,out.height);
o.drawImage(c,sx,sy,sw,sh,0,0,out.width,out.height);
let im=o.getImageData(0,0,out.width,out.height),dd=im.data;
for(let i=0;i<dd.length;i+=4){let v=((dd[i]+dd[i+1]+dd[i+2])/3>170)?0:255;dd[i]=dd[i+1]=dd[i+2]=v;}
o.putImageData(im,0,0);return out;
}
function addPrice(p){
let now=new Date(),m=now.getMinutes();
samples.push(p);if(samples.length>300)samples.shift();
if(!cur||cur.m!==m){if(cur)candles.push(cur);if(candles.length>30)candles.shift();cur={m:m,o:p,h:p,l:p,c:p};}
else{cur.h=Math.max(cur.h,p);cur.l=Math.min(cur.l,p);cur.c=p;}
if(pending&&pending.minute!==m){
let win=(pending.dir==='BUY'&&p>pending.price)||(pending.dir==='SELL'&&p<pending.price);
if(win)stats.win++;else stats.loss++;
stats.hist.push(win?'✓':'✗');stats.hist=stats.hist.slice(-10);
localStorage.setItem('vippro_stats',JSON.stringify(stats));pending=null;
}
}
function analyze(price){
let step=price>500?2:price>50?0.1:price>5?0.01:0.001;
let pip=step/10,dec=step<0.01?5:step<1?3:2;
let upRound=Math.ceil(price/step)*step,dnRound=Math.floor(price/step)*step;
if(Math.abs(upRound-price)<1e-9)upRound+=step;
let prices=samples.slice(-60);
let trend='Sideways',score=0,reasons=[];
if(prices.length>10){let a=prices[0],b=prices[prices.length-1];if(b>a){trend='Uptrend ⬆️';score+=15;reasons.push('Uptrend');}else if(b<a){trend='Downtrend ⬇️';score-=15;reasons.push('Downtrend');}}
let gains=0,losses=0;for(let i=1;i<prices.length;i++){let d=prices[i]-prices[i-1];if(d>0)gains+=d;else losses-=d;}
let rsi=(gains+losses)?Math.round(100*gains/(gains+losses)):50;
if(rsi>70){score-=12;reasons.push('RSI বেশি '+rsi);}else if(rsi<30){score+=12;reasons.push('RSI কম '+rsi);}
let mean=prices.reduce((a,b)=>a+b,0)/Math.max(1,prices.length);
let sd=Math.sqrt(prices.reduce((a,b)=>a+(b-mean)*(b-mean),0)/Math.max(1,prices.length));
let bbUp=mean+2*sd,bbDn=mean-2*sd;
if(price>bbUp){score-=10;reasons.push('Bollinger উপরে');}else if(price<bbDn){score+=10;reasons.push('Bollinger নিচে');}
let mom=prices.length>5?price-prices[prices.length-6]:0;
if(mom>0){score+=10;reasons.push('Momentum Up');}else if(mom<0){score-=10;reasons.push('Momentum Down');}
let sup=Math.min.apply(null,prices),res=Math.max.apply(null,prices);
let pattern='Normal',last=candles[candles.length-1]||cur,prev=candles[candles.length-2];
let buyer=50,seller=50;
if(last){let body=Math.abs(last.c-last.o),range=Math.max(last.h-last.l,1e-9),upW=last.h-Math.max(last.o,last.c),dnW=Math.min(last.o,last.c)-last.l;
buyer=Math.round(100*(dnW+body*(last.c>last.o?1:0))/ (range+body));buyer=Math.max(5,Math.min(95,buyer));seller=100-buyer;
if(body/range<0.1)pattern='Doji';
else if(dnW>body*2&&upW<body)pattern='Hammer';
else if(upW>body*2&&dnW<body)pattern='Pin Bar';
else if(body/range>0.8&&body>step*0.3)pattern='Momentum Big';
else if(body>step*0.2)pattern='Big';
else if(body<step*0.05)pattern='Weak Small';
else pattern='Small';
if(prev&&Math.abs(last.c-last.o)<Math.abs(prev.c-prev.o)*0.6)pattern=(last.c>last.o?'Bullish':'Bearish')+' Harami';
if(pattern==='Hammer'||pattern==='Bullish Harami'){score+=12;reasons.push(pattern);}
if(pattern==='Pin Bar'||pattern==='Bearish Harami'){score-=12;reasons.push(pattern);}
if(last.c>last.o){score+=6;}else if(last.c<last.o){score-=6;}
}
let zone='মাঝখানে';
if(price>res-(res-sup)*0.15){zone='Supply Zone 🔴';score-=10;reasons.push('Supply Zone');}
else if(price<sup+(res-sup)*0.15){zone='Demand Zone 🟢';score+=10;reasons.push('Demand Zone');}
let distUp=(upRound-price)/pip,distDn=(price-dnRound)/pip;
if(distUp<3){score-=12;reasons.push('Round উপরে ঠেকেছে');}
if(distDn<3){score+=12;reasons.push('Round নিচে ঠেকেছে');}
let fractal='নাই';
if(candles.length>=5){let c=candles.slice(-5);let mid=c[2];
if(mid.h===Math.max.apply(null,c.map(x=>x.h))){fractal='▲ উপরে';score-=10;reasons.push('Fractal ▲');}
else if(mid.l===Math.min.apply(null,c.map(x=>x.l))){fractal='▼ নিচে';score+=10;reasons.push('Fractal ▼');}}
let buyPct=Math.max(5,Math.min(95,Math.round(50+score)));
let safety=(Math.min(distUp,distDn)<3||Math.abs(price-res)/pip<3||Math.abs(price-sup)/pip<3)?'RISKY ⚠️':'SAFE ✅';
return{step:step,pip:pip,dec:dec,upRound:upRound,dnRound:dnRound,distUp:distUp,distDn:distDn,trend:trend,rsi:rsi,bbUp:bbUp,bbDn:bbDn,mom:mom,sup:sup,res:res,pattern:pattern,buyer:buyer,seller:seller,zone:zone,fractal:fractal,buyPct:buyPct,sellPct:100-buyPct,safety:safety,reasons:reasons,last:last,prev:prev};
}
async function tick(){
let now=new Date(),sec=now.getSeconds(),minute=now.getMinutes();
let t=document.body.textContent||'';
let pair=(t.match(/[A-Z]{3}\/[A-Z]{3}(?: \(OTC\))?/)||['?'])[0];
let pay=+(t.match(/\b(8\d|9\d|100)%/)||[0,0])[1];
let price=manual;
if(worker&&!busy){busy=true;try{let crop=cropPrice();if(crop){let r=await worker.recognize(crop);let m=(r.data.text||'').replace(/[^0-9.]/g,'').match(/\d+\.\d+/);if(m){price=parseFloat(m[0]);manual=null;}}}catch(e){}busy=false;}
let eye=document.getElementById('vpEye');
eye.style.transform='translateX('+(Math.sin(Date.now()/500)*4)+'px)';
let body=document.getElementById('vpBody'),sig=document.getElementById('vpSig'),pred=document.getElementById('vpPred');
let clock=now.toTimeString().slice(0,8);
if(!price){body.innerHTML='Pair: <b>'+pair+'</b> '+pay+'%<br>🕐 '+clock+'<br>'+status;sig.textContent='WAIT';return;}
addPrice(price);
let a=analyze(price);
let dir=a.buyPct>=a.sellPct?'BUY':'SELL',conf=Math.max(a.buyPct,a.sellPct);
if(samples.length<15)dir='WAIT';
if(conf<58)dir='WAIT';
if(sec>=50&&lockedMinute!==minute){locked={dir:dir,conf:conf};lockedMinute=minute;
if(dir!=='WAIT')pending={dir:dir,price:price,minute:minute};}
let show=(sec>=50&&locked)?locked:{dir:dir,conf:conf};
body.innerHTML='Pair: <b>'+pair+'</b> '+pay+'%<br>🕐 '+clock+' | '+(sec<50?'Analysis '+(50-sec)+'s':'🔒 LOCK '+(60-sec)+'s')+'<br>দাম: <b>'+price.toFixed(a.dec)+'</b> '+(a.mom>=0?'Up ⬆️':'Down ⬇️')+'<br>'+a.trend+' | RSI '+a.rsi+'<br>ক্যান্ডেল: '+a.pattern+' '+(a.last&&a.last.c>=a.last.o?'Bullish 🟢':'Bearish 🔴')+'<br>Entry '+(a.last?a.last.o.toFixed(a.dec):'-')+' Close '+(a.last?a.last.c.toFixed(a.dec):'-')+'<br>Buyer '+a.buyer+'% | Seller '+a.seller+'%<br>Support '+a.sup.toFixed(a.dec)+'<br>Resistance '+a.res.toFixed(a.dec)+'<br>Zone: '+a.zone+'<br>Fractal: '+a.fractal+'<br>BB '+a.bbDn.toFixed(a.dec)+' ~ '+a.bbUp.toFixed(a.dec)+'<br>Round ⬆️ '+a.upRound.toFixed(a.dec)+' ('+a.distUp.toFixed(1)+' pip)<br>Round ⬇️ '+a.dnRound.toFixed(a.dec)+' ('+a.distDn.toFixed(1)+' pip)<br>Safety: <b>'+a.safety+'</b><br>কারণ: '+(a.reasons.join(', ')||'ডেটা জমছে')+'<br>🏆 Profit '+stats.win+' Loss '+stats.loss+' WinRate '+(stats.win+stats.loss?Math.round(100*stats.win/(stats.win+stats.loss)):0)+'%<br>History: '+(stats.hist.join(' ')||'-');
sig.textContent=show.dir==='BUY'?'BUY 🟢':show.dir==='SELL'?'SELL 🔴':'WAIT';
sig.style.background=show.dir==='BUY'?'#1e8449':show.dir==='SELL'?'#c0392b':'#333';
eye.style.filter=show.dir==='BUY'?'drop-shadow(0 0 6px #00ff00)':show.dir==='SELL'?'drop-shadow(0 0 6px #ff0000)':'none';
pred.innerHTML='Prediction BUY '+a.buyPct+'% / SELL '+a.sellPct+'%<br>Next candle ১ মিনিট, নিজে চাপবে';
}
setInterval(tick,1000);tick();
})();
