(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var box=document.createElement('div');
box.id='myVipScanner';
box.style.cssText='position:fixed;top:90px;left:10px;z-index:999999;background:#061a3a;color:#fff;padding:12px;border-radius:14px;font-family:Arial;width:240px;border:1px solid #33ccff';
box.innerHTML='<b>VIP PRO 💲</b> <span id="msClose" style="float:right;cursor:pointer">✕</span><div id="msBody" style="margin-top:8px;line-height:1.6;font-size:13px">Fractal টেস্ট চলছে...</div>';
document.body.appendChild(box);
document.getElementById('msClose').onclick=function(){box.remove();};
var body=document.getElementById('msBody');
try{
var canvases=[].slice.call(document.querySelectorAll('canvas'));
var info=canvases.map(function(c){return c.width+'x'+c.height;}).join(', ');
var big=canvases.sort(function(a,b){return b.width*b.height-a.width*a.height;})[0];
if(!big){body.innerHTML='Canvas পাইনি।';return;}
var ctx=big.getContext('2d');
var img=ctx.getImageData(0,0,big.width,big.height);
var d=img.data,red=0,green=0;
for(var i=0;i<d.length;i+=16){
var r=d[i],g=d[i+1],b=d[i+2];
if(r>180&&g<110&&b<110)red++;
if(g>150&&r<120&&b<140)green++;
}
body.innerHTML='Canvas: '+info+'<br>বড়টা: '+big.width+'x'+big.height+'<br><span style="color:#f66">লাল পিক্সেল: '+red+'</span><br><span style="color:#6f9">সবুজ পিক্সেল: '+green+'</span><br>ছবি পড়া যাচ্ছে ✅';
}catch(e){
body.innerHTML='ছবি পড়া যাচ্ছে না ❌<br><span style="font-size:11px">'+e.message+'</span>';
}
})();
