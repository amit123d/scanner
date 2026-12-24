(function(){
if(document.getElementById('qfinal'))return;
const box=document.createElement('div');box.id='qfinal';
box.style.cssText='position:fixed;top:60px;left:8px;width:190px;z-index:999999;background:rgba(0,0,20,.95);color:#d7ffe0;border:2px solid #00ccff;border-radius:10px;font:11px Arial;padding:7px;box-shadow:0 0 12px #00ccff;touch-action:none';
box.innerHTML='<div id="qfHead" style="display:flex;justify-content:space-between;cursor:move"><b style="color:#ffe600">FINAL 👁️</b><button id="qfX">✕</button></div><div id="qfBody" style="line-height:1.65">লোড হচ্ছে...</div><div id="qfSig" style="margin-top:5px;text-align:center;font-size:16px;font-weight:bold;padding:5px;border-radius:7px;background:#333;color:#fff">WAIT</div>';
document.body.appendChild(box);
document.getElementById('qfX').onclick=()=>box.remove();
let head=document.getElementById('qfHead'),drag=false,dx,dy;
function st(e){let p=e.touches?e.touches[0]:e;drag=true;dx=p.clientX-box.offsetLeft;dy=p.clientY-box.offsetTop;}
function mv(e){if(!drag)return;let p=e.touches?e.touches[0]:e;box.style.left=(p.clientX-dx)+'px';box.style.top=(p.clientY-dy)+'px';}
head.addEventListener('touchstart',st);head.addEventListener('mousedown',st);
document.addEventListener('touchmove',mv);document.addEventListener('mousemove',mv);
document.addEventListener('touchend',()=>drag=false);document.addEventListener('mouseup',()=>drag=false);
let hist=[],busy=false,worker=null;
async function initOCR(){
try{
await new Promise((res,rej)=>{let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});
worker=await Tesseract.createWorker('eng');
await worker.setParameters({tessedit_char_whitelist:'0123456789.',tessedit_pageseg_mode:'7'});
}catch(e){document.getElementById('qfBody').innerHTML='OCR লোড হয়নি, নেট চেক করো';}
}
initOCR();
function cropPrice(){
let c=document.querySelector('canvas');if(!c)return null;
let ctx=c.getContext('2d');let img;
try{img=ctx.getImageData(0,0,c.width,c.height);}catch(e){return null;}
let d=img.data,minX=c.width,maxX=0,minY=c.height,maxY=0,found=false;
for(let y=0;y<c.height;y+=2){for(let x=Math.floor(c.width*0.6);x<c.width;x+=2){
let i=(y*c.width+x)*4,r=d[i],g=d[i+1],b=d[i+2];
if(b>180&&g>100&&r<90){found=true;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}
}}
if(!found||maxX-minX<30||maxY-minY<8)return null;
let pad=6,sx=Math.max(0,minX-pad),sy=Math.max(0,minY-pad),sw=Math.min(c.width-sx,(maxX-minX)+pad*2),sh=Math.min(c.height-sy,(maxY-minY)+pad*2);
let out=document.createElement('canvas');out.width=sw*3;out.height=sh*3;
let o=out.getContext('2d');o.fillStyle='#fff';o.fillRect(0,0,out.width,out.height);
o.drawImage(c,sx,sy,sw,sh,0,0,out.width,out.height);
let im=o.getImageData(0,0,out.width,out.height),dd=im.data;
for(let i=0;i<dd.length;i+=4){let bright=(dd[i]+dd[i+1]+dd[i+2])/3;let v=bright>170?0:255;dd[i]=dd[i+1]=dd[i+2]=v;}
o.putImageData(im,0,0);return out;
}
async function tick(){
let t=document.body.textContent||'';
let pair=(t.match(/[A-Z]{3}\/[A-Z]{3}(?: \(OTC\))?/)||['?'])[0];
let pay=+(t.match(/\b(8\d|9\d|100)%/)||[0,0])[1];
let fractal=/FRACTAL/i.test(t);
let price=null;
if(worker&&!busy){busy=true;
try{let crop=cropPrice();
if(crop){let r=await worker.recognize(crop);let m=(r.data.text||'').replace(/[^0-9.]/g,'').match(/\d+\.\d+/);if(m)price=parseFloat(m[0]);}
}catch(e){}
busy=false;}
let body=document.getElementById('qfBody'),sig=document.getElementById('qfSig');
if(!price){body.innerHTML='Pair: <b>'+pair+'</b><br>Payout: <b>'+pay+'%</b><br>দাম পড়ছি...';return;}
hist.push(price);if(hist.length>8)hist.shift();
let step=price>500?2:price>50?0.1:price>5?0.01:0.001;
let round=Math.round(price/step)*step;
let dec=step<0.01?5:step<1?3:2;
let diff=price-round,near=Math.abs(diff)<=step*0.15;
let prev=hist.length>2?hist[hist.length-3]:price;
let signal='WAIT',bg='#333';
if(near&&pay>=90&&fractal){
if(diff<0&&price<prev){signal='SELL ⬇️';bg='#c0392b';}
else if(diff>0&&price>prev){signal='BUY ⬆️';bg='#1e8449';}
}
body.innerHTML='Pair: <b>'+pair+'</b><br>Payout: <b>'+pay+'%</b> '+(pay>=90?'✅':'❌')+'<br>FRACTAL: <b>'+(fractal?'আছে ✅':'নাই ❌')+'</b><br>দাম: <b>'+price.toFixed(dec)+'</b><br>Round: <b>'+round.toFixed(dec)+'</b><br>দাম: <b>'+(diff>0?'উপরে ⬆️':diff<0?'নিচে ⬇️':'গায়ে')+'</b><br>দূরত্ব: <b>'+Math.abs(diff).toFixed(dec)+'</b> '+(near?'✅ কাছে':'❌ দূরে');
sig.textContent=signal;sig.style.background=bg;
}
setInterval(tick,3000);tick();
})();
