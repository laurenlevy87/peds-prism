/* Illustration plates: data-driven textbook panels (raster base + animated SVG overlay + pins).
   Data: /fig/plates/<sys>.json = {images:{key:{src,w,h,alt}}, figs:{figId:{name,sum,views:[...],pearls}}}
   View: {id,label,img,look,badge,layers:[],pins:[{n,at:[x,y],t,after}],legend:[html],info:html,steps:[{t,d,hl}],review:1} */
(function(){const PA=window.PrismArt,esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const C={air:'#4fa9c4',mucus:'#c9a227',inflam:'#d9534f',blood:'#c0392b',blue:'#4a6fd8',green:'#3f9d6b',amber:'#d98c1f',white:'#ffffff',dark:'#2b2b3d',pus:'#d8c25a'};
const col=c=>C[c]||c||C.dark;
const A=(o)=>(o.anim?' class="'+o.anim+'"':'')+(o.id?' data-v="'+o.id+'"':'');
function layer(o,im){switch(o.k){
 case 'v':return PA.vs({d:o.d,w:o.w||14,col:col(o.col||'air'),arrow:o.arrow!==false,rev:o.rev,gone:o.gone,id:o.id||''});
 case 'b':return '<path'+(o.anim||o.id?A(o).replace('class="','class="chm '):' class="chm"')+(o.id&&!o.anim?'':'')+' d="'+o.d+'" fill="'+col(o.col)+'" fill-opacity="'+(o.op==null?.55:o.op)+'" stroke="'+col(o.st||o.col)+'" stroke-opacity=".8" stroke-width="'+(o.sw||3)+'"'+(o.dash?' stroke-dasharray="'+o.dash+'"':'')+'/>';
 case 'c':return '<circle'+A(o)+' cx="'+o.x+'" cy="'+o.y+'" r="'+o.r+'" fill="'+col(o.col)+'" fill-opacity="'+(o.op==null?.6:o.op)+'"'+(o.st?' stroke="'+col(o.st)+'" stroke-width="'+(o.sw||3)+'"':'')+'/>';
 case 'e':return '<ellipse'+A(o)+' cx="'+o.x+'" cy="'+o.y+'" rx="'+o.rx+'" ry="'+o.ry+'" fill="'+col(o.col)+'" fill-opacity="'+(o.op==null?.5:o.op)+'"'+(o.rot?' transform="rotate('+o.rot+' '+o.x+' '+o.y+')"':'')+(o.st?' stroke="'+col(o.st)+'" stroke-width="'+(o.sw||3)+'"':'')+'/>';
 case 'r':return '<circle class="ping" cx="'+o.x+'" cy="'+o.y+'" r="'+o.r+'" stroke="'+col(o.col||'inflam')+'" stroke-width="'+(o.sw||6)+'" style="animation-delay:'+(o.dl||0)+'s"/>';
 case 'l':return '<path'+A(o)+' d="'+o.d+'" fill="none" stroke="'+col(o.col)+'" stroke-width="'+(o.w||6)+'" stroke-linecap="round"'+(o.dash?' stroke-dasharray="'+o.dash+'"':'')+'/>';
 case 't':return '<text class="tag" x="'+o.x+'" y="'+o.y+'" font-size="'+(o.size||34)+'"'+(o.a?' text-anchor="'+o.a+'"':'')+'>'+esc(o.t)+'</text>';
 case 'p':return '<g transform="translate('+o.x+','+o.y+') scale('+(o.sc||2.2)+') translate('+(-o.x)+','+(-o.y)+')">'+PA.pill(o.x,o.y,o.t)+'</g>';
 case 'veil':return '<rect class="veil" x="0" y="0" width="'+im.w+'" height="'+im.h+'" fill-opacity="'+(o.op||.35)+'"/>';
 case 'raw':return o.svg}
 return ''}
const view=(v,M,figId)=>{const im=M.images[v.img];const R=Math.round(im.w*.041);
 const pins=PA.layoutPins((v.pins||[]).map(p=>({n:p.n,px:p.at[0],py:p.at[1],t:p.t,after:p.after||''})),im.w,im.h,R,R*2.45).map(p=>({n:p.n,px:p.px,py:p.py,bx:p.bx,by:p.by,t:(t=>()=>t)(p.t),after:p.after||''}));
 const badge=v.review?'<span class="art-bdg gr">Schematic overlay · clinician review pending</span>':'';
 return {id:v.id,label:v.label,img:{src:im.src,w:im.w,h:im.h,alt:v.alt||im.alt},vb:'0 0 '+im.w+' '+im.h,pin:true,fs:Math.round(im.w*.033),alt:v.alt||im.alt,look:v.look,badge:()=>badge+(v.badge||''),
  draw:()=>(v.layers||[]).map(o=>layer(o,im)).join(''),parts:pins,legend:()=>(v.legend||[]).map(s=>'<span>'+s+'</span>').join(''),info:v.info?()=>'<div class="art-ab"><dl class="art-dl">'+v.info+'</dl></div>':null,
  steps:v.steps,hint:'Tap a numbered pin for what it is and why it matters.'}};
PA.plates=function(figId,M){const F=M.figs[figId];if(!F)return null;const id=figId+'_ill';
 PA.fig({id,ico:'🖼️',name:F.name,sum:F.sum,views:F.views.map(v=>view(v,M,figId)),pearls:F.pearls});return id};
})();
