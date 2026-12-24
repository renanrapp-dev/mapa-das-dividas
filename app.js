(function(){
'use strict';
/* ====================== Constantes ====================== */
var KEY='mapa-dividas-v1', UIKEY='mapa-dividas-ui-v2', SELIC=13.75;
var TIPOS=['Cartão de crédito','Cheque especial','Empréstimo','Financiamento','Conta de consumo','Loja / crediário','Outro'];
var TIPOS_ATIVO=['Conta corrente','Poupança','Renda fixa','Renda variável','Previdência','Bens (imóvel, veículo)','Outro'];
var CATS_D=[['Moradia','nec'],['Mercado','nec'],['Transporte','nec'],['Saúde','nec'],['Educação','nec'],['Restaurantes e delivery','flex'],['Lazer','flex'],['Assinaturas','flex'],['Compras','flex'],['Outros','flex']];
var CATS_R=['Salário','Renda extra','Outros'];
var PERFIS=['conservador','moderado','arrojado'];
var ICON={'Moradia':'house','Mercado':'cart','Transporte':'car','Saúde':'heart','Educação':'book','Restaurantes e delivery':'fork','Lazer':'ticket','Assinaturas':'repeat','Compras':'bag','Outros':'dots','Salário':'cash','Renda extra':'spark'};
var SHORT={'Restaurantes e delivery':'Comida','Assinaturas':'Assin.'};
var KNOWN=['renda','extra','rendaExemplo','extraExemplo','debts','tx','metas','reserva','aporte','exemploInv','reservaMeses','taxa','inicial','anos','perfil','corte','ativos','orcamento','orcExemplo','log','hist','estrategia','verba','agora','planoModo','quitadas','updatedAt','taxaBruta','ultimoBackup'];
var WD=['dom','seg','ter','qua','qui','sex','sáb'], MS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
var C=window.MapaCore;

/* ====================== Utilitários ====================== */
function qs(s,r){return (r||document).querySelector(s)}
function qsa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(){return Math.random().toString(36).slice(2,9)}
function sum(a,f){return a.reduce(function(t,x){return t+f(x)},0)}
function pad(n){return (n<10?'0':'')+n}
function num(v,d){var n=Number(v);return isFinite(n)?n:d}
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
function cts(x){return Math.round((Number(x)||0)*100)}
function curYM(){var n=new Date();return n.getFullYear()+'-'+pad(n.getMonth()+1)}
function isYM(s){return typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s)}
function addMonths(ym,k){var p=ym.split('-'),d=new Date(+p[0],+p[1]-1+k,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function ymLabel(ym){var p=ym.split('-');return cap(new Date(+p[0],+p[1]-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}
function monthLabel(m){var n=new Date();return cap(new Date(n.getFullYear(),n.getMonth()+m,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}
function fmtYM(ym){var p=ym.split('-');return p[1]+'/'+p[0]}
function daysInMonth(y,m){return new Date(y,m+1,0).getDate()}
function fmtDur(m){var y=Math.floor(m/12),r=m%12,p=[];if(y)p.push(y+(y>1?' anos':' ano'));if(r)p.push(r+(r>1?' meses':' mês'));return p.length?p.join(' e '):'menos de 1 mês'}
var RX_D=/^\d{4}-\d{2}-\d{2}$/, RX_YM=/^\d{4}-(0[1-9]|1[0-2])$/;
function pDate(s){if(!RX_D.test(String(s||'')))return null;var p=s.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);return(d.getMonth()===+p[1]-1&&d.getDate()===+p[2])?d:null}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function fmtD(d){return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()}
function today0(now){return new Date(now.getFullYear(),now.getMonth(),now.getDate())}
function dayDiff(a,b){return Math.round((a-b)/864e5)}
function addMonthClamp(y,m,day,k){var t=new Date(y,m+k,1),last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return new Date(t.getFullYear(),t.getMonth(),Math.min(day,last))}
function ymPlus(ym,k){return addMonths(ym,k)}
function mesesDesde(ym,now){if(!RX_YM.test(String(ym||'')))return null;var p=ym.split('-');return Math.max(0,now.getFullYear()*12+now.getMonth()-((+p[0])*12+(+p[1])-1))}
function parseMoney(s){s=String(s==null?'':s).trim().replace(/[R$\s]/g,'');if(!s)return NaN;if(s.indexOf(',')>=0)s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');var v=Number(s);return(isFinite(v)&&v>=0)?Math.round(v*100):NaN}
function toInput(c){return c>0?(c/100).toFixed(2).replace('.',','):''}
var nf=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
var pf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
function M(c){return prefs.hide?'R$ ••••':nf.format(c/100)}
function ic(n,c){return '<svg class="ic '+(c||'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>'}
function pill(k,i,t){return '<span class="pill '+k+'">'+(i?ic(i,'sm'):'')+esc(t)+'</span>'}
function haptic(){try{if(navigator.vibrate)navigator.vibrate(12)}catch(e){}}
function reduced(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}

/* ====================== Estado ====================== */
var prefs={tema:'auto',hide:false,pin:null,notif:false,notifDia:'',diariasAuto:false};
try{var pp=JSON.parse(localStorage.getItem(UIKEY)||'null');if(pp){prefs.tema=['auto','claro','escuro'].indexOf(pp.tema)>=0?pp.tema:'auto';prefs.hide=!!pp.hide;if(pp.pin&&pp.pin.salt&&pp.pin.hash)prefs.pin={salt:String(pp.pin.salt),hash:String(pp.pin.hash)};prefs.notif=!!pp.notif;prefs.notifDia=String(pp.notifDia||'');prefs.diariasAuto=!!pp.diariasAuto}}catch(e){}
function savePrefs(){try{localStorage.setItem(UIKEY,JSON.stringify(prefs))}catch(e){}}

function seedTx(){var m=curYM();function t(tipo,desc,valor,cat,rec){return{id:uid(),tipo:tipo,desc:desc,valor:valor,cat:cat,mes:m,dia:0,rec:!!rec,exemplo:true}}
  return[t('despesa','Aluguel e condomínio',700,'Moradia',true),t('despesa','Luz, água e internet',180,'Moradia',true),t('despesa','Mercado',450,'Mercado',false),t('despesa','Combustível e transporte',180,'Transporte',false),t('despesa','Farmácia',60,'Saúde',false),t('despesa','Delivery e restaurantes',150,'Restaurantes e delivery',false),t('despesa','Cinema e saídas',80,'Lazer',false),t('despesa','Streaming',55.9,'Assinaturas',true),t('despesa','Música',21.9,'Assinaturas',true),t('despesa','Roupas',100,'Compras',false),t('despesa','Gastos diversos',90,'Outros',false)]}
function seedMetas(){return[{id:uid(),nome:'Notebook novo (exemplo)',alvo:4000,guardado:500,mes:addMonths(curYM(),18),exemplo:true}]}
function seedAtivos(){return[{id:uid(),nome:'Conta corrente (exemplo)',tipo:'Conta corrente',valor:450,exemplo:true},{id:uid(),nome:'Tesouro Selic (exemplo)',tipo:'Renda fixa',valor:350,exemplo:true}]}
function seedOrc(){return{'Restaurantes e delivery':150,'Lazer':100,'Compras':100}}

function cleanDebt(d){
  d=d||{};var situ=d.situ==='atraso'?'atraso':'dia';
  var venc=(typeof d.venc==='string'&&pDate(d.venc))?d.venc:'';
  var dia=venc?+venc.slice(8,10):Math.round(num(d.dia,1));
  var rest=(d.restantes===null||d.restantes===undefined||d.restantes==='')?null:Math.max(0,Math.round(num(d.restantes,0)));
  return{id:String(d.id||uid()).slice(0,20),nome:String(d.nome||'Dívida').slice(0,60),tipo:TIPOS.indexOf(d.tipo)>=0?d.tipo:'Outro',situ:situ,
    saldo:Math.max(0,num(d.saldo,0)),orig:Math.max(0,num(d.orig,0)),quit:Math.max(0,num(d.quit,0)),
    parcela:situ==='atraso'?Math.max(0,num(d.parcela,0)):Math.max(0.01,num(d.parcela,0.01)),
    juros:situ==='atraso'?0:Math.max(0,num(d.juros,0)),dia:Math.min(31,Math.max(1,dia)),restantes:situ==='atraso'?null:rest,
    venc:venc,desde:(typeof d.desde==='string'&&RX_YM.test(d.desde))?d.desde:'',
    neg:(d.neg===undefined||d.neg===null)?situ==='atraso':!!d.neg,exemplo:!!d.exemplo,
    jurosAtraso:situ==='atraso'?Math.max(0,num(d.jurosAtraso,0)):0,acordo:situ==='atraso'?C.cleanAcordo(d.acordo):null}}
function cleanPg(o){var out={};if(o&&typeof o==='object')Object.keys(o).filter(isYM).slice(-60).forEach(function(k){if(o[k]===true||o[k]===false)out[k]=o[k]});return out}
function cleanOrc(o){var out={};if(!o||typeof o!=='object')return out;CATS_D.forEach(function(k){var v=num(o[k[0]],0);if(v>0)out[k[0]]=Math.min(v,1e9)});return out}
function cleanHist(h){var out={};if(!h||typeof h!=='object')return out;Object.keys(h).filter(isYM).sort().slice(-36).forEach(function(k){var e=h[k]||{};out[k]={a:num(e.a,0),d:num(e.d,0),pl:num(e.pl,0)}});return out}
function sanitize(s){
  if(!s||!Array.isArray(s.debts))throw new Error('formato');
  var inEx=!!s.rendaExemplo||s.debts.some(function(d){return d&&d.exemplo});
  var txIn=Array.isArray(s.tx)?s.tx:(inEx?seedTx():[]);
  var metasIn=Array.isArray(s.metas)?s.metas:(inEx?seedMetas():[]);
  var ativosIn=Array.isArray(s.ativos)?s.ativos:(inEx?seedAtivos():[]);
  var orcMissing=(s.orcamento===undefined||s.orcamento===null);
  function has(k){return s[k]!==undefined&&s[k]!==null}
  var out={
    renda:Math.max(0,num(s.renda,0)),extra:Math.max(0,num(s.extra,0)),rendaExemplo:!!s.rendaExemplo,extraExemplo:!!s.extraExemplo,
    debts:s.debts.map(cleanDebt),
    tx:txIn.map(function(t){var tipo=t.tipo==='receita'?'receita':'despesa';var names=tipo==='receita'?CATS_R:CATS_D.map(function(c){return c[0]});
      return{id:String(t.id||uid()).slice(0,20),tipo:tipo,desc:String(t.desc||'Sem descrição').slice(0,60),valor:Math.max(0,num(t.valor,0)),
        cat:names.indexOf(t.cat)>=0?t.cat:'Outros',mes:isYM(t.mes)?t.mes:curYM(),dia:clamp(Math.round(num(t.dia,0)),0,31),rec:!!t.rec,meses:t.rec?clamp(Math.round(num(t.meses,0)),0,120):0,dv:t.dv?String(t.dv).slice(0,80):'',pg:cleanPg(t.pg),exemplo:!!t.exemplo}}),
    metas:metasIn.map(function(m){return{id:String(m.id||uid()).slice(0,20),nome:String(m.nome||'Meta').slice(0,60),alvo:Math.max(0,num(m.alvo,0)),guardado:Math.max(0,num(m.guardado,0)),mes:isYM(m.mes)?m.mes:addMonths(curYM(),12),exemplo:!!m.exemplo}}),
    reserva:has('reserva')?Math.max(0,num(s.reserva,0)):(inEx?800:0),aporte:has('aporte')?Math.max(0,num(s.aporte,0)):(inEx?300:0),
    exemploInv:has('exemploInv')?!!s.exemploInv:inEx,reservaMeses:[3,6,12].indexOf(Number(s.reservaMeses))>=0?Number(s.reservaMeses):6,
    taxa:has('taxa')?clamp(num(s.taxa,11),0,50):11,inicial:Math.max(0,num(s.inicial,0)),anos:has('anos')?clamp(Math.round(num(s.anos,10)),1,40):10,
    perfil:PERFIS.indexOf(s.perfil)>=0?s.perfil:'moderado',corte:has('corte')?clamp(Math.round(num(s.corte,20)),0,50):20,
    ativos:ativosIn.map(function(a){return{id:String(a.id||uid()).slice(0,20),nome:String(a.nome||'Item').slice(0,60),tipo:TIPOS_ATIVO.indexOf(a.tipo)>=0?a.tipo:'Outro',valor:Math.max(0,num(a.valor,0)),exemplo:!!a.exemplo}}),
    orcamento:orcMissing?(inEx?seedOrc():{}):cleanOrc(s.orcamento),orcExemplo:has('orcExemplo')?!!s.orcExemplo:(orcMissing?inEx:false),
    log:Array.isArray(s.log)?s.log.slice(0,100).map(function(l){return{t:Math.max(0,num(l&&l.t,0)),x:String((l&&l.x)||'').slice(0,160)}}):[],
    hist:cleanHist(s.hist),estrategia:['bola','desconto','avalanche'].indexOf(s.estrategia)>=0?s.estrategia:'bola',verba:Math.max(0,num(s.verba,0)),agora:Math.max(0,num(s.agora,0)),
    planoModo:['rec','menor','desc'].indexOf(s.planoModo)>=0?s.planoModo:'rec',
    quitadas:Array.isArray(s.quitadas)?s.quitadas.slice(0,50).map(function(q){q=q||{};var chk=q.chk||{};return{n:String(q.n||'Dívida').slice(0,60),p:Math.max(0,num(q.p,0)),e:Math.max(0,num(q.e,0)),t:Math.max(0,num(q.t,0)),chk:{baixa:Math.max(0,num(chk.baixa,0)),cpf:Math.max(0,num(chk.cpf,0)),limpo:Math.max(0,num(chk.limpo,0))}}}):[],
    updatedAt:Math.max(0,num(s.updatedAt,0)),ultimoBackup:Math.max(0,num(s.ultimoBackup,0)),taxaBruta:has('taxaBruta')?clamp(num(s.taxaBruta,SELIC),0,60):(has('taxa')&&num(s.taxa,0)>0&&num(s.taxa,0)!==11?clamp(num(s.taxa,SELIC),0,60):SELIC)};
  out.taxa=out.taxaBruta;
  Object.keys(s).forEach(function(k){if(KNOWN.indexOf(k)<0&&typeof s[k]!=='function')out[k]=s[k]});
  return out;
}
var state=load();
function load(){
  var raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
  if(raw){
    try{var s=sanitize(JSON.parse(raw));
      try{if(!localStorage.getItem(KEY+'-antes-v2'))localStorage.setItem(KEY+'-antes-v2',raw)}catch(e){}
      return s}
    catch(e){try{localStorage.setItem(KEY+'-corrompido',raw)}catch(e2){}}
  }
  return sanitize({debts:[]});
}
function snapshotHist(){
  var a=state.reserva+sum(state.ativos,function(x){return x.valor}),d=sum(state.debts,function(x){return x.saldo});
  state.hist[curYM()]={a:Math.round(a*100)/100,d:Math.round(d*100)/100,pl:Math.round((a-d)*100)/100};
  var ks=Object.keys(state.hist).sort();while(ks.length>36){delete state.hist[ks.shift()]}
}
function save(){snapshotHist();state.updatedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){toast('Não consegui salvar: o espaço do navegador acabou. Exporte um backup agora.')}}
function mutate(msg,fn){
  var prev=JSON.stringify(state);fn();save();closeSheet(true);renderAll(false);haptic();
  toast(msg,function(){state=sanitize(JSON.parse(prev));save();renderAll(false)});
}

/* ====================== Cálculos (centavos) ====================== */
function atrasoDebts(){return state.debts.filter(function(d){return d.situ==='atraso'})}
function diaDebts(){return state.debts.filter(function(d){return d.situ!=='atraso'})}
var payoffC=C.payoffC,econC=C.econC,mDiff=C.mDiff,nextDueD=C.nextDueD,cadastroInfo=C.cadastroInfo,simulaRF=C.simulaRF;
function txOf(ym){return C.txOf(state,ym)}
function ctx(ym){return C.ctxCalc(state,ym)}
function monthlyRate(aa){return C.monthlyRate(aa)}
function cheapDebts(){var tm=C.monthlyRate(state.taxaBruta)*100;return diaDebts().filter(function(d){return d.juros>tm})}
function ordemAtraso(ds,now){return C.ordemAtraso(ds,now,state.estrategia)}
function planoAtraso(ds,verbaC,agoraC,now){return C.planoAtraso(ds,verbaC,agoraC,now,state.estrategia)}
function verbaPara(ds,agoraC,n,now){return C.verbaPara(ds,agoraC,n,now,state.estrategia)}
function custoMensal(){var c=ctx(curYM());return c.desp+c.parc}

/* ====================== UI base ====================== */
var ui={rcbSel:{},q:'',catF:null,tab:'inicio',sub:'lista',ym:curYM(),anim:false,txLimit:25,atAll:false,diAll:false,idAll:false,inv:null,pulse:false,tx:null,imp:null,noClick:0,undo:null,toastT:null};
var shown={};
function toast(msg,undo){
  var t=qs('#toast');ui.undo=undo||null;
  t.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button data-a="undo">Desfazer</button>':'');
  t.hidden=false;clearTimeout(ui.toastT);ui.toastT=setTimeout(function(){t.hidden=true;ui.undo=null},undo?6000:3000);
}
var sh=null;
function openSheet(title,body){
  closeSheet(true);
  try{if(!ui.sheetHist){history.pushState({sheet:1},'');ui.sheetHist=true}}catch(e){}
  var w=document.createElement('div');
  w.innerHTML='<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="grab"></div><div class="sheet-h"><h2>'+esc(title)+'</h2><button class="icon-btn" data-a="close" aria-label="Fechar">'+ic('close')+'</button></div><div class="sheet-b" id="sheet-b">'+body+'</div></div>';
  document.body.appendChild(w);document.body.classList.add('lock');sh=w;sheetDrag(w);
  requestAnimationFrame(function(){requestAnimationFrame(function(){w.classList.add('on')})});
}
function setSheet(body){var b=qs('#sheet-b');if(b)b.innerHTML=body}
function closeSheet(imm){
  if(!sh)return;var el=sh;sh=null;document.body.classList.remove('lock');ui.tx=null;
  if(ui.sheetHist&&!ui.popClose){ui.sheetHist=false;try{history.back()}catch(e){}}
  if(imm||reduced()){el.remove();return}
  el.classList.remove('on');setTimeout(function(){el.remove()},230);
}
function applyTheme(){
  var r=document.documentElement;
  if(prefs.tema==='claro')r.setAttribute('data-theme','light');else if(prefs.tema==='escuro')r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');
  var dark=prefs.tema==='escuro'||(prefs.tema==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  qs('#tc').setAttribute('content',dark?'#0A0F1E':'#F5F7FB');
}
function fill(p,cls){p=clamp(p,0,100);return '<i class="fill '+(cls||'')+'" '+(ui.anim?'style="width:0" data-w="'+p.toFixed(1)+'"':'style="width:'+p.toFixed(1)+'%"')+'></i>'}
function cu(c,k,cls){return '<span class="'+(cls||'big')+' cu" data-c="'+c+'" data-k="'+k+'">'+M(c)+'</span>'}
function barCls(p){return p>=100?'bad':(p>=80?'warn':'')}
function empty(title,text,btn,act){return '<div class="empty"><b>'+esc(title)+'</b><p>'+esc(text)+'</p>'+(btn?'<button class="btn primary" data-a="'+act+'">'+esc(btn)+'</button>':'')+'</div>'}
function topbar(title,extra){
  return '<div class="top"><h1>'+esc(title)+'</h1><div class="tools">'+(extra||'')+'<button class="icon-btn" data-a="eye" aria-label="'+(prefs.hide?'Mostrar valores':'Ocultar valores')+'">'+ic(prefs.hide?'eyeoff':'eye')+'</button></div></div>';
}

/* ====================== Integração com o Diárias ====================== */
function diariasGroups(){
  try{
    var raw=localStorage.getItem('diarias.v1');if(!raw)return null;
    var d=JSON.parse(raw);if(!d||!Array.isArray(d.entries))return null;
    var cos={};(d.companies||[]).forEach(function(c){cos[c.id]=c});
    var groups={};
    d.entries.forEach(function(e){
      if(!e.payDate)return;
      var k=e.companyId+'|'+e.payDate;
      var tot=(e.base||0)+(e.avulso||0)+(e.lines||[]).reduce(function(sum,l){
        var v=(l.value||0)*(l.kind==='unit'?(l.qty||0):1);
        return sum+(l.kind==='discount'?-v:v)},0);
      if(!groups[k])groups[k]={key:k,companyId:e.companyId,name:cos[e.companyId]?cos[e.companyId].name:'Empresa',color:cos[e.companyId]?cos[e.companyId].color:'#888',payDate:e.payDate,total:0,days:0};
      groups[k].total+=tot;groups[k].days++;
    });
    var hoje=iso(new Date());
    if(!ui.diariasRepaired){
      ui.diariasRepaired=true;
      var seen={},changed=false;
      state.tx=state.tx.filter(function(t){
        if(!t.dv||t.dv.indexOf('diarias:')!==0)return true;
        var gk=Object.keys(groups).filter(function(k){
          var g=groups[k];
          return ('diarias:'+k).indexOf(t.dv)===0&&t.mes===g.payDate.slice(0,7)&&t.dia===+g.payDate.slice(8,10)})[0];
        if(!gk)return true;
        if(seen[gk]){changed=true;return false}
        seen[gk]=1;
        if(t.dv!=='diarias:'+gk){t.dv='diarias:'+gk;changed=true}
        return true});
      if(changed)save();
    }
    return Object.keys(groups).map(function(k){var g=groups[k];
      g.confirmed=!!(d.confirmed&&d.confirmed[k]===g.total);
      g.imported=state.tx.filter(function(t){return t.dv==='diarias:'+k})[0]||null;
      g.changed=!!(g.imported&&cts(g.imported.valor)!==g.total);
      return g}).filter(function(g){return g.total>0&&(!g.confirmed||g.imported)})
      .sort(function(a,b){return a.payDate<b.payDate?-1:1})
      .filter(function(g){return g.payDate>=addMonths(curYM(),-1)+'-01'});
  }catch(e){return null}
}
function diariasHTML(){
  var gs=diariasGroups();if(!gs||!gs.length)return '';
  if(prefs.diariasAuto){
    var pendAuto=gs.filter(function(g){return !g.imported||g.changed});
    if(pendAuto.length&&!ui.diariasSyncing){
      ui.diariasSyncing=true;
      setTimeout(function(){ui.diariasSyncing=false;
        var keys=(diariasGroups()||[]).filter(function(g){return !g.imported||g.changed}).map(function(g){return g.key});
        if(keys.length)importDiarias(keys)},60);
    }
  }
  var pend=gs.filter(function(g){return !g.imported||g.changed});
  var show=gs.slice(0,3);
  return '<section class="card"><div class="row"><h2>Vindo do Diárias</h2><a class="btn sm soft" href="../minha-quinzena/" style="text-decoration:none">Abrir Diárias</a></div>'+
   '<p class="xs muted">Pagamentos das suas diárias, direto do outro app. Importe como receita sem digitar nada.</p>'+
   show.map(function(g){
     var when=g.payDate<iso(new Date())?'venceu '+fmtD(pDate(g.payDate)):'recebe '+fmtD(pDate(g.payDate));
     return '<div class="row" style="gap:10px;padding:8px 0"><i style="width:12px;height:12px;border-radius:50%;flex:none;background:'+esc(g.color)+'"></i>'+
      '<div style="flex:1;min-width:0"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(g.name)+'</b><div class="xs muted">'+g.days+(g.days>1?' dias':' dia')+' · '+when+(g.confirmed?' · recebido lá':'')+'</div></div>'+
      '<b class="num" style="white-space:nowrap">'+M(g.total)+'</b>'+
      (g.imported&&!g.changed?pill('ok','check','importado'):'<button class="btn sm soft" data-a="diarias-imp" data-v="'+esc(g.key)+'">'+(g.changed?'Atualizar':'Importar')+'</button>')+'</div>'}).join('')+
   (pend.length>1&&!prefs.diariasAuto?'<button class="btn primary block" data-a="diarias-imp-all">Importar todos ('+pend.length+')</button>':'')+
   '<label class="check" style="border-top:1px solid var(--line);padding-top:10px"><input type="checkbox" data-f="diarias-auto"'+(prefs.diariasAuto?' checked':'')+'> Importar automaticamente ao abrir o app</label></section>';
}
function importDiarias(keys){
  var gs=(diariasGroups()||[]).filter(function(g){return keys.indexOf(g.key)>=0});
  if(!gs.length)return;
  mutate(gs.length===1?'Receita importada do Diárias':gs.length+' receitas importadas do Diárias',function(){
    gs.forEach(function(g){
      var ex=state.tx.filter(function(t){return t.dv==='diarias:'+g.key})[0];
      var rec={id:ex?ex.id:uid(),tipo:'receita',desc:('Diárias · '+g.name).slice(0,60),valor:g.total/100,cat:'Renda extra',
        mes:g.payDate.slice(0,7),dia:+g.payDate.slice(8,10),rec:false,meses:0,dv:'diarias:'+g.key,exemplo:false,pg:ex?ex.pg:{}};
      if(ex)state.tx=state.tx.map(function(t){return t.id===ex.id?rec:t});else state.tx.push(rec);
    });
  });
}

/* ====================== Início ====================== */
function viewInicio(){
  var c=ctx(curYM()),now=new Date(),dim=daysInMonth(now.getFullYear(),now.getMonth()),left=dim-now.getDate()+1;
  var gasto=c.desp+c.parc,pct=c.ent>0?gasto/c.ent*100:0,hero='';
  var nada=c.ent<=0&&!c.des.length&&!state.debts.length;
  if(c.ent<=0){
    hero='<section class="card hero'+(ui.pulse?' pulse':'')+'"><div class="eyebrow">Sobra do mês</div>'+cu(0,'sobra')+
      '<p>Informe sua renda para ver quanto sobra e quanto você pode gastar por dia.</p></section>';
  } else {
    var neg=c.sobra<0,perDay=Math.max(0,Math.floor(c.sobra/left));
    hero='<section class="card hero'+(ui.pulse?' pulse':'')+'"><div class="eyebrow">'+(neg?'Falta no mês':'Sobra do mês')+'</div>'+cu(Math.abs(c.sobra),'sobra')+
      '<div class="bar" role="img" aria-label="'+Math.round(pct)+'% da renda já usada">'+fill(pct,barCls(pct))+'</div>'+
      '<div class="row small"><span>'+Math.round(pct)+'% usado</span><span class="num">de '+M(c.ent)+'</span></div>'+
      '<p>'+(neg?'O mês passou do previsto. Veja onde dá para ajustar.':'Você pode gastar <b class="num">'+M(perDay)+'</b> por dia até o fim do mês.')+'</p>'+(c.base>0&&c.entL>0?'<p class="xs" style="opacity:.85">Renda do mês: base '+M(c.base)+' + receitas lançadas '+M(c.entL)+'.</p>':'')+'</section>';
  }
  /* próximo passo */
  var at=atrasoDebts(),cheap=cheapDebts(),meta=custoMensal()*state.reservaMeses,reservaC=cts(state.reserva),np;
  if(nada){np={t:'Comece pela renda',r:'Com ela o app calcula quanto sobra e quanto dá para gastar por dia.',b:'Informar renda',a:'renda'}}
  else if(c.ent>0&&c.sobra<0){np={t:'Ajuste o mês',r:'Faltam '+M(-c.sobra)+' para fechar as contas deste mês.',b:'Onde cortar',a:'cut'}}
  else if(at.length){
    var pl=planoAtraso(at,cts(state.verba),cts(state.agora),new Date());
    if(state.verba+state.agora<=0)np={t:'Monte o plano para limpar o nome',r:'Você tem '+at.length+(at.length===1?' dívida em atraso.':' dívidas em atraso.'),b:'Montar plano',a:'plano'};
    else{var f=pl.ordem[0];np={t:'Pague primeiro: '+f.d.nome,r:M(f.cost)+(f.econ>0?' e você economiza '+M(f.econ)+'.':'.'),b:'Ver plano',a:'plano'}}
  }
  else if(cheap.length){var top=cheap.slice().sort(function(a,b){return b.juros-a.juros})[0];np={t:'Ataque o juro mais caro',r:top.nome+' cobra '+pf.format(top.juros)+'% ao mês, mais do que a renda fixa rende.',b:'Ver dívidas',a:'dividas'}}
  else if(meta>0&&reservaC<meta){np={t:'Monte a reserva de emergência',r:'Faltam '+M(meta-reservaC)+' para a meta de '+state.reservaMeses+' meses de gastos.',b:'Ver caminho',a:'investir'}}
  else{np={t:'Hora de fazer o dinheiro render',r:'Dívidas sob controle e reserva em dia.',b:'Ir para Investir',a:'investir'}}
  var prox='<section class="card"><div class="eyebrow">Próximo passo</div><h2>'+esc(np.t)+'</h2><p class="small muted">'+esc(np.r)+'</p><button class="btn soft" data-a="np" data-v="'+np.a+'">'+esc(np.b)+'</button></section>';
  /* vence em breve */
  var items=[],t0=today0(now);
  C.proximosVencimentos(state,now,3650).forEach(function(x){items.push({d:findDebt(x.id),days:x.days,date:x.date,amt:x.valor,oferta:x.tipo==='oferta',acordo:x.tipo==='acordo',overdue:x.overdue,nome:x.nome})});
  items=items.sort(function(a,b){return a.days-b.days}).slice(0,3);
  var venc='<section class="card"><h2>Próximos vencimentos</h2><p class="xs muted">Parcelas do mês a mês, acordos e ofertas, do mais perto para o mais longe.</p>'+(items.length?'<ul class="list">'+items.map(function(x){
    var when=x.overdue?'venceu há '+(-x.days)+(x.days===-1?' dia':' dias'):(x.days===0?'hoje':(x.days===1?'amanhã':'em '+x.days+' dias'));
    var expirada=x.oferta&&x.overdue;
    return '<li class="row"><div style="min-width:0"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(x.nome||x.d.nome)+'</b><div class="meta">'+pill(x.overdue?'bad':(x.days<=3?'warn':'neutral'),x.overdue?'alert':'cal',expirada?'oferta expirada':when)+'<span>'+(x.oferta?'oferta até ':'vence ')+fmtD(x.date)+'</span></div></div>'+
      '<div style="text-align:right"><div class="num" style="font:700 16px var(--fd)">'+M(x.amt)+'</div>'+(expirada?'<button class="btn sm soft" data-a="debt-open" data-id="'+esc(x.d.id)+'">Renegociar</button>':'<button class="btn sm soft" data-a="pago" data-id="'+esc(x.d.id)+'">Pago</button>')+'</div></li>'}).join('')+'</ul>':
    '<p class="small muted">'+(state.debts.length?'Suas dívidas não têm data de vencimento cadastrada. Toque numa dívida em Dívidas e informe o próximo vencimento para ela aparecer aqui.':'Cadastre uma dívida com data de vencimento e ela aparece aqui, com botão para marcar como paga.')+'</p>')+'</section>';
  /* donut */
  var rows=Object.keys(c.porCat).map(function(k){return{n:k,v:c.porCat[k]}}).sort(function(a,b){return b.v-a.v}),tot=sum(rows,function(r){return r.v}),don;
  if(!rows.length||tot<=0){don='<section class="card"><h2>Gastos por categoria</h2><p class="small muted">Registre um gasto com o botão + para ver o gráfico.</p></section>'}
  else{
    var top4=rows.slice(0,4),outras=sum(rows.slice(4),function(r){return r.v}),segs=top4.map(function(r,i){return{n:r.n,v:r.v,col:'var(--d'+(i+1)+')'}});
    if(outras>0)segs.push({n:'Outras',v:outras,col:'var(--d5)'});
    ui.donut=segs;
    don='<section class="card"><h2>Gastos por categoria</h2><p class="xs muted">Toque numa categoria para ver os lançamentos dela.</p>'+donutHTML(segs,tot)+'<div>'+segs.map(function(s){return '<button class="lg lgbtn" data-a="cat-go" data-v="'+esc(s.n)+'"><i style="background:'+s.col+'"></i><span>'+esc(s.n)+'</span><b class="num">'+M(s.v)+'</b><small class="muted num" style="width:38px;text-align:right">'+Math.round(s.v/tot*100)+'%</small></button>'}).join('')+'</div></section>';
  }
  var hr=now.getHours(),saud=hr<12?'Bom dia':(hr<18?'Boa tarde':'Boa noite');
  var quick='<div class="quick">'+
    [['add-desp','wallet','Gasto'],['add-rec','cash','Receita'],['debt-add','debt','Dívida'],['rcb-go','cal','Recebimentos']].map(function(q){
      return '<button data-a="'+q[0]+'"><span class="cat-ic">'+ic(q[1])+'</span>'+q[2]+'</button>'}).join('')+'</div>';
  var resumo='<div class="tiles3">'+
    '<button class="tile" data-a="rcb-go"><small>Entrou no mês</small><b class="num" style="color:var(--ok)">'+M(c.ent)+'</b></button>'+
    '<button class="tile" data-a="tab" data-v="gastos"><small>Saiu em gastos</small><b class="num">'+M(c.desp)+'</b></button>'+
    '<button class="tile" data-a="tab" data-v="dividas"><small>Parcelas do mês</small><b class="num">'+M(c.parc)+'</b></button></div>';
  return topbar(saud,'<button class="icon-btn" data-a="gear" aria-label="Ajustes">'+ic('gear')+'</button>')+
    '<p class="small muted" style="margin:-8px 0 14px">'+cap(WD[now.getDay()])+', '+now.getDate()+' de '+MS[now.getMonth()]+' · seu dinheiro em um olhar</p>'+
    hero+quick+resumo+hojeHTML(c,left)+diariasHTML()+prox+venc+fluxoHTML()+don;
}
function hojeHTML(c,left){
  if(c.ent<=0)return '';
  var hoje=iso(new Date()),gastoHoje=sum(state.tx.filter(function(t){return !t.exemplo&&t.tipo==='despesa'&&t.mes===curYM()&&effDay(t,curYM())===new Date().getDate()&&!t.rec}),function(t){return cts(t.valor)});
  var perDay=Math.max(0,Math.floor(c.sobra/left)),restaHoje=perDay-gastoHoje;
  return '<section class="card"><div class="row"><h2>Hoje</h2>'+pill(restaHoje>=0?'ok':'bad',restaHoje>=0?'check':'alert',restaHoje>=0?'dentro do ritmo':'acima do ritmo')+'</div>'+
   '<div class="tiles3" style="margin:12px 0 4px">'+
   '<div class="tile"><small>Posso gastar hoje</small><b class="num" style="color:var(--ok)">'+M(perDay)+'</b></div>'+
   '<div class="tile"><small>Já gastei hoje</small><b class="num">'+M(gastoHoje)+'</b></div>'+
   '<div class="tile"><small>'+(restaHoje>=0?'Ainda resta hoje':'Passou do dia')+'</small><b class="num" style="color:var(--'+(restaHoje>=0?'ok':'bad')+')">'+M(Math.abs(restaHoje))+'</b></div></div>'+
   '<div class="field" style="margin-top:10px"><label for="cabe">Cabe no mês? Testa uma compra</label>'+
   '<div class="row"><input type="text" inputmode="decimal" id="cabe" data-f="cabe" placeholder="Ex.: tênis 280" style="flex:1;min-width:0">'+
   '<button class="btn soft" data-a="cabe">Testar</button></div><p class="small" id="cabe-out" aria-live="polite"></p></div></section>';
}
function donutHTML(segs,total){
  var R=52,C=2*Math.PI*R,off=0;
  var s=segs.map(function(r,i){var len=r.v/total*C,vis=Math.max(0.5,len-2);var el='<circle class="seg-c" cx="70" cy="70" r="'+R+'" fill="none" style="stroke:'+r.col+'" stroke-width="16" stroke-dasharray="'+vis.toFixed(2)+' '+(C-vis).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)" data-a="seg" data-i="'+i+'"/>';off+=len;return el}).join('');
  return '<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label="Gastos por categoria. Toque em uma fatia para ver o valor.">'+s+'</svg><div class="donut-c"><small id="dn-l">Total</small><b id="dn-v" class="num">'+M(total)+'</b></div></div>';
}

/* ====================== Gastos ====================== */
function effDay(t,ym){if(!t.dia)return 0;var p=ym.split('-');return Math.min(t.dia,daysInMonth(+p[0],+p[1]-1))}
function dayLabel(ym,dia){
  if(!dia)return 'Sem dia definido';var p=ym.split('-'),d=new Date(+p[0],+p[1]-1,dia),diff=dayDiff(today0(new Date()),d);
  if(diff===0)return 'Hoje';if(diff===1)return 'Ontem';
  return cap(WD[d.getDay()])+', '+d.getDate()+' '+MS[d.getMonth()];
}
function orcWorst(c){
  var w=0;CATS_D.forEach(function(k){var l=cts(state.orcamento[k[0]]||0);if(l>0){var p=(c.porCat[k[0]]||0)/l*100;if(p>w)w=p}});return w;
}
function vencimentosHTML(){
  var ym=ui.ym;
  function bucket(dia){return dia<=10?10:(dia<=20?20:10)}
  var B={10:{entra:0,contas:0,its:[],recs:[]},20:{entra:0,contas:0,its:[],recs:[]}};
  state.tx.forEach(function(t){
    if(t.exemplo||!(t.mes===ym||(t.rec&&t.mes<ym&&(!t.meses||mDiff(t.mes,ym)<t.meses))))return;
    var dia=effDay(t,ym),b=bucket(dia);
    if(t.tipo==='receita'){B[b].entra+=cts(t.valor);B[b].recs.push({n:t.desc,d:dia,v:cts(t.valor)})}
    else{B[b].contas+=cts(t.valor);B[b].its.push({n:t.desc,d:dia,v:cts(t.valor)})}
  });
  diaDebts().forEach(function(d){
    if(d.exemplo)return;
    var dia=d.dia||1,b=bucket(dia);
    B[b].contas+=cts(d.parcela);B[b].its.push({n:d.nome+' (parcela)',d:dia,v:cts(d.parcela)});
  });
  if(!B[10].entra&&!B[20].entra&&!B[10].contas&&!B[20].contas)return '';
  var sobra10=B[10].entra-B[10].contas;
  var disp20=B[20].entra+sobra10,sobra20=disp20-B[20].contas;
  function card(dia,periodo,entra,contas,sobra,extra){
    var pct=entra>0?clamp(contas/entra*100,0,100):0,neg=sobra<0;
    var C=2*Math.PI*30,off=C*(1-pct/100);
    return '<div class="venc2">'+
     '<div class="v2-top"><span class="v2-date"><b>'+dia+'</b><small>vence</small></span>'+
     '<div class="v2-main"><b>Dia '+dia+'</b><span class="xs muted">'+periodo+'</span>'+
     '<span class="v2-sobra '+(neg?'neg':'pos')+'">'+(neg?'Falta ':'Sobra ')+M(Math.abs(sobra))+'</span></div>'+
     '<svg class="v2-ring" viewBox="0 0 72 72" role="img" aria-label="'+Math.round(pct)+'% comprometido">'+
     '<circle cx="36" cy="36" r="30" class="ring-bg"/><circle cx="36" cy="36" r="30" class="ring-fg '+(neg?'bad':(pct>85?'warn':'ok'))+'" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/>'+
     '<text x="36" y="40" text-anchor="middle">'+Math.round(pct)+'%</text></svg></div>'+
     '<div class="v2-rows">'+
     '<div class="v2-row"><span>'+ic('down')+(extra||'Você recebe')+'</span><b class="num" style="color:var(--ok)">+ '+M(entra)+'</b></div>'+
     '<div class="v2-row"><span>'+ic('up')+'Contas do período</span><b class="num">− '+M(contas)+'</b></div></div>'+
     (B[dia].its.length?'<details class="flat" style="margin:10px 0 0"><summary>'+B[dia].its.length+(B[dia].its.length===1?' conta':' contas')+' · toca para ver</summary>'+
       B[dia].its.slice().sort(function(a,b){return a.d-b.d}).map(function(i){return '<div class="row small" style="padding:6px 0"><span style="min-width:0;overflow-wrap:anywhere">'+esc(i.n)+' <span class="muted">· dia '+i.d+'</span></span><b class="num" style="white-space:nowrap">'+M(i.v)+'</b></div>'}).join('')+'</details>'
       :'<p class="xs muted" style="margin-top:8px">Nenhuma conta neste período.</p>')+'</div>';
  }
  var totEntra=B[10].entra+B[20].entra,totContas=B[10].contas+B[20].contas;
  return '<section class="card vencwrap"><div class="venc-hero"><small>Seus dois vencimentos · '+monthLabel(ym)+'</small>'+
   '<div class="vh-grid"><div><span>Entra no mês</span><b class="num">'+M(totEntra)+'</b></div>'+
   '<div><span>Contas do mês</span><b class="num">'+M(totContas)+'</b></div>'+
   '<div><span>'+(sobra20<0?'Falta no mês':'Sobra no mês')+'</span><b class="num">'+M(Math.abs(sobra20))+'</b></div></div></div>'+
   card(10,'recebe até o dia 10',B[10].entra,B[10].contas,sobra10)+
   '<div class="v2-link" aria-hidden="true"><span></span>'+(sobra10>0?'<em>sobra do dia 10 desce para o dia 20 ↓</em>':'')+'</div>'+
   card(20,'recebe do dia 11 ao 20'+(sobra10>0?' + sobra do dia 10':''),disp20,B[20].contas,sobra20,sobra10!==0?'Recebe + sobra':'Você recebe')+
   '</section>';
}
function viewGastos(){
  if(ui.page==='rcb')return viewRcb();
  var c=ctx(ui.ym),w=orcWorst(c),neg=c.sobra<0;
  var head='<div class="month-nav"><button class="icon-btn" data-a="mprev" aria-label="Mês anterior">'+ic('chl')+'</button><button class="month-title" data-a="mpick" aria-label="Escolher mês">'+esc(ymLabel(ui.ym))+'</button><button class="icon-btn" data-a="mnext" aria-label="Próximo mês">'+ic('chr')+'</button></div>';
  var sum1='<section class="card"><div class="eyebrow">Gasto no mês</div>'+cu(c.desp,'gasto-'+ui.ym)+
    (c.ent>0?'<div class="row"><span class="muted small">'+(neg?'Falta':'Sobra')+'</span><span class="mid" style="color:var(--'+(neg?'bad':'ok')+')">'+M(Math.abs(c.sobra))+'</span></div>':'<p class="small muted">Informe sua renda ou lance uma receita para ver quanto sobra.</p>')+
    (c.parc>0?'<p class="xs muted">Inclui '+M(c.parc)+' de parcelas de dívidas no cálculo da sobra.</p>':'')+(c.base>0&&c.entL>0?'<p class="xs muted">Renda do mês: base '+M(c.base)+' + receitas lançadas '+M(c.entL)+'.</p>':'')+'</section>';
  var chips='<div class="chips grid4"><button class="chip" data-a="rcb">'+ic('cash','md')+'Recebimentos</button><button class="chip" data-a="orc">'+ic('pie','md')+'Orçamento'+(w>0?'<span class="dot '+(w>=100?'bad':(w>=80?'warn':''))+'"></span>':'')+'</button><button class="chip" data-a="cut">'+ic('cut','md')+'Onde cortar</button><button class="chip" data-a="imp">'+ic('file','md')+'Importar extrato</button></div>';
  var catsMes=Object.keys(c.porCat).sort(function(a,b){return c.porCat[b]-c.porCat[a]});
  if(ui.catF&&catsMes.indexOf(ui.catF)<0)ui.catF=null;
  var busca='<div class="searchrow"><input type="search" id="tx-q" data-f="q" placeholder="Buscar lançamento…" value="'+esc(ui.q)+'" aria-label="Buscar lançamento"></div>'+
    (catsMes.length>1?'<div class="chips catfilter">'+catsMes.map(function(k){return '<button class="chip" data-a="cat-f" data-v="'+esc(k)+'" aria-pressed="'+(ui.catF===k)+'">'+esc(k)+'</button>'}).join('')+'</div>':'');
  var list=c.tx.filter(function(t){
      if(ui.catF&&t.cat!==ui.catF)return false;
      if(ui.q&&impNorm(t.desc+' '+t.cat).indexOf(impNorm(ui.q))<0)return false;
      return true}).slice().sort(function(a,b){var da=effDay(a,ui.ym),db=effDay(b,ui.ym);if(da!==db){if(!da)return 1;if(!db)return -1;return db-da}if(a.tipo!==b.tipo)return a.tipo==='receita'?-1:1;return cts(b.valor)-cts(a.valor)});
  var body;
  if(!list.length){body='<section class="card">'+empty(ui.q||ui.catF?'Nada encontrado':'Nenhum lançamento em '+ymLabel(ui.ym),ui.q||ui.catF?'Ajuste a busca ou toque de novo na categoria para limpar o filtro.':'Toque no + para registrar o primeiro gasto.','Registrar gasto','add')+'</section>'}
  else{
    var shownL=list.slice(0,ui.txLimit),html='',last=null;
    var CATCOL={'Moradia':'#2457F5','Mercado':'#12804F','Transporte':'#B7791F','Saúde':'#D64570','Educação':'#7C4DBD','Restaurantes e delivery':'#E4572E','Lazer':'#0E9594','Assinaturas':'#5B83F7','Compras':'#C2185B','Salário':'#12804F','Renda extra':'#2E9E6B','Outros':'#5B6578'};
    var dayTot={};
    list.forEach(function(t){var d=effDay(t,ui.ym);dayTot[d]=(dayTot[d]||0)+(t.tipo==='receita'?cts(t.valor):-cts(t.valor))});
    shownL.forEach(function(t){
      var d=effDay(t,ui.ym);
      if(d!==last){
        if(last!==null)html+='</div></section>';
        var dt2=dayTot[d]||0;
        html+='<section class="card daycard"><div class="dayhead"><b>'+esc(dayLabel(ui.ym,d))+'</b><span class="num '+(dt2>=0?'pos':'neg')+'">'+(dt2>=0?'+ ':'− ')+M(Math.abs(dt2))+'</span></div><div class="dayitems">';
        last=d}
      var rec=t.tipo==='receita',col=CATCOL[t.cat]||'#5B6578';
      html+='<div class="swipe"><div class="swipe-bg">'+ic('trash')+'Apagar</div><div class="row-item txrow" role="button" tabindex="0" data-a="edit-tx" data-id="'+esc(t.id)+'"><span class="cat-ic" style="background:'+col+'22;color:'+col+'">'+ic(ICON[t.cat]||'dots')+'</span><span class="ri-main"><b>'+esc(t.desc)+'</b><small>'+esc(t.cat)+(t.rec?' · '+ic('repeat','sm')+(t.meses?' parcela '+(mDiff(t.mes,ui.ym)+1)+' de '+t.meses:' todo mês'):'')+(t.dv&&t.dv.indexOf('diarias:')===0?' · veio do Diárias':'')+'</small></span><span class="ri-val'+(rec?' in':'')+'">'+(rec?'+ ':'− ')+M(cts(t.valor))+'</span></div></div>';
    });
    if(last!==null)html+='</div></section>';
    body=html+(list.length>shownL.length?'<button class="btn block" data-a="more-tx" style="margin-bottom:14px">Ver mais '+(list.length-shownL.length)+' lançamentos</button>':'')+'<p class="xs muted" style="text-align:center">Deslize um lançamento para a esquerda para apagar.</p>';
  }
  return topbar('Gastos')+head+sum1+vencimentosHTML()+chips+busca+'<details class="flat"'+(ui.q||ui.catF?' open':'')+'><summary>Todos os lançamentos do mês</summary><div style="margin-top:10px">'+body+'</div></details>';
}

/* ====================== Recebimentos (quanto cai e o que cada um paga) ====================== */
function ciclos(ym){
  var p=ym.split('-'),dim=daysInMonth(+p[0],+p[1]-1),cur=curYM(),now=new Date(),hoje=ym<cur?99:(ym>cur?0:now.getDate()),c=ctx(ym);
  var by={};c.rec.forEach(function(t){var d=Math.max(1,effDay(t,ym));by[d]=by[d]||{d:d,v:0,n:[],r:[]};by[d].v+=cts(t.valor);by[d].n.push(t.desc);by[d].r.push({id:t.id,n:t.desc,v:cts(t.valor)})});
  var starts=Object.keys(by).map(Number).sort(function(a,b){return a-b}).map(function(d){return by[d]});
  var paidD={};c.des.forEach(function(t){if(t.dv&&t.mes===ym)paidD[t.dv]=1});
  var items=c.des.map(function(t){var d=effDay(t,ym),auto=d>0&&d<=hoje,pg=t.pg&&t.pg[ym];return{k:'tx',id:t.id,n:t.desc,v:cts(t.valor),d:d,paid:(pg===true||pg===false)?pg:auto}});
  if(ym>=cur)diaDebts().forEach(function(d){if(paidD[d.id])return;items.push({k:'debt',id:d.id,n:d.nome+' (parcela)',v:cts(d.parcela),d:Math.min(d.dia||1,dim),paid:false})});
  if(ym>=cur)atrasoDebts().forEach(function(d){if(!d.acordo)return;var a=d.acordo,base=a.inicio||cur,idx=mDiff(base,ym);
    if(idx>=a.pagas&&idx<a.n&&!paidD['ac:'+d.id])items.push({k:'acordo',id:d.id,n:d.nome+' (acordo '+(idx+1)+'/'+a.n+')',v:cts(a.parcela),d:Math.min(a.dia,dim),paid:false});
    if(ym===cur&&!a.entradaPaga&&a.entrada>0)items.push({k:'acordo',id:d.id,n:d.nome+' (entrada do acordo)',v:cts(a.entrada),d:Math.min(now.getDate(),dim),paid:false})});
  var sem=items.filter(function(i){return i.d===0}),dated=items.filter(function(i){return i.d>0});
  var first=starts.length?starts[0].d:1;
  var antes=dated.filter(function(i){return i.d<first});
  starts.forEach(function(s,i){s.end=i+1<starts.length?starts[i+1].d-1:dim;s.caiu=s.d<=hoje;s.dias=s.d-hoje;
    s.its=dated.filter(function(x){return x.d>=s.d&&x.d<=s.end}).sort(function(a,b){return a.d-b.d});
    s.pago=sum(s.its.filter(function(x){return x.paid}),function(x){return x.v});s.falta=sum(s.its.filter(function(x){return !x.paid}),function(x){return x.v});
    s.sobra=s.v-s.pago-s.falta});
  return{ym:ym,cur:ym===cur,hoje:hoje,starts:starts,antes:antes,sem:sem,all:items,caiu:sum(starts.filter(function(s){return s.caiu}),function(s){return s.v}),vai:sum(starts.filter(function(s){return !s.caiu}),function(s){return s.v}),base:c.baseRenda}
}
function rcbRow(it){
  return '<div class="row" style="gap:6px;padding:2px 0"><button class="icon-btn" style="width:44px;height:44px;flex:none" data-a="'+(it.k==='debt'?'rcb-pay':(it.k==='acordo'?'rcb-acordo':'rcb-tog'))+'" data-id="'+esc(it.id)+'" data-p="'+(it.paid?1:0)+'" aria-label="'+(it.paid?'Desmarcar pagamento de ':'Marcar como pago: ')+esc(it.n)+'" aria-pressed="'+it.paid+'"><span style="width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid '+(it.paid?'var(--ok)':'var(--line)')+';background:'+(it.paid?'var(--ok)':'transparent')+';color:#fff">'+(it.paid?ic('check','sm'):'')+'</span></button>'+
    '<div style="flex:1;min-width:0;'+(it.paid?'opacity:.6':'')+'"><div style="overflow-wrap:anywhere;font-weight:500">'+esc(it.n)+'</div><div class="xs muted">'+(it.d?'dia '+it.d:'sem dia')+(it.paid?' · pago':'')+'</div></div><b class="num" style="white-space:nowrap;font-weight:600;'+(it.paid?'opacity:.6':'')+'">'+M(it.v)+'</b></div>';
}
function viewRcb(){
  var R=ciclos(ui.ym),neutro=R.cur?0:0;
  var head=topbarBack('Recebimentos')+'<div class="month-nav"><button class="icon-btn" data-a="mprev" aria-label="Mês anterior">'+ic('chl')+'</button><button class="month-title" data-a="mpick" aria-label="Escolher mês">'+esc(ymLabel(ui.ym))+'</button><button class="icon-btn" data-a="mnext" aria-label="Próximo mês">'+ic('chr')+'</button></div>';
  if(!R.starts.length)return head+'<section class="card"><h2>Nenhum recebimento neste mês</h2><p class="small muted">Lance suas receitas com a data em que caem (ex.: dia 6 e dia 20), marcando <b>Repete todo mês</b>. Aí o app mostra o que já caiu, o que ainda vai cair e quais contas cada recebimento paga.</p><button class="btn primary block" data-a="rcb-new">Lançar receita</button></section>';
  var h=head+'<div class="stats l card"><div><dt>Já caiu</dt><dd class="num" style="color:var(--ok)">'+M(R.caiu)+'</dd></div><div><dt>Ainda vai cair</dt><dd class="num">'+M(R.vai)+'</dd></div></div>'+
    '<p class="xs muted" style="margin:-4px 2px 14px">Em cada recebimento, toque nos que quer somar. Toque no círculo para marcar uma conta como paga.</p>';
  if(R.antes.length)h+='<section class="card"><h2>Antes do 1º recebimento</h2><p class="xs muted">Contas dos dias 1 a '+(R.starts[0].d-1)+', pagas com o recebimento do mês anterior.</p>'+R.antes.map(rcbRow).join('')+'</section>';
  R.starts.forEach(function(st){
    var pct=st.v>0?(st.pago+st.falta)/st.v*100:0,neg=st.sobra<0;
    h+='<section class="card"><div class="row" style="gap:12px"><div style="min-width:0;flex:1"><div class="eyebrow">Dia '+st.d+' · contas até dia '+st.end+'</div><div class="mid">'+M(st.v)+'</div></div>'+
      (R.cur?(st.caiu?pill('ok','check','Caiu'):pill('neutral','cal',st.dias===1?'cai amanhã':'cai em '+st.dias+' dias')):(R.ym<curYM()?pill('ok','check','Recebido'):pill('neutral','cal','Previsto')))+'</div>'+
      '<div class="bar" role="img" aria-label="'+Math.round(pct)+'% usado"><i class="fill '+barCls(pct)+'" style="width:'+clamp(pct,0,100)+'%"></i></div>'+
      '<div><div class="xs muted" style="margin-bottom:2px">Toque para somar</div>'+st.r.map(function(r){var on=!!ui.rcbSel[ui.ym+'|'+r.id];return '<div class="row" role="button" tabindex="0" data-a="rcb-sel" data-id="'+esc(r.id)+'" aria-pressed="'+on+'" style="min-height:48px;gap:12px;cursor:pointer;border-radius:12px;padding:0 8px;margin:0 -8px;'+(on?'background:var(--accent-soft)':'')+'"><span class="pick'+(on?' on':'')+'">'+(on?ic('check','sm'):'')+'</span><span style="flex:1;min-width:0;overflow-wrap:anywhere;font-weight:500">'+esc(r.n)+'</span><b class="num" style="white-space:nowrap">'+M(r.v)+'</b></div>'}).join('')+'</div>'+
      '<div class="row small"><span class="muted">Já pago</span><b class="num">'+M(st.pago)+'</b></div><div class="row small"><span class="muted">Falta pagar</span><b class="num">'+M(st.falta)+'</b></div>'+
      '<div class="row"><span>'+(neg?'Falta cobrir':'Sobra deste recebimento')+'</span><b class="mid" style="font-size:18px;color:var(--'+(neg?'bad':'ok')+')">'+M(Math.abs(st.sobra))+'</b></div>'+
      (st.its.length?'<div style="border-top:1px solid var(--line);padding-top:6px">'+st.its.map(rcbRow).join('')+'</div>':'<p class="xs muted">Nenhuma conta com data neste período.</p>')+'</section>';
  });
  if(R.sem.length)h+='<section class="card"><h2>Sem dia definido</h2><p class="xs muted">Não entram na conta de nenhum recebimento. Edite o gasto para escolher a data.</p>'+R.sem.map(rcbRow).join('')+'</section>';
  var all=[];R.starts.forEach(function(st){st.r.forEach(function(r){if(ui.rcbSel[ui.ym+'|'+r.id])all.push({v:r.v,caiu:st.caiu})})});
  if(all.length){var tv=sum(all,function(x){return x.v}),cv=sum(all.filter(function(x){return x.caiu}),function(x){return x.v}),fv=tv-cv;
    h+='<div style="height:84px"></div><div class="selbar" role="status"><div class="t"><small>'+all.length+(all.length===1?' recebimento somado':' recebimentos somados')+(R.cur&&cv>0&&fv>0?' · já caiu '+M(cv)+', falta '+M(fv):'')+'</small><b>'+M(tv)+'</b></div><button data-a="rcb-clr">Limpar</button></div>'}
  return h;
}
function monthPickerHTML(year){
  var cells='';
  for(var i=0;i<12;i++){var ym=year+'-'+pad(i+1),c=ctx(ym);
    cells+='<button class="monthcell'+(ui.ym===ym?' sel':'')+'" data-a="mpick-go" data-v="'+ym+'"><b>'+cap(MS[i])+'</b><span class="num">'+(c.desp>0?M(c.desp):'—')+'</span></button>'}
  return '<div class="row"><button class="icon-btn" data-a="mpick-y" data-v="-1" aria-label="Ano anterior">'+ic('chl')+'</button><b style="font:700 17px var(--fd)">'+year+'</b><button class="icon-btn" data-a="mpick-y" data-v="1" aria-label="Próximo ano">'+ic('chr')+'</button></div>'+
   '<p class="xs muted">Valor gasto em cada mês.</p><div class="monthgrid">'+cells+'</div>';
}
function topbarBack(title){return '<div class="top"><div class="row" style="justify-content:flex-start;gap:2px;min-width:0"><button class="icon-btn" data-a="rcb-back" aria-label="Voltar para Gastos">'+ic('chl')+'</button><h1>'+esc(title)+'</h1></div><div class="tools"><button class="icon-btn" data-a="eye" aria-label="'+(prefs.hide?'Mostrar valores':'Ocultar valores')+'">'+ic(prefs.hide?'eyeoff':'eye')+'</button></div></div>'}
function diasHTML(){
  var R=ciclos(ui.ym),by={};
  R.all.filter(function(i){return i.d>0}).forEach(function(i){var o=by[i.d]=by[i.d]||{d:i.d,n:0,v:0,f:0};o.n++;o.v+=i.v;if(!i.paid)o.f+=i.v});
  var arr=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return a.d-b.d});
  if(!arr.length)return '';
  var multi=arr.filter(function(x){return x.n>=2}),main=(multi.length?multi:arr).slice(0,8),rest=arr.filter(function(x){return main.indexOf(x)<0});
  var tot=sum(arr,function(x){return x.v});
  function row(lbl,n,v,f){return '<div class="row small" style="padding:6px 0"><span style="min-width:0"><b style="font-weight:600">'+lbl+'</b><span class="muted"> · '+n+(n===1?' conta':' contas')+(f>0&&f<v?' · falta '+M(f):(f===0?' · tudo pago':''))+'</span></span><b class="num" style="white-space:nowrap">'+M(v)+'</b></div>'}
  var h=main.map(function(x){return row('Dia '+x.d,x.n,x.v,x.f)}).join('');
  if(rest.length)h+=row('Outros dias',sum(rest,function(x){return x.n}),sum(rest,function(x){return x.v}),sum(rest,function(x){return x.f}));
  return '<details class="flat"><summary>'+ic('cal','md')+'<span style="flex:1">Contas por data</span><span class="num small muted">'+M(tot)+'</span></summary>'+h+'</details>';
}
function orcSheetHTML(){
  var c=ctx(ui.ym);
  return '<p class="small muted">Defina quanto pode gastar por categoria em '+esc(ymLabel(ui.ym))+'. O limite vale para todos os meses. A barra muda de cor a partir de 80% e em 100%.</p>'+
   CATS_D.map(function(k,i){
     var lim=cts(state.orcamento[k[0]]||0),g=c.porCat[k[0]]||0,p=lim>0?g/lim*100:0,st=p>=100?['bad','alert','Estourou']:(p>=80?['warn','alert','Perto do limite']:['ok','check','Dentro']);
     return '<div class="card" style="padding:14px;margin:0 0 10px"><div class="row"><span class="row" style="justify-content:flex-start;gap:10px;min-width:0"><span class="cat-ic">'+ic(ICON[k[0]])+'</span><b style="overflow-wrap:anywhere;font-weight:600">'+esc(k[0])+'</b></span><div style="width:120px;flex:none"><input type="text" inputmode="decimal" data-f="orc" data-i="'+i+'" value="'+toInput(lim)+'" placeholder="Limite R$" aria-label="Limite de '+esc(k[0])+'" style="height:44px;text-align:right"></div></div>'+
       (lim>0?'<div class="bar">'+'<i class="fill '+barCls(p)+'" style="width:'+Math.min(p,100)+'%"></i></div><div class="row small"><span class="num muted">'+M(g)+' de '+M(lim)+'</span>'+pill(st[0],st[1],st[2])+'</div>':'<p class="xs muted num">Gasto: '+M(g)+'. Sem limite.</p>')+'</div>';
   }).join('')+'<div class="btn-row"><button class="btn soft" data-a="orc-sug">Sugerir limites</button><button class="btn" data-a="orc-clear">Limpar</button></div>';
}
function cutSheetHTML(){
  var c=ctx(ui.ym),rows=Object.keys(c.porCat).map(function(k){return{n:k,v:c.porCat[k]}}).sort(function(a,b){return b.v-a.v}).slice(0,3);
  if(!rows.length)return empty('Sem gastos neste mês','Registre gastos e o app mostra onde dá para economizar.');
  var tot=sum(rows,function(r){return Math.round(r.v*0.10)});
  return '<p class="small muted">As 3 categorias que mais pesam em '+esc(ymLabel(ui.ym))+' e quanto você economizaria por mês cortando 10% de cada.</p>'+
    rows.map(function(r){return '<div class="row-item" style="cursor:default"><span class="cat-ic">'+ic(ICON[r.n]||'dots')+'</span><span class="ri-main"><b>'+esc(r.n)+'</b><small class="num">Gasto: '+M(r.v)+'</small></span><span class="ri-val in">− '+M(Math.round(r.v*0.10))+'</span></div>'}).join('')+
    '<div class="card" style="background:var(--accent-soft);border-color:transparent;box-shadow:none;margin:0"><div class="row"><span>Economia por mês</span><b class="mid" style="color:var(--accent)">'+M(tot)+'</b></div><p class="xs muted">Em um ano são '+M(tot*12)+'. Esse valor pode reforçar o plano de dívidas ou a reserva.</p></div>';
}

/* ====================== Folha + (lançar gasto) ====================== */
function openTx(t,tipo){
  var now=new Date(),dstr=iso(now);
  if(t){var p=t.mes.split('-'),dd=t.dia?Math.min(t.dia,daysInMonth(+p[0],+p[1]-1)):1;dstr=t.mes+'-'+pad(dd)}
  ui.tx={id:t?t.id:null,tipo:t?t.tipo:(tipo||'despesa'),cents:t?cts(t.valor):0,cat:t?t.cat:(localStorage.getItem('mapa-ultima-cat')||'Mercado'),date:dstr,note:t&&t.desc!==t.cat?t.desc:'',rec:t?t.rec:false,meses:t&&t.meses?t.meses:0,desc:t?t.desc:''};
  openSheet(t?'Editar lançamento':'Novo lançamento',txSheetHTML());
}
function catGrid(){
  var names=ui.tx.tipo==='receita'?CATS_R:CATS_D.map(function(c){return c[0]});
  if(names.indexOf(ui.tx.cat)<0)ui.tx.cat=names[0];
  return names.map(function(n){return '<button class="cat" data-a="tx-cat" data-v="'+esc(n)+'" aria-pressed="'+(n===ui.tx.cat)+'"><span class="cat-ic">'+ic(ICON[n]||'dots')+'</span>'+esc(SHORT[n]||n)+'</button>'}).join('');
}
function txDateLabel(){var today=iso(new Date());return ui.tx.date===today?'Hoje':fmtD(pDate(ui.tx.date)||new Date())}
function mesesHint(){var x=ui.tx;if(!x.rec)return '';if(!x.meses)return 'Repete todo mês, sem data para acabar.';var d=pDate(x.date)||new Date(),ym=d.getFullYear()+'-'+pad(d.getMonth()+1);return 'Conta este mês e vai até '+fmtYM(addMonths(ym,x.meses-1))+' ('+x.meses+(x.meses>1?' parcelas':' parcela')+').'}
function txSheetHTML(){
  var x=ui.tx,keys=['1','2','3','4','5','6','7','8','9','00','0','b'];
  return '<div class="seg" style="margin:0"><button data-a="tx-tipo" data-v="despesa" aria-pressed="'+(x.tipo==='despesa')+'">Gasto</button><button data-a="tx-tipo" data-v="receita" aria-pressed="'+(x.tipo==='receita')+'">Receita</button></div>'+
   '<div class="amt" id="amt" aria-live="polite">'+(prefs.hide?'R$ ••••':nf.format(x.cents/100))+'</div>'+
   '<div class="row" style="gap:8px"><input type="text" id="tx-quick" data-f="quick" placeholder="fala ou escreve: mercado 87,50" autocomplete="off" aria-label="Escrever o lançamento em texto livre" style="flex:1;min-width:0">'+
   '<button class="btn soft" data-a="voz" aria-label="Lançar por voz">Voz</button></div>'+
   '<div class="cats" id="cats">'+catGrid()+'</div>'+
   '<details class="flat" style="margin:0"><summary>'+ic('cal','md')+'<span id="dlbl">'+esc(txDateLabel())+'</span> · data, nota e repetição</summary>'+
   '<div class="field"><label for="tx-date">Data</label><input type="date" id="tx-date" data-f="date" value="'+esc(x.date)+'"></div>'+
   '<div class="field"><label for="tx-note">Observação (opcional)</label><input type="text" id="tx-note" data-f="note" maxlength="60" value="'+esc(x.note)+'" autocomplete="off"></div>'+
   '<label class="check"><input type="checkbox" id="tx-rec" data-f="rec"'+(x.rec?' checked':'')+'> Repete todo mês (aluguel, parcelas)</label>'+
   '<div class="field" id="tx-meses-w"'+(x.rec?'':' hidden')+'><label for="tx-meses">Por quantos meses?</label><input type="text" inputmode="numeric" id="tx-meses" data-f="meses" maxlength="3" placeholder="Vazio = sem fim" value="'+(x.meses||'')+'"><span class="hint" id="tx-meses-h">'+mesesHint()+'</span></div></details>'+
   '<div class="keys" role="group" aria-label="Teclado numérico">'+keys.map(function(k){return '<button data-a="k" data-v="'+k+'" aria-label="'+(k==='b'?'Apagar dígito':k)+'">'+(k==='b'?ic('back'):k)+'</button>'}).join('')+'</div>'+
   '<p class="err" id="tx-err" hidden></p>'+
   '<div class="btn-row"><button class="btn primary" style="flex:3" data-a="tx-save">'+(x.id?'Salvar alterações':'Salvar')+'</button>'+(x.id?'<button class="btn danger" aria-label="Apagar lançamento" data-a="tx-del">'+ic('trash')+'</button>':'')+'</div>';
}
function parseQuick(s){
  var m=/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/.exec(s);
  if(!m)return{text:s.trim(),cents:NaN};
  var text=(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/r\$|reais?/ig,' ').replace(/\s+/g,' ').trim();
  return{text:text,cents:parseMoney(m[1])};
}
function guessCat(text,tipo){
  var n=impNorm(text);if(!n)return null;var names=tipo==='receita'?CATS_R:CATS_D.map(function(c){return c[0]}),toks=n.split(' '),i,j;
  for(i=0;i<names.length;i++){var nn=impNorm(names[i]);for(j=0;j<toks.length;j++){if(toks[j].length>=4&&(nn.indexOf(toks[j])===0||toks[j].indexOf(nn.split(' ')[0])===0&&nn.split(' ')[0].length>=4))return names[i]}}
  var g=impCat(text,tipo);return g.cat!=='Outros'?g.cat:null;
}
function updAmt(){var a=qs('#amt');if(a)a.textContent=prefs.hide?'R$ ••••':nf.format(ui.tx.cents/100)}
function updCats(){var c=qs('#cats');if(c)c.innerHTML=catGrid()}
function saveTx(){
  var x=ui.tx,q=qs('#tx-quick')?qs('#tx-quick').value:'';
  if(!(x.cents>0)&&q){var pq=parseQuick(q);if(pq.cents>0)x.cents=pq.cents}
  if(!(x.cents>0)){var e=qs('#tx-err');e.textContent='Digite o valor no teclado para salvar.';e.hidden=false;return}
  var d=pDate(x.date)||new Date(),mes=d.getFullYear()+'-'+pad(d.getMonth()+1),dia=d.getDate();
  var desc=(x.note||x.desc||(q?parseQuick(q).text:'')||x.cat).slice(0,60)||x.cat;
  var old0=x.id?findTx(x.id):null;var rec={pg:old0?old0.pg:{},dv:old0?old0.dv:'',id:x.id||uid(),tipo:x.tipo,desc:desc,valor:x.cents/100,cat:x.cat,mes:mes,dia:dia,rec:!!x.rec,meses:x.rec?(x.meses||0):0,exemplo:false},wasNew=!x.id,cat=x.cat;
  try{if(x.tipo==='despesa')localStorage.setItem('mapa-ultima-cat',cat)}catch(e){}
  mutate(wasNew?'Lançamento salvo':'Alterações salvas',function(){
    if(wasNew)state.tx.push(rec);else state.tx=state.tx.map(function(t){return t.id===rec.id?rec:t});
    if(ui.tab==='gastos')ui.ym=mes;
  });
}

/* ====================== Dívidas ====================== */
function ageText(m){return m<1?'menos de 1 mês':fmtDur(m)}
function viewDividas(){
  var now=new Date(),at=atrasoDebts(),qt=sum(at,payoffC),eco=sum(at,econC),acum=sum(state.quitadas,function(q){return cts(q.e)});
  var hero='<section class="card hero'+(ui.pulse?' pulse':'')+'"><div class="eyebrow">Para quitar hoje</div>'+cu(qt,'quitar')+
    '<div class="herostats"><button data-a="sub" data-v="plano"><small>Você economiza · ver plano</small><b class="num">'+M(eco)+'</b></button><button data-a="sub" data-v="lista"><small>Faltam quitar</small><b>'+at.length+(at.length===1?' dívida':' dívidas')+'</b></button></div>'+
    (acum>0?'<p class="small" style="opacity:.9">'+ic('check','sm')+' Você já economizou '+M(acum)+' quitando '+state.quitadas.length+(state.quitadas.length===1?' dívida.':' dívidas.')+'</p>':'')+progressoHeroHTML()+(ui.celebra?'<p class="small" style="opacity:.95">'+ic('check','sm')+' '+esc(ui.celebra)+'</p>':'')+'</section>';
  var seg='<div class="seg"><button data-a="sub" data-v="lista" aria-pressed="'+(ui.sub==='lista')+'">Dívidas</button><button data-a="sub" data-v="plano" aria-pressed="'+(ui.sub==='plano')+'">Plano</button></div>';
  return topbar('Dívidas','<button class="icon-btn" data-a="debt-add" aria-label="Adicionar dívida">'+ic('plus')+'</button>')+hero+seg+'<div id="dv-body">'+(ui.sub==='plano'?planoHTML():listaHTML())+'</div>';
}
function cardAtraso(d,now){
  var pg=payoffC(d),eco=econC(d),pct=cts(d.saldo)>0?eco/cts(d.saldo)*100:0,age=mesesDesde(d.desde,now),v=pDate(d.venc),dl=v?dayDiff(v,today0(now)):null;
  var ini=d.nome.trim().split(/\s+/).slice(0,2).map(function(w){return w[0]}).join('').toUpperCase();
  return '<div class="pdebt" role="button" tabindex="0" data-a="debt-open" data-id="'+esc(d.id)+'">'+
    '<div class="pd-top"><span class="pd-ini bad" aria-hidden="true">'+esc(ini)+'</span>'+
    '<div class="pd-main"><b>'+esc(d.nome)+'</b><span class="xs muted">'+(d.neg?'Negativada':'Em atraso')+(age!==null?' · '+ageText(age):'')+'</span></div>'+
    '<div class="pd-val"><b class="num">'+M(pg)+'</b><small>'+(eco>0?'para quitar':'valor cobrado')+'</small></div></div>'+
    (eco>0?'<div class="bar" role="img" aria-label="Economia de '+pf.format(pct)+'%"><i class="fill ok" style="width:'+clamp(pct,4,100)+'%"></i></div>':'')+
    '<div class="pd-foot"><span class="num">'+(d.orig>0?'Original '+M(cts(d.orig))+' · ':'')+'Cobrado <b>'+M(cts(d.saldo))+'</b></span>'+
    (eco>0?pill('ok','check','economia '+M(eco)+' ('+pf.format(pct)+'%)'):pill('neutral','info','sem oferta'))+'</div>'+
    (d.acordo||v?'<div class="meta">'+(d.acordo?pill('accent','cal','acordo '+d.acordo.pagas+'/'+d.acordo.n+' pagas'):pill(dl<0?'bad':(dl<=7?'warn':'neutral'),'cal',(dl<0?'oferta venceu em ':'oferta até ')+fmtD(v)))+'</div>':'')+
    (!d.acordo&&d.jurosAtraso>0?'<p class="xs muted">Sem acordo, cresce cerca de <b class="num">'+M(Math.round(cts(d.saldo)*d.jurosAtraso/100))+'</b> por mês.</p>':'')+'</div>';
}
function cardDia(d,now){
  var nd=nextDueD(d,now);
  var ini=d.nome.trim().split(/\s+/).slice(0,2).map(function(w){return w[0]}).join('').toUpperCase();
  var when=nd.overdue?'venceu há '+(-nd.days)+(nd.days===-1?' dia':' dias'):(nd.days===0?'vence hoje':(nd.days===1?'vence amanhã':'vence em '+nd.days+' dias'));
  var est=d.restantes!==null?d.restantes:(cts(d.parcela)>0?Math.ceil(cts(d.saldo)/cts(d.parcela)):null);
  var pct=est!==null&&est>0?clamp(100-est*8,6,94):0;
  var warnJ=cts(d.parcela)<=Math.round(cts(d.saldo)*d.juros/100)&&d.saldo>0;
  return '<div class="pdebt" role="button" tabindex="0" data-a="debt-open" data-id="'+esc(d.id)+'">'+
    '<div class="pd-top"><span class="pd-ini" aria-hidden="true">'+esc(ini)+'</span>'+
    '<div class="pd-main"><b>'+esc(d.nome)+'</b><span class="xs muted">'+esc(d.tipo||'Parcela mensal')+' · '+pf.format(d.juros)+'% ao mês</span></div>'+
    '<div class="pd-val"><b class="num">'+M(cts(d.parcela))+'</b><small>por mês</small></div></div>'+
    '<div class="bar" role="img" aria-label="Progresso estimado da quitação"><i class="fill '+(warnJ?'bad':'ok')+'" style="width:'+pct+'%"></i></div>'+
    '<div class="pd-foot"><span class="num">Saldo <b>'+M(cts(d.saldo))+'</b>'+(est!==null?' · faltam ~'+est+(est===1?' parcela':' parcelas'):'')+'</span>'+
    pill(nd.overdue?'bad':(nd.days<=3?'warn':'neutral'),'cal',when+' · '+fmtD(nd.date))+'</div>'+
    (warnJ?'<div class="meta">'+pill('warn','alert','parcela não cobre os juros')+'</div>':'')+
    (d.restantes===0&&d.saldo>0?'<p class="xs muted">As parcelas cadastradas acabaram, mas ainda resta saldo. Confira com o banco e atualize o cadastro.</p>':'')+'</div>';
}
function listaHTML(){
  var now=new Date(),at=atrasoDebts().sort(function(a,b){var x=mesesDesde(a.desde,now),y=mesesDesde(b.desde,now);return((y===null?-1:y)-(x===null?-1:x))||(b.saldo-a.saldo)}),di=diaDebts().sort(function(a,b){return(b.juros-a.juros)||(b.saldo-a.saldo)});
  if(!state.debts.length)return '<section class="card">'+empty('Nenhuma dívida cadastrada','Se estiver com o nome sujo ou parcelando algo, cadastre aqui para ver o plano de quitação.','Adicionar dívida','debt-add')+'</section>';
  var html='';
  if(at.length){var shA=ui.atAll?at:at.slice(0,5);html+='<section class="card"><h2>Em atraso</h2><p class="xs muted">Mais antigas primeiro. Toque para ver detalhes.</p><div>'+shA.map(function(d){return cardAtraso(d,now)}).join('')+'</div>'+(at.length>5&&!ui.atAll?'<button class="btn block" data-a="all" data-v="atAll">Ver tudo ('+at.length+')</button>':'')+'</section>'}
  if(di.length){
    var ord=ui.diSort||'venc';
    var diOrd=di.slice().sort(function(a,b){
      if(ord==='juros')return (b.juros-a.juros)||(b.saldo-a.saldo);
      if(ord==='saldo')return b.saldo-a.saldo;
      return nextDueD(a,now).days-nextDueD(b,now).days});
    var shD=ui.diAll?diOrd:diOrd.slice(0,5);
    var totParc=sum(di,function(d){return cts(d.parcela)}),totSaldo=sum(di,function(d){return cts(d.saldo)});
    var prox=di.slice().sort(function(a,b){return nextDueD(a,now).days-nextDueD(b,now).days})[0],pnd=nextDueD(prox,now);
    html+='<section class="card"><div class="row"><h2>Parceladas</h2><span class="pill neutral">'+di.length+(di.length===1?' dívida':' dívidas')+'</span></div>'+
     '<div class="tiles3" style="margin:12px 0 4px">'+
     '<div class="tile"><small>Parcelas por mês</small><b class="num">'+M(totParc)+'</b></div>'+
     '<div class="tile"><small>Saldo total</small><b class="num">'+M(totSaldo)+'</b></div>'+
     '<button class="tile" data-a="debt-open" data-id="'+esc(prox.id)+'"><small>Próxima a vencer</small><b>'+fmtD(pnd.date)+'</b></button></div>'+
     '<div class="seg" style="margin:10px 0 4px" role="group" aria-label="Ordenar parceladas">'+
     [['venc','Vencimento'],['juros','Maior juro'],['saldo','Maior saldo']].map(function(o){
       return '<button data-a="di-sort" data-v="'+o[0]+'" aria-pressed="'+(ord===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'+
     '<div>'+shD.map(function(d){return cardDia(d,now)}).join('')+'</div>'+
     (di.length>5&&!ui.diAll?'<button class="btn block" data-a="all" data-v="diAll">Ver tudo ('+di.length+')</button>':'')+'</section>'}
  if(at.length)html+=idadeHTML(at,now);
  html+=quitadasHTML();
  html+='<details class="flat"><summary>'+ic('shield','md')+'Como negociar com segurança</summary><ul class="small" style="padding-left:20px;margin:0;display:flex;flex-direction:column;gap:8px"><li>Use só canais oficiais: app ou site do Serasa Limpa Nome ou do próprio credor. Desconfie de link recebido por mensagem.</li><li>Confira o valor, a data do acordo e se o pagamento quita a dívida toda.</li><li>Pague só pelo boleto ou Pix gerado no canal oficial e guarde o comprovante.</li><li>O credor tem até 5 dias úteis para dar baixa na negativação. Acompanhe seu CPF.</li></ul></details>';
  return html;
}
function idadeHTML(at,now){
  var withD=at.filter(function(d){return mesesDesde(d.desde,now)!==null}).sort(function(a,b){return mesesDesde(b.desde,now)-mesesDesde(a.desde,now)});
  if(!withD.length)return '';
  var maxA=Math.max(72,mesesDesde(withD[0].desde,now)),top=Math.ceil(maxA*1.05/12)*12,vis=ui.idAll?withD:withD.slice(0,5);
  return '<section class="card"><h2>Idade das dívidas</h2><p class="xs muted">A marca indica 5 anos, o limite da negativação.</p>'+vis.map(function(d){
    var m=mesesDesde(d.desde,now),old=m>=60;
    return '<div class="age-row"><div class="age-top"><b>'+esc(d.nome)+'</b><span class="num small">'+ageText(m)+'</span></div><div class="bar" role="img" aria-label="'+esc(d.nome)+': '+ageText(m)+'">'+fill(Math.max(m/top*100,1.5),old?'old':'')+'<span class="tick" style="left:'+(60/top*100)+'%"></span></div></div>';
  }).join('')+(withD.length>5&&!ui.idAll?'<button class="btn block" data-a="all" data-v="idAll">Ver tudo ('+withD.length+')</button>':'')+'</section>';
}
function planoHTML(){
  var at=atrasoDebts();
  if(!at.length)return '<section class="card">'+empty('Sem dívidas em atraso','Cadastre as dívidas do nome sujo para montar o plano de quitação.','Adicionar dívida','debt-add')+'</section>';
  return estrategiasHTML()+'<section class="card"><h2>Quanto você pode pagar?</h2><div class="grid2"><div class="field"><label for="pl-verba">Por mês</label><input type="text" inputmode="decimal" id="pl-verba" data-f="verba" value="'+toInput(cts(state.verba))+'" placeholder="R$ 0,00"></div><div class="field"><label for="pl-agora">Tenho agora</label><input type="text" inputmode="decimal" id="pl-agora" data-f="agora" value="'+toInput(cts(state.agora))+'" placeholder="R$ 0,00"></div></div><button class="btn soft sm" data-a="usa-sobra" style="align-self:flex-start">Usar a sobra do mês</button></section><div id="plan-out">'+planOutHTML()+'</div>';
}
function planOutHTML(){
  var at=atrasoDebts(),now=new Date(),vC=cts(state.verba),aC=cts(state.agora),p=planoAtraso(at,vC,aC,now);
  var pays=p.ordem.filter(function(x){return x.mes}).length,disp=vC+aC;
  var h='<section class="card"><div class="eyebrow">Nome limpo em</div>'+(p.fim!==null?'<div class="big" style="font-size:34px">'+esc(monthLabel(p.fim-1))+'</div><p class="small muted">Em '+fmtDur(p.fim)+'. '+pays+' de '+p.ordem.length+' dívidas cobertas, economia de '+M(p.econPaga)+'.</p>':
    '<div class="big" style="font-size:28px">'+(disp>0?'Ainda não zera':'Defina um valor')+'</div><p class="small muted">'+(disp>0?'Com esse valor '+pays+' de '+p.ordem.length+' dívidas cabem em 10 anos. Aumente o valor por mês ou o que você tem agora.':'Informe quanto pode pagar por mês ou quanto tem agora.')+'</p>')+'</section>';
  p.perdidas.forEach(function(x){h+='<div class="card" style="padding:14px">'+pill('warn','alert','Oferta em risco')+'<p class="small" style="margin-top:8px">'+esc(x.d.nome)+': a oferta vale até '+fmtD(pDate(x.d.venc))+', mas '+(x.mes?'o plano só paga em '+monthLabel(x.mes-1):'a verba atual não cobre')+'. Tente renegociar o prazo ou aumente o valor.</p></div>'});
  p.expiradas.forEach(function(x){h+='<div class="card" style="padding:14px">'+pill('neutral','cal','Oferta vencida')+'<p class="small" style="margin-top:8px">'+esc(x.d.nome)+': a data da oferta já passou. Confirme o valor atualizado antes de pagar.</p></div>'});
  /* limpar em 3, 6, 12 */
  if(p.total<=aC){h+='<section class="card"><p class="small">O valor que você tem agora já cobre tudo.</p></section>'}
  else{h+='<section class="card"><h2>Limpar o nome em…</h2><div class="tiles">'+[3,6,12].map(function(n){var v=verbaPara(at,aC,n,now);return '<div class="tile"><small>'+n+' meses</small><b>'+(v>0?M(v):'Já cobre')+'</b><small>'+(v>0?'por mês':'')+'</small></div>'}).join('')+'</div></section>'}
  /* ordem */
  var ord=p.ordem,shO=ui.planAll?ord:ord.slice(0,5);
  h+='<section class="card"><h2>Ordem recomendada</h2><p class="xs muted">Ofertas que vencem logo primeiro, depois as mais baratas. As com mais de 5 anos ficam por último.</p><ul class="list">'+shO.map(function(x,i){
    var why=[],vd=pDate(x.d.venc);if(x.dl!==null&&x.dl>=0)why.push('oferta até '+fmtD(vd));if(x.old)why.push('mais de 5 anos: confira o CPF antes de pagar');if(!(cts(x.d.quit)>0))why.push('sem oferta: procure desconto');
    return '<li class="row" style="align-items:flex-start"><span class="rank">'+(i+1)+'</span><div style="flex:1;min-width:0"><div class="row"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(x.d.nome)+'</b><span class="num" style="font:700 15px var(--fd)">'+M(x.cost)+'</span></div><div class="meta">'+(x.econ>0?pill('ok','check','economia '+M(x.econ)):'')+'<span>'+(x.mes?'pagar em '+monthLabel(x.mes-1):'fora do plano com o valor atual')+'</span></div>'+(why.length?'<p class="xs muted">'+esc(why.join(' · '))+'</p>':'')+'</div></li>'}).join('')+'</ul>'+(ord.length>5&&!ui.planAll?'<button class="btn block" data-a="all" data-v="planAll">Ver tudo ('+ord.length+')</button>':'')+'</section>';
  /* cronograma */
  h+='<details class="flat"><summary>'+ic('cal','md')+'Cronograma mês a mês</summary>'+(p.months.length?'<table class="tbl"><thead><tr><th>Mês</th><th>Paga</th><th>Total</th></tr></thead><tbody>'+p.months.slice(0,12).map(function(m){return '<tr><td>'+esc(monthLabel(m.m-1))+'</td><td style="text-align:right">'+(m.pagos.length?m.pagos.map(function(x){return esc(x.d.nome)}).join(', '):'só acumula')+'</td><td class="num">'+M(m.gasto)+'</td></tr>'}).join('')+'</tbody></table>'+(p.months.length>12?'<p class="xs muted">Mostrando os primeiros 12 meses.</p>':''):'<p class="small muted">Defina um valor para ver o cronograma.</p>')+'</details>';
  /* e se */
  h+='<details class="flat"><summary>'+ic('spark','md')+'E se eu juntar mais?</summary><div class="field"><label for="pl-what">Valor extra por mês</label><input type="text" inputmode="decimal" id="pl-what" data-f="what" placeholder="R$ 0,00" value="'+esc(ui.what||'')+'"></div><div id="what-out" class="small">'+whatHTML()+'</div></details>';
  /* evolução */
  if(p.months.length>=2){h+='<details class="flat"><summary>'+ic('trend','md')+'Evolução do que falta pagar</summary>'+lineChart(p.curve)+'</details>'}
  return h;
}
function whatHTML(){
  var x=parseMoney(ui.what||'');if(!(x>0))return '<span class="muted">Digite um valor para ver quanto o prazo encurta.</span>';
  var at=atrasoDebts(),now=new Date(),a=planoAtraso(at,cts(state.verba),cts(state.agora),now),b=planoAtraso(at,cts(state.verba)+x,cts(state.agora),now);
  if(b.fim===null)return 'Mesmo com mais '+M(x)+' por mês, nem todas as dívidas cabem em 10 anos.';
  if(a.fim===null)return 'Com mais '+M(x)+' por mês o nome fica limpo em <b>'+esc(monthLabel(b.fim-1))+'</b> ('+fmtDur(b.fim)+').';
  var dm=a.fim-b.fim;return 'Com mais '+M(x)+' por mês o nome fica limpo em <b>'+esc(monthLabel(b.fim-1))+'</b>'+(dm>0?', '+fmtDur(dm)+' antes.':'.');
}
function lineChart(vals){
  var W=320,H=140,pl=8,pr=8,pt=10,pb=18,n=vals.length,max=Math.max.apply(null,vals)||1,pts=vals.map(function(v,i){return[pl+(W-pl-pr)*i/(n-1),pt+(H-pt-pb)*(1-v/max)]});
  var line=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ');
  return '<div class="chart" data-v="'+esc(JSON.stringify(vals))+'"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Quanto falta pagar mês a mês'+(prefs.hide?'':' de '+nf.format(vals[0]/100)+' até zero')+'. Toque para ver o valor."><path d="M'+pts[0][0]+','+(H-pb)+' L'+line.replace(/ /g,' L')+' L'+pts[n-1][0]+','+(H-pb)+'Z" fill="var(--accent)" opacity=".12"/><polyline points="'+line+'" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><line class="cx" x1="0" x2="0" y1="'+pt+'" y2="'+(H-pb)+'" stroke="var(--muted)" stroke-width="1" style="display:none"/><text x="'+pl+'" y="'+(H-3)+'" font-size="10" fill="var(--muted)">Hoje</text><text x="'+(W-pr)+'" y="'+(H-3)+'" font-size="10" fill="var(--muted)" text-anchor="end">Mês '+(n-1)+'</text></svg><div class="chart-tip" hidden></div></div>';
}
/* detalhe e formulário da dívida */
function debtSheet(d){
  var now=new Date(),h='';
  if(d.situ==='atraso'){
    var pg=payoffC(d),eco=econC(d),age=mesesDesde(d.desde,now),v=pDate(d.venc),cad=cadastroInfo(d,now);
    h='<div class="stats l"><div><dt>Para quitar</dt><dd class="num">'+M(pg)+'</dd></div><div><dt>Economia</dt><dd class="num" style="color:var(--ok)">'+M(eco)+'</dd></div><div><dt>Cobrado hoje</dt><dd class="num">'+M(cts(d.saldo))+'</dd></div><div><dt>Valor original</dt><dd class="num">'+(d.orig>0?M(cts(d.orig)):'—')+'</dd></div></div>'+
     '<div class="meta">'+(age!==null?'<span>'+ageText(age)+' em atraso (desde '+fmtYM(d.desde)+')</span>':'')+(v?pill('neutral','cal','oferta até '+fmtD(v)):'')+'</div>'+
     (cad?'<div class="card" style="box-shadow:none;background:var(--'+(cad.old?'warn':'accent')+'-soft);border-color:transparent;padding:14px;margin:0"><p class="small">'+esc(cad.t)+'</p></div>':'')+
     (d.acordo?acordoSheetHTML(d):'<button class="btn primary block" data-a="debt-paid" data-id="'+esc(d.id)+'">'+ic('check','md')+'Paguei '+M(pg)+'</button><div class="btn-row"><button class="btn soft" data-a="acordo-new" data-id="'+esc(d.id)+'">Registrar acordo parcelado</button><button class="btn soft" data-a="parcial" data-id="'+esc(d.id)+'">Pagar parte</button></div>')+
     (!d.acordo&&d.jurosAtraso>0?'<p class="small muted">Sem acordo, essa dívida cresce cerca de <b class="num">'+M(Math.round(cts(d.saldo)*d.jurosAtraso/100))+'</b> por mês.</p>':'');
  } else {
    var nd=nextDueD(d,now);
    h='<div class="stats l"><div><dt>Saldo devedor</dt><dd class="num">'+M(cts(d.saldo))+'</dd></div><div><dt>Parcela</dt><dd class="num">'+M(cts(d.parcela))+'</dd></div><div><dt>Juros</dt><dd>'+pf.format(d.juros)+'% ao mês</dd></div><div><dt>Próximo vencimento</dt><dd>'+fmtD(nd.date)+'</dd></div></div>'+
     (d.restantes!==null?'<p class="small muted">'+d.restantes+(d.restantes===1?' parcela restante.':' parcelas restantes.')+'</p>':'')+
     (cts(d.parcela)<=Math.round(cts(d.saldo)*d.juros/100)&&d.saldo>0?'<div class="card" style="box-shadow:none;background:var(--warn-soft);border-color:transparent;padding:14px;margin:0"><p class="small">Atenção: a parcela não cobre os juros do mês ('+M(Math.round(cts(d.saldo)*d.juros/100))+'), então o saldo tende a crescer. Vale renegociar ou adiantar um valor.</p></div>':'')+
     '<button class="btn primary block" data-a="pay-inst" data-id="'+esc(d.id)+'">'+ic('check','md')+'Registrar pagamento da parcela</button>'+adiantaHTML(d);
  }
  h+='<div class="btn-row"><button class="btn" data-a="debt-edit" data-id="'+esc(d.id)+'">Editar</button><button class="btn danger" data-a="debt-del" data-id="'+esc(d.id)+'">Excluir</button></div>';
  openSheet(d.nome,h);
}
function debtForm(d){
  var at=d?d.situ==='atraso':true,vv='';
  if(d){if(d.venc)vv=d.venc;else if(d.situ!=='atraso')vv=iso(nextDueD(d,new Date()).date)}
  ui.editDebt=d?d.id:null;
  var h='<div class="field"><label for="df-situ">Situação</label><select id="df-situ" data-f="situ"><option value="atraso"'+(at?' selected':'')+'>Em atraso (nome sujo)</option><option value="dia"'+(at?'':' selected')+'>Parcelada, em dia</option></select></div>'+
   '<div class="field"><label for="df-nome">Credor ou nome da dívida</label><input type="text" id="df-nome" maxlength="60" autocomplete="off" value="'+esc(d?d.nome:'')+'" placeholder="Ex.: Loja X"></div>'+
   '<div class="field"><label for="df-tipo">Tipo</label><select id="df-tipo">'+TIPOS.map(function(t){return '<option'+(d&&d.tipo===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></div>'+
   '<div class="grid2"><div class="field"><label for="df-saldo" id="df-lsaldo">'+(at?'Valor cobrado hoje':'Saldo devedor')+'</label><input type="text" inputmode="decimal" id="df-saldo" value="'+(d?toInput(cts(d.saldo)):'')+'" placeholder="R$ 0,00"></div>'+
   '<div class="field" data-g="atraso"><label for="df-orig">Valor original</label><input type="text" inputmode="decimal" id="df-orig" value="'+(d?toInput(cts(d.orig)):'')+'" placeholder="Opcional"></div>'+
   '<div class="field" data-g="atraso"><label for="df-quit">Valor para quitar</label><input type="text" inputmode="decimal" id="df-quit" value="'+(d?toInput(cts(d.quit)):'')+'" placeholder="Oferta com desconto"></div>'+
   '<div class="field" data-g="atraso"><label for="df-desde">Atrasada desde</label><input type="month" id="df-desde" value="'+esc(d?d.desde:'')+'"></div>'+
   '<div class="field" data-g="dia"><label for="df-parcela">Parcela mensal</label><input type="text" inputmode="decimal" id="df-parcela" value="'+(d&&d.situ!=='atraso'?toInput(cts(d.parcela)):'')+'" placeholder="R$ 0,00"></div>'+
   '<div class="field" data-g="dia"><label for="df-juros">Juros (% ao mês)</label><input type="text" inputmode="decimal" id="df-juros" value="'+(d&&d.situ!=='atraso'?String(d.juros).replace('.',','):'')+'" placeholder="Ex.: 4,2"></div>'+
   '<div class="field"><label for="df-venc" id="df-lvenc">'+(at?'Oferta vale até':'Próximo vencimento')+'</label><input type="date" id="df-venc" value="'+esc(vv)+'"></div>'+
   '<div class="field" data-g="dia"><label for="df-rest">Parcelas restantes</label><input type="text" inputmode="numeric" id="df-rest" value="'+(d&&d.restantes!==null&&d.situ!=='atraso'?d.restantes:'')+'" placeholder="Opcional"></div></div>'+
   '<div class="field" data-g="atraso"><label for="df-juratr">Juros enquanto não paga (% ao mês, opcional)</label><input type="text" inputmode="decimal" id="df-juratr" value="'+(d&&d.jurosAtraso?String(d.jurosAtraso).replace('.',','):'')+'" placeholder="Se souber, ex.: 2,5"><span class="hint">Serve só para estimar quanto ela cresce por mês sem acordo.</span></div>'+
   '<label class="check" data-g="atraso"><input type="checkbox" id="df-neg"'+((d?d.neg:true)?' checked':'')+'> Está negativada (Serasa ou SPC)</label>'+
   '<p class="err" id="df-err" hidden></p><button class="btn primary block" data-a="debt-save">Salvar dívida</button>';
  openSheet(d?'Editar dívida':'Nova dívida',h);toggleSitu();
}
function toggleSitu(){
  var s=qs('#df-situ');if(!s)return;var at=s.value==='atraso';
  qsa('[data-g]',qs('#sheet-b')).forEach(function(e){e.style.display=(e.dataset.g==='atraso')===at?'':'none'});
  var l=qs('#df-lsaldo');if(l)l.textContent=at?'Valor cobrado hoje':'Saldo devedor';
  var v=qs('#df-lvenc');if(v)v.textContent=at?'Oferta vale até':'Próximo vencimento';
}
function saveDebt(){
  var at=qs('#df-situ').value==='atraso',err=[],nome=qs('#df-nome').value.trim(),saldo=parseMoney(qs('#df-saldo').value),venc=qs('#df-venc').value;
  var v={nome:nome,tipo:qs('#df-tipo').value,situ:at?'atraso':'dia',venc:venc};
  if(!nome)err.push('Dê um nome para a dívida.');
  if(venc&&!pDate(venc))err.push('Escolha uma data válida.');
  if(at){var orig=parseMoney(qs('#df-orig').value),quit=parseMoney(qs('#df-quit').value),desde=qs('#df-desde').value;
    if(!(saldo>0)&&orig>0)saldo=orig;if(!(saldo>0))err.push('Informe o valor da dívida (o atual ou o original).');
    if(quit>0&&saldo>0&&quit>saldo)err.push('O valor para quitar não pode ser maior que o cobrado.');
    v.saldo=(saldo||0)/100;v.orig=orig>0?orig/100:0;v.quit=quit>0?quit/100:0;v.desde=RX_YM.test(desde)?desde:'';v.parcela=0;v.juros=0;v.restantes=null;v.neg=qs('#df-neg').checked;var ja=Number(String(qs('#df-juratr').value).replace(',','.'));v.jurosAtraso=isFinite(ja)&&ja>0?ja:0;var oldD=ui.editDebt?findDebt(ui.editDebt):null;v.acordo=oldD?oldD.acordo:null}
  else{var parc=parseMoney(qs('#df-parcela').value),jur=Number(String(qs('#df-juros').value).replace(',','.')),rs=qs('#df-rest').value.trim();
    if(!(saldo>0))err.push('Informe o saldo devedor.');if(!(parc>0))err.push('Informe a parcela mensal.');if(!(jur>=0))err.push('Informe os juros ao mês (pode ser 0).');if(!pDate(venc))err.push('Escolha a data do próximo vencimento.');
    v.saldo=(saldo||0)/100;v.parcela=(parc||0)/100;v.juros=isFinite(jur)?jur:0;v.restantes=rs===''?null:Math.max(0,parseInt(rs,10)||0);v.orig=0;v.quit=0;v.desde='';v.neg=false}
  if(err.length){var e=qs('#df-err');e.textContent=err.join(' ');e.hidden=false;return}
  v.dia=pDate(venc)?+venc.slice(8,10):1;var id=ui.editDebt;
  mutate('Dívida salva',function(){
    if(id)state.debts=state.debts.map(function(d){return d.id===id?cleanDebt(Object.assign({},v,{id:d.id,exemplo:false})):d});
    else state.debts.push(cleanDebt(Object.assign({},v,{id:uid(),exemplo:false})));
  });
}
function payOff(id){
  var d=state.debts.filter(function(x){return x.id===id})[0];if(!d)return;
  var pg=payoffC(d),eco=econC(d);
  mutate('Quitada! '+(eco>0?'Economia de '+M(eco)+'. ':'')+'O credor tem até 5 dias úteis para dar baixa.',function(){
    state.quitadas.unshift({n:d.nome.slice(0,60),p:pg/100,e:eco/100,t:Date.now(),chk:{baixa:0,cpf:0,limpo:0}});ui.celebra='Mais uma quitada: '+d.nome+'.'+(eco>0?' Economia de '+M(eco)+'.':'');state.quitadas.length=Math.min(state.quitadas.length,50);
    state.debts=state.debts.filter(function(x){return x.id!==id});ui.pulse=true});
}
function payInst(id){
  var d=state.debts.filter(function(x){return x.id===id})[0];if(!d)return;
  mutate('Parcela paga e lançada em Gastos',function(){
    var hoje=new Date();state.tx.push({id:uid(),tipo:'despesa',desc:('Parcela: '+d.nome).slice(0,60),valor:d.parcela,cat:'Outros',mes:hoje.getFullYear()+'-'+pad(hoje.getMonth()+1),dia:hoje.getDate(),rec:false,meses:0,dv:d.id,exemplo:false});
    var novo=d.saldo*(1+d.juros/100)-d.parcela;
    if(novo<=0.005){state.debts=state.debts.filter(function(x){return x.id!==id});ui.pulse=true}
    else{d.saldo=Math.round(novo*100)/100;if(d.restantes!==null)d.restantes=Math.max(0,d.restantes-1);var pv=pDate(d.venc);if(pv)d.venc=iso(addMonthClamp(pv.getFullYear(),pv.getMonth(),d.dia||pv.getDate(),1));d.exemplo=false}
  });
}

function payAcordo(id){
  var d=findDebt(id);if(!d||!d.acordo)return;
  var prox=C.acordoProxima(d,new Date());if(!prox)return;
  var ultimo=prox.tipo==='parcela'&&d.acordo.pagas+1>=d.acordo.n&&(d.acordo.entradaPaga||!(d.acordo.entrada>0));
  mutate(ultimo?'Acordo cumprido e dívida quitada! 🏆':'Pagamento do acordo registrado',function(){
    var dd=findDebt(id),hoje=new Date();
    state.tx.push({id:uid(),tipo:'despesa',desc:((prox.tipo==='entrada'?'Entrada do acordo: ':'Acordo: ')+dd.nome).slice(0,60),valor:prox.valor/100,cat:'Outros',mes:hoje.getFullYear()+'-'+pad(hoje.getMonth()+1),dia:hoje.getDate(),rec:false,meses:0,dv:'ac:'+id,exemplo:false});
    if(prox.tipo==='entrada')dd.acordo.entradaPaga=true;else dd.acordo.pagas++;
    dd.exemplo=false;
    if(dd.acordo.pagas>=dd.acordo.n&&(dd.acordo.entradaPaga||!(dd.acordo.entrada>0))){
      var eco=Math.max(0,cts(dd.saldo)-C.acordoTotalC(dd));
      state.quitadas.unshift({n:dd.nome.slice(0,60),p:C.acordoTotalC(dd)/100,e:eco/100,t:Date.now(),chk:{baixa:0,cpf:0,limpo:0}});
      state.quitadas.length=Math.min(state.quitadas.length,50);
      ui.celebra='Acordo cumprido: '+dd.nome+' quitada.'+(eco>0?' Economia de '+M(eco)+'.':'');
      state.debts=state.debts.filter(function(x){return x.id!==id});ui.pulse=true;
    }
  });
}
/* ====================== Investir ====================== */
function viewInvestir(){
  var at=atrasoDebts(),cheap=cheapDebts(),meta=custoMensal()*state.reservaMeses,rc=cts(state.reserva);
  var d1=meta>0&&rc>=meta,d2=at.length===0&&cheap.length===0;
  var cur=!d1?1:(!d2?2:3),open=ui.inv||cur;
  function step(n,ico,title,sub,done,body){
    var isC=n===cur,isO=n===open;
    return '<div class="step'+(isC?' cur':'')+'"><button class="step-h" data-a="inv-step" data-v="'+n+'" aria-expanded="'+isO+'"><span class="cat-ic">'+ic(ico)+'</span><span class="t"><b>'+n+'. '+title+'</b><div class="xs muted">'+sub+'</div></span>'+(done?pill('ok','check','Feito'):(isC?pill('accent','','Agora'):''))+ic(isO?'chd':'chr','md')+'</button>'+(isO?'<div class="step-b">'+body+'</div>':'')+'</div>';
  }
  var b1='<p class="small muted">Reserva de emergência é um dinheiro separado para imprevistos, como perder a renda ou um conserto urgente. Fica em algo seguro e de resgate rápido.</p><div id="res-out">'+resHTML()+'</div>'+
    '<div class="field"><label for="in-res">Já tenho guardado</label><input type="text" inputmode="decimal" id="in-res" data-f="reserva" value="'+toInput(rc)+'" placeholder="R$ 0,00"></div>'+
    '<div class="seg" style="margin:0" role="group" aria-label="Meta da reserva">'+[3,6,12].map(function(n){return '<button data-a="res-meses" data-v="'+n+'" aria-pressed="'+(state.reservaMeses===n)+'">'+n+' meses</button>'}).join('')+'</div>';
  var b2=(d2?'<p class="small">Nenhuma dívida em atraso nem com juro acima do que a renda fixa rende. Boa posição.</p>':
    '<p class="small muted">Dívida cara custa mais do que qualquer investimento seguro rende. Quitar primeiro costuma valer mais do que investir.</p>'+(at.length?'<p class="small">'+pill('bad','alert',at.length+(at.length===1?' em atraso':' em atraso'))+'</p>':'')+(cheap.length?cheap.map(function(d){return '<p class="small">'+esc(d.nome)+' cobra <b>'+pf.format(d.juros)+'% ao mês</b>.</p>'}).join(''):''))+'<button class="btn soft" data-a="tab" data-v="dividas">Ver dívidas</button>';
  var b3='<p class="small muted">Renda fixa são aplicações em que você já sabe a regra de rendimento, como Tesouro Direto e CDB. Simule quanto seus aportes poderiam render.</p><div class="grid2"><div class="field"><label for="in-ap">Aporte mensal</label><input type="text" inputmode="decimal" id="in-ap" data-f="aporte" value="'+toInput(cts(state.aporte))+'" placeholder="R$ 0,00"></div><div class="field"><label for="in-anos">Prazo (anos)</label><input type="text" inputmode="numeric" id="in-anos" data-f="anos" value="'+state.anos+'"></div></div>'+
    '<div class="field"><label for="in-taxa">Rendimento bruto (% ao ano)</label><input type="text" inputmode="decimal" id="in-taxa" data-f="taxa" value="'+String(state.taxaBruta).replace('.',',')+'"><span class="hint">Sugestão: a Selic, que era 13,75% ao ano nas últimas decisões que consegui confirmar (2026). Confira o valor atual no site do Banco Central. Taxa maior que a Selic não é garantia de nada.</span></div><div id="sim-out">'+simHTML()+'</div>';
  return topbar('Investir')+'<p class="small muted" style="margin:-4px 0 14px">Passo a passo em 3 etapas. O conteúdo é educativo, não recomenda produtos específicos.</p>'+
    step(1,'shield','Reserva de emergência','Primeiro, uma base segura',d1,b1)+step(2,'debt','Quitar dívidas caras','Juro de dívida pesa mais que rendimento',d2,b2)+step(3,'trend','Renda fixa','Fazer o dinheiro render com segurança',false,b3)+progressoHTML()+metasHTML()+ativosHTML();
}
function resHTML(){
  var meta=custoMensal()*state.reservaMeses,rc=cts(state.reserva);
  if(!(meta>0))return '<p class="small muted">Registre seus gastos para o app calcular a meta da reserva.</p>';
  var p=clamp(rc/meta*100,0,100);
  return '<div class="row"><span class="num"><b>'+Math.round(p)+'%</b> de '+M(meta)+'</span>'+(p>=100?pill('ok','check','Completa'):pill('neutral','','Faltam '+M(meta-rc)))+'</div><div class="bar">'+'<i class="fill '+(p>=100?'ok':'')+'" style="width:'+p+'%"></i></div><p class="xs muted">Meta de '+state.reservaMeses+' meses dos seus gastos e parcelas ('+M(custoMensal())+' por mês).</p>';
}
function simHTML(){
  var ap=cts(state.aporte),r=simulaRF(ap,state.anos,state.taxaBruta);
  if(!(ap>0))return '<p class="small muted">Informe um aporte mensal para ver a simulação.</p>';
  return '<div class="card" style="background:var(--accent-soft);border-color:transparent;box-shadow:none;margin:0"><div class="eyebrow">Em '+state.anos+(state.anos>1?' anos':' ano')+' você teria, já sem IR</div><div class="big" style="font-size:36px;color:var(--accent)">'+M(r.liquido)+'</div><div class="row small"><span class="muted">Ganho líquido</span><b class="num" style="color:var(--ok)">'+M(r.ganho)+'</b></div><div class="row small"><span class="muted">Total aportado</span><b class="num">'+M(r.aportado)+'</b></div></div>'+
   '<p class="xs muted">Premissas: aportes no fim de cada mês; taxa bruta constante de '+pf.format(state.taxaBruta)+'% ao ano; IR da renda fixa pela tabela regressiva de cada aporte (22,5% até 180 dias, 20% até 360, 17,5% até 720, 15% acima); sem IOF, sem taxas de custódia e sem inflação. LCI, LCA e poupança têm outras regras. É uma simulação educativa: não promete rentabilidade nem recomenda investimento.</p>';
}

/* ====================== Importar extrato (lógica do app anterior) ====================== */
var impNorm=C.impNorm,impCat=C.impCat,impNum=C.impNum,impDate=C.impDate,impParse=C.impParse,impBuild=C.impBuild;
function impDecode(buf){var t='';try{t=new TextDecoder('utf-8').decode(buf)}catch(e){return ''}if(t.indexOf('�')>=0){try{t=new TextDecoder('windows-1252').decode(buf)}catch(e){}}return t}
function impSheetHTML(){
  var im=ui.imp,rows=im.rows,sel=rows.filter(function(r){return r.sel});
  var dsp=sum(sel.filter(function(r){return r.tipo==='despesa'}),function(r){return cts(r.valor)}),rec=sum(sel.filter(function(r){return r.tipo==='receita'}),function(r){return cts(r.valor)});
  var dups=rows.filter(function(r){return r.dup}).length,igns=rows.filter(function(r){return r.ign&&!r.dup}).length;
  var shown=rows.slice(0,ui.impLimit||50);
  return '<p class="small"><b>'+rows.length+'</b> linhas lidas, <b>'+sel.length+'</b> marcadas (gastos '+M(dsp)+', receitas '+M(rec)+').'+(dups?' '+dups+' já estavam lançadas e vieram desmarcadas.':'')+(igns?' '+igns+' parecem pagamento de fatura, saldo ou aplicação e vieram desmarcadas.':'')+'</p>'+
   (im.parsed.explicit?'':'<div class="field"><label for="imp-conv">No seu arquivo, os gastos aparecem como números…</label><select id="imp-conv" data-f="imp-conv"><option value="neg"'+(im.conv==='neg'?' selected':'')+'>Negativos (ex.: -45,90)</option><option value="pos"'+(im.conv==='pos'?' selected':'')+'>Positivos (ex.: 45,90)</option></select><span class="hint">Extratos de conta costumam trazer gastos negativos; faturas de cartão, positivos.</span></div>')+
   '<ul class="list">'+shown.map(function(r,i){
     var opts=(r.tipo==='receita'?CATS_R:CATS_D.map(function(c){return c[0]})).map(function(c){return '<option'+(c===r.cat?' selected':'')+'>'+esc(c)+'</option>'}).join('');
     return '<li style="opacity:'+(r.sel?1:.55)+'"><div class="row" style="align-items:flex-start"><label class="check" style="min-height:44px;flex:1;min-width:0;align-items:flex-start"><input type="checkbox" data-f="imp-sel" data-i="'+i+'"'+(r.sel?' checked':'')+' aria-label="Importar esta linha"><span style="min-width:0"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(r.desc)+'</b><br><small class="muted">'+pad(r.dia)+'/'+r.ym.slice(5,7)+(r.dup?' · já lançado':'')+(r.ign&&!r.dup?' · parece fatura ou saldo':'')+'</small></span></label><b class="num" style="color:var(--'+(r.tipo==='receita'?'ok':'fg')+')">'+(r.tipo==='receita'?'+ ':'− ')+M(cts(r.valor))+'</b></div><select data-f="imp-cat" data-i="'+i+'" aria-label="Categoria" style="margin-top:6px;height:44px">'+opts+'</select></li>'}).join('')+'</ul>'+
   (rows.length>shown.length?'<button class="btn block" data-a="imp-more">Mostrar mais linhas ('+shown.length+' de '+rows.length+')</button>':'')+
   '<button class="btn primary block" data-a="imp-ok"'+(sel.length?'':' disabled')+'>Importar '+sel.length+(sel.length===1?' lançamento':' lançamentos')+'</button>';
}

/* ====================== Ajustes, backup ====================== */
function hasExemplos(){return state.rendaExemplo||state.extraExemplo||state.exemploInv||state.orcExemplo||state.debts.some(function(d){return d.exemplo})||state.tx.some(function(t){return t.exemplo})||state.metas.some(function(m){return m.exemplo})||state.ativos.some(function(a){return a.exemplo})}
function settingsHTML(){
  return '<div><div class="eyebrow" style="margin-bottom:6px">Aparência</div><div class="seg" style="margin:0" role="group" aria-label="Tema">'+[['auto','Automático'],['claro','Claro'],['escuro','Escuro']].map(function(t){return '<button data-a="tema" data-v="'+t[0]+'" aria-pressed="'+(prefs.tema===t[0])+'">'+t[1]+'</button>'}).join('')+'</div></div>'+
   '<button class="btn block" data-a="renda" style="justify-content:space-between"><span>Renda mensal base</span><b class="num">'+M(cts(state.renda))+'</b></button>'+
   '<div><div class="eyebrow" style="margin-bottom:6px">Backup</div><div class="btn-row"><button class="btn soft" data-a="exp-json">'+ic('down','md')+'Exportar</button><button class="btn soft" data-a="imp-json">'+ic('up','md')+'Importar</button></div><button class="btn block" style="margin-top:8px" data-a="rest-ant">'+ic('up','md')+'Recuperar dados anteriores à importação</button><button class="btn block" style="margin-top:8px" data-a="exp-csv">'+ic('down','md')+'Exportar gastos (CSV)</button></div>'+
   '<p class="xs muted">'+backupStatusText()+' Seus dados ficam só neste aparelho, no navegador. Se limpar os dados do navegador ou trocar de celular, eles não vêm junto.</p>'+
   '<div><div class="eyebrow" style="margin-bottom:6px">Lembretes e proteção</div><button class="btn block" data-a="exp-ics">'+ic('cal','md')+'Exportar vencimentos para o calendário (.ics)</button>'+
   '<button class="btn block" style="margin-top:8px" data-a="notif-tog" aria-pressed="'+prefs.notif+'">'+ic('alert','md')+(prefs.notif?'Lembretes no aparelho: ligados':'Ligar lembretes no aparelho')+'</button>'+
   '<p class="xs muted">Sem servidor, o lembrete só aparece quando você abre o app. Para aviso garantido, use o calendário (.ics).</p>'+
   '<button class="btn block" data-a="pin-open">'+ic('shield','md')+(prefs.pin?'PIN de abertura: ligado (trocar ou desligar)':'Proteger com PIN ao abrir')+'</button></div>'+
   (hasExemplos()?'<button class="btn block" data-a="rm-ex">Remover dados de exemplo</button>':'')+
   '<button class="btn danger block" data-a="wipe">Apagar todos os dados</button>';
}
function download(name,data,type){try{var u=URL.createObjectURL(new Blob([data],{type:type})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);return true}catch(e){toast('Não consegui salvar o arquivo neste aparelho.');return false}}
function csvCell(v){var t=String(v);return /[";\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t}
function expCsv(){
  var rows=[['Mês','Dia','Tipo','Descrição','Categoria','Valor','Repete todo mês','Meses']].concat(state.tx.slice().sort(function(a,b){return a.mes<b.mes?-1:(a.mes>b.mes?1:0)}).map(function(t){return[t.mes,t.dia||'',t.tipo,t.desc,t.cat,(Math.round(t.valor*100)/100).toFixed(2).replace('.',','),t.rec?'sim':'não',t.rec&&t.meses?t.meses:'']}));
  if(download('gastos.csv','﻿'+rows.map(function(r){return r.map(csvCell).join(';')}).join('\r\n'),'text/csv;charset=utf-8'))toast('Arquivo gerado');
}

/* ====================== Render ====================== */
var NAV=[['inicio','Início','home'],['gastos','Gastos','wallet'],['add','','plus'],['dividas','Dívidas','debt'],['investir','Investir','trend']];
function renderNav(){
  qs('#nav').innerHTML=NAV.map(function(n){if(n[0]==='add')return '<button class="fab" data-a="add" aria-label="Novo lançamento">'+ic('plus')+'</button>';
    var badge=n[0]==='dividas'?C.proximosVencimentos(state,new Date(),7).length:0;
    return '<button data-a="tab" data-v="'+n[0]+'"'+(ui.tab===n[0]?' aria-current="page"':'')+' aria-label="'+n[1]+(badge?' ('+badge+' vencendo em até 7 dias)':'')+'">'+ic(n[2])+n[1]+(badge?'<span class="nav-badge">'+badge+'</span>':'')+'</button>'}).join('');
}
function renderAll(anim){
  ui.anim=!!anim&&!reduced();
  var v=qs('#view');
  v.innerHTML=ui.tab==='gastos'?viewGastos():(ui.tab==='dividas'?viewDividas():(ui.tab==='investir'?viewInvestir():viewInicio()));
  if(anim)v.classList.remove('view-in'),void v.offsetWidth,v.classList.add('view-in');
  renderNav();afterRender();ui.pulse=false;
}
function afterRender(){
  qsa('.cu').forEach(function(el){
    var c=+el.dataset.c,k=el.dataset.k,from=shown[k];shown[k]=c;
    if(!ui.anim||prefs.hide||from===c){el.textContent=M(c);return}
    var f=from===undefined?0:from,t0=performance.now();
    (function step(t){var p=Math.min(1,(t-t0)/600),e=1-Math.pow(1-p,3);el.textContent=M(Math.round(f+(c-f)*e));if(p<1)requestAnimationFrame(step)})(t0);
  });
  if(ui.anim)requestAnimationFrame(function(){requestAnimationFrame(function(){qsa('[data-w]').forEach(function(e){e.style.width=e.dataset.w+'%'})})});
}

/* ====================== Folhas: arrastar e voltar ====================== */
function sheetDrag(w){
  var sheet=qs('.sheet',w),grab=qs('.grab',w),sy=0,dy=0,on=false;
  if(!sheet||!grab)return;
  grab.style.touchAction='none';grab.style.cursor='grab';
  grab.addEventListener('pointerdown',function(e){on=true;sy=e.clientY;dy=0;try{grab.setPointerCapture(e.pointerId)}catch(x){}});
  grab.addEventListener('pointermove',function(e){if(!on)return;dy=Math.max(0,e.clientY-sy);sheet.style.transform='translateY('+dy+'px)'});
  function end(){if(!on)return;on=false;sheet.style.transform='';if(dy>90)closeSheet()}
  grab.addEventListener('pointerup',end);grab.addEventListener('pointercancel',end);
}
window.addEventListener('popstate',function(){
  if(sh){ui.sheetHist=false;ui.popClose=true;closeSheet();ui.popClose=false}
});

/* ====================== Backup, relatório, lembretes ====================== */
function backupStatusText(){
  if(!state.ultimoBackup)return 'Você ainda não fez backup neste aparelho.';
  var dias=Math.floor((Date.now()-state.ultimoBackup)/864e5);
  return 'Último backup '+(dias<=0?'hoje':(dias===1?'ontem':'há '+dias+' dias'))+'.';
}
function backupReminderHTML(){
  var temDados=state.debts.length||state.tx.length;
  if(!temDados)return '';
  var dias=state.ultimoBackup?Math.floor((Date.now()-state.ultimoBackup)/864e5):999;
  if(dias<30)return '';
  return '<section class="card" style="padding:14px">'+pill('warn','alert','Backup')+'<p class="small" style="margin:8px 0">'+backupStatusText()+' Se trocar de celular ou limpar o navegador, os dados não vêm junto.</p><button class="btn soft sm" data-a="exp-json">Fazer backup agora</button></section>';
}
function shareText(title,text){
  if(navigator.share){navigator.share({title:title,text:text}).catch(function(){});return}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){toast('Texto copiado. Cole onde quiser.')},function(){toast('Não consegui copiar neste aparelho.')});return}
  toast('Compartilhar não está disponível neste aparelho.');
}
function exportBackup(){
  var data=JSON.stringify(state,null,2),name='backup-mapa-das-dividas.json';
  function done(){state.ultimoBackup=Date.now();save();toast('Backup gerado');if(sh)setSheet(settingsHTML());else renderAll(false)}
  try{
    var file=new File([data],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:'Backup do Mapa das Dívidas'}).then(done).catch(function(){});return}
  }catch(e){}
  if(download(name,data,'application/json'))done();
}
function relatorioTexto(){
  var c=ctx(curYM()),at=atrasoDebts(),now=new Date();
  var p=planoAtraso(at,cts(state.verba),cts(state.agora),now);
  var prog=C.progressoQuitacao(state);
  var prox=C.proximosVencimentos(state,now,30)[0];
  var L=['Mapa das Dívidas — '+ymLabel(curYM())];
  L.push('Renda do mês: '+nf.format(c.ent/100)+' · Gastos: '+nf.format((c.desp+c.parc)/100)+' · '+(c.sobra>=0?'Sobra: ':'Falta: ')+nf.format(Math.abs(c.sobra)/100));
  if(at.length)L.push('Para quitar as dívidas em atraso: '+nf.format(sum(at,payoffC)/100)+(p.fim?' · nome limpo estimado em '+monthLabel(p.fim-1):''));
  else L.push('Sem dívidas em atraso. 🎉');
  if(state.quitadas.length)L.push('Já quitei '+state.quitadas.length+(state.quitadas.length===1?' dívida':' dívidas')+' e economizei '+nf.format(sum(state.quitadas,function(q){return cts(q.e)})/100)+'.');
  if(prog.total>0)L.push('Progresso da quitação: '+Math.round(prog.pct)+'% do total original conhecido.');
  if(prox)L.push('Próximo vencimento: '+prox.nome+' em '+fmtD(prox.date)+' ('+nf.format(prox.valor/100)+').');
  return L.join('\n');
}
function fluxoHTML(){
  if(!state.tx.length&&!state.debts.length)return '';
  var now=new Date();
  var rows=[30,60,90].map(function(d){var f=C.fluxoFuturo(state,now,d);
    return '<div class="row small" style="padding:6px 0"><span>Próximos '+d+' dias</span><span class="num muted">entra '+M(f.entra)+' · sai '+M(f.sai)+'</span><b class="num" style="color:var(--'+(f.saldo<0?'bad':'ok')+')">'+(f.saldo<0?'− ':'')+M(Math.abs(f.saldo))+'</b></div>'}).join('');
  return '<section class="card"><h2>Fluxo dos próximos dias</h2><p class="xs muted">Estimativa com receitas e contas que repetem, parcelas, acordos e a verba do plano. Renda base entra no dia 5 quando não há salário lançado.</p>'+rows+
    '<button class="btn soft sm" data-a="relatorio" style="margin-top:8px">'+ic('up','md')+'Compartilhar resumo do mês</button></section>';
}
function checkNotif(){
  if(!prefs.notif||!('Notification' in window)||Notification.permission!=='granted')return;
  var hoje=iso(new Date());if(prefs.notifDia===hoje)return;
  var itens=C.proximosVencimentos(state,new Date(),3);
  if(!itens.length)return;
  prefs.notifDia=hoje;savePrefs();
  try{new Notification('Mapa das Dívidas',{body:itens.length===1?itens[0].nome+' vence '+(itens[0].days<=0?'hoje':'em '+itens[0].days+' dia(s)')+'.':itens.length+' vencimentos nos próximos 3 dias.'})}catch(e){}
}

/* ====================== Dívidas: progresso, quitadas, acordo ====================== */
function progressoHeroHTML(){
  var p=C.progressoQuitacao(state);
  if(!(p.total>0)||p.quitado<=0)return '';
  return '<div class="bar" role="img" aria-label="'+Math.round(p.pct)+'% já quitado do total original conhecido"><i class="fill ok" style="width:'+clamp(p.pct,0,100)+'%"></i></div><div class="row small"><span>'+Math.round(p.pct)+'% já quitado</span><span class="num">de '+M(p.total)+' originais</span></div>';
}
function quitadasHTML(){
  if(!state.quitadas.length)return '';
  return '<section class="card"><h2>Quitadas 🏆</h2><p class="xs muted">Suas conquistas. Toque para acompanhar a baixa no cadastro.</p><ul class="list">'+
    state.quitadas.map(function(q,i){
      var fim=q.chk&&q.chk.limpo;
      return '<li class="row" role="button" tabindex="0" data-a="quitada-open" data-i="'+i+'" style="cursor:pointer"><div style="min-width:0"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(q.n)+'</b><div class="meta">'+pill(fim?'ok':'neutral',fim?'check':'cal',fim?'nome limpo':'aguardando baixa')+'<span>'+(q.t?fmtD(new Date(q.t)):'')+'</span></div></div><div style="text-align:right"><div class="num" style="font:700 15px var(--fd);color:var(--ok)">'+(q.e>0?'− '+M(cts(q.e)):'')+'</div><small class="muted">'+(q.e>0?'de economia':'quitada')+'</small></div></li>';
    }).join('')+'</ul></section>';
}
function quitadaSheet(i){
  var q=state.quitadas[i];if(!q)return;
  var prazo=q.t?C.addBusinessDays(new Date(q.t),5):null;
  function linha(chave,titulo,desc,feito){
    return '<div class="row" style="padding:8px 0;gap:10px"><button class="icon-btn" style="width:44px;height:44px;flex:none" data-a="quitada-chk" data-i="'+i+'" data-k="'+chave+'" aria-pressed="'+!!feito+'" aria-label="'+esc(titulo)+'"><span style="width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid '+(feito?'var(--ok)':'var(--line)')+';background:'+(feito?'var(--ok)':'transparent')+';color:#fff">'+(feito?ic('check','sm'):'')+'</span></button><div style="flex:1;min-width:0"><b style="font-weight:600">'+esc(titulo)+'</b><div class="xs muted">'+esc(desc)+(feito?' · '+fmtD(new Date(feito)):'')+'</div></div></div>';
  }
  openSheet(q.n,'<div class="stats l"><div><dt>Pago</dt><dd class="num">'+M(cts(q.p))+'</dd></div><div><dt>Economia</dt><dd class="num" style="color:var(--ok)">'+M(cts(q.e))+'</dd></div></div>'+
    '<p class="small muted">Checklist depois de pagar:</p>'+
    linha('baixa','Aguardando baixa do credor','Prazo de até 5 dias úteis'+(prazo?' (até '+fmtD(prazo)+')':''),q.chk.baixa)+
    linha('cpf','Conferi meu CPF','No Serasa, SPC ou Registrato do Banco Central',q.chk.cpf)+
    linha('limpo','Nome limpo','A negativação saiu do cadastro',q.chk.limpo)+
    '<p class="xs muted">Guarde o comprovante de pagamento. Se a baixa não acontecer no prazo, reclame com o credor e, se precisar, no Procon.</p>');
}
function acordoSheetHTML(d){
  var a=d.acordo,prox=C.acordoProxima(d,new Date());
  return '<div class="card" style="box-shadow:none;background:var(--accent-soft);border-color:transparent;padding:14px;margin:0"><b>Acordo em andamento</b><p class="small">'+
    (a.entrada>0?'Entrada de '+M(cts(a.entrada))+(a.entradaPaga?' (paga)':' (a pagar)')+' + ':'')+a.n+' parcelas de '+M(cts(a.parcela))+' · '+a.pagas+' pagas · restam '+M(C.acordoRestanteC(d))+'.</p></div>'+
    (prox?'<button class="btn primary block" data-a="acordo-pay" data-id="'+esc(d.id)+'">'+ic('check','md')+'Paguei '+(prox.tipo==='entrada'?'a entrada':'a parcela '+prox.num+'/'+prox.n)+' ('+M(prox.valor)+')</button>':'')+
    '<button class="btn danger block" data-a="acordo-del" data-id="'+esc(d.id)+'">Cancelar registro do acordo</button>';
}
function acordoForm(id){
  var d=findDebt(id);if(!d)return;ui.acordoId=id;
  var sugestao=payoffC(d);
  openSheet('Acordo: '+d.nome,
    '<p class="small muted">Registre o acordo que você fechou no canal oficial. As parcelas entram no plano, nos vencimentos e nos Recebimentos. Valor para quitar à vista hoje: <b class="num">'+M(sugestao)+'</b>.</p>'+
    '<div class="grid2"><div class="field"><label for="ac-entrada">Entrada (opcional)</label><input type="text" inputmode="decimal" id="ac-entrada" placeholder="R$ 0,00"></div>'+
    '<div class="field"><label for="ac-n">Nº de parcelas</label><input type="text" inputmode="numeric" id="ac-n" placeholder="Ex.: 6"></div>'+
    '<div class="field"><label for="ac-parcela">Valor da parcela</label><input type="text" inputmode="decimal" id="ac-parcela" placeholder="R$ 0,00"></div>'+
    '<div class="field"><label for="ac-dia">Dia do vencimento</label><input type="text" inputmode="numeric" id="ac-dia" placeholder="Ex.: 10"></div></div>'+
    '<div class="field"><label for="ac-inicio">Primeira parcela em</label><input type="month" id="ac-inicio" value="'+curYM()+'"></div>'+
    '<label class="check"><input type="checkbox" id="ac-entrada-paga"> A entrada já foi paga</label>'+
    '<p class="err" id="ac-err" hidden></p><button class="btn primary block" data-a="acordo-save">Salvar acordo</button>');
}
function parcialForm(id){
  var d=findDebt(id);if(!d)return;ui.parcialId=id;
  openSheet('Pagar parte: '+d.nome,
    '<p class="small muted">Valor cobrado hoje: <b class="num">'+M(cts(d.saldo))+'</b>'+(d.quit>0?' · para quitar: <b class="num">'+M(cts(d.quit))+'</b>':'')+'. O pagamento é lançado em Gastos e abate do valor cobrado.</p>'+
    '<div class="field"><label for="pa-valor">Quanto você pagou?</label><input type="text" inputmode="decimal" id="pa-valor" placeholder="R$ 0,00"></div>'+
    '<p class="err" id="pa-err" hidden></p><button class="btn primary block" data-a="parcial-save">Registrar pagamento</button>');
}
function adiantaHTML(d){
  return '<details class="flat" style="margin:0"><summary>'+ic('spark','md')+'E se eu adiantar um valor?</summary>'+
    '<div class="field"><label for="ad-valor">Adiantar por mês (além da parcela)</label><input type="text" inputmode="decimal" id="ad-valor" data-f="adianta" data-id="'+esc(d.id)+'" placeholder="R$ 0,00"></div>'+
    '<div id="ad-out" class="small"><span class="muted">Digite um valor para ver a economia de juros e quando termina.</span></div></details>';
}
function adiantaOut(d,extraC){
  var base=C.amortSim(cts(d.saldo),d.juros,cts(d.parcela),0);
  var novo=C.amortSim(cts(d.saldo),d.juros,cts(d.parcela),extraC);
  if(novo.infinito)return 'Mesmo adiantando '+M(extraC)+' por mês, a parcela não cobre os juros. Vale renegociar.';
  var fim=addMonths(curYM(),novo.meses);
  var txt='Adiando '+M(extraC)+' por mês, você termina em <b>'+esc(ymLabel(fim))+'</b> ('+fmtDur(novo.meses)+'), pagando '+M(novo.juros)+' de juros no total.';
  if(!base.infinito&&base.juros>novo.juros)txt+=' Economia de <b>'+M(base.juros-novo.juros)+'</b> em juros'+(base.meses>novo.meses?' e '+fmtDur(base.meses-novo.meses)+' a menos':'')+'.';
  if(base.infinito)txt+=' Sem adiantar, a parcela atual não cobre os juros e a dívida não quita.';
  return txt+'<br><span class="xs muted">Estimativa: juros mensais sobre o saldo, sem taxas nem seguros.</span>';
}

/* ====================== Plano: estratégias ====================== */
function estrategiasHTML(){
  var at=atrasoDebts();if(!at.length)return '';
  var nomes={bola:['Bola de neve','Menor valor primeiro: vitórias rápidas'],desconto:['Maior desconto','Quem dá mais desconto primeiro'],avalanche:['Maior juro','Quem cresce mais rápido primeiro']};
  var cards=['bola','desconto','avalanche'].map(function(k){
    var p=C.planoAtraso(at,cts(state.verba),cts(state.agora),new Date(),k);
    var on=state.estrategia===k;
    return '<button class="tile" data-a="estrategia" data-v="'+k+'" aria-pressed="'+on+'" style="text-align:left;cursor:pointer;'+(on?'outline:2px solid var(--accent);background:var(--accent-soft)':'')+'"><small>'+nomes[k][0]+(on?' · escolhida':'')+'</small><b style="font-size:15px">'+(p.fim!==null&&p.fim>0?esc(monthLabel(p.fim-1)):(p.fim===0?'Já cobre':'Sem prazo'))+'</b><small>'+(p.econPaga>0?'economia '+M(p.econPaga):nomes[k][1])+'</small></button>';
  }).join('');
  return '<section class="card"><h2>Estratégia do plano</h2><p class="xs muted">Ofertas vencendo logo e dívidas com mais de 5 anos mantêm a prioridade em todas. Toque para escolher; a ordem e o cronograma seguem a escolhida.</p><div class="tiles">'+cards+'</div></section>';
}

/* ====================== Progresso, metas, patrimônio ====================== */
function progressoHTML(){
  var s=C.histSeries(state.hist);
  var ativos=cts(state.reserva)+sum(state.ativos,function(a){return cts(a.valor)});
  var divida=sum(state.debts,function(d){return cts(d.saldo)});
  var head='<section class="card"><h2>Seu progresso</h2><div class="stats l"><div><dt>Você tem</dt><dd class="num" style="color:var(--ok)">'+M(ativos)+'</dd></div><div><dt>Você deve</dt><dd class="num" style="color:var(--bad)">'+M(divida)+'</dd></div><div><dt>Patrimônio</dt><dd class="num">'+M(ativos-divida)+'</dd></div></div>';
  if(s.length<2)return head+'<p class="small muted">O app registra uma foto por mês de quanto você tem e deve. Com dois meses, o gráfico aparece aqui — é a curva para acompanhar a dívida caindo.</p></section>';
  return head+histChart(s)+'<p class="xs muted">Toque no gráfico para ver cada mês. Linha azul: dívida total. Linha verde: patrimônio (o que você tem menos o que deve).</p></section>';
}
function histChart(s){
  var W=320,H=150,pl=8,pr=8,pt=12,pb=20,n=s.length;
  var vals=s.map(function(x){return x.divida}).concat(s.map(function(x){return x.patrimonio}));
  var max=Math.max.apply(null,vals.concat([1])),min=Math.min.apply(null,vals.concat([0]));
  function X(i){return pl+(W-pl-pr)*(n===1?0.5:i/(n-1))}
  function Y(v){return pt+(H-pt-pb)*(1-(v-min)/((max-min)||1))}
  function line(key,color){return '<polyline points="'+s.map(function(x,i){return X(i).toFixed(1)+','+Y(x[key]).toFixed(1)}).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'}
  return '<div class="chart hist-chart" data-v="'+esc(JSON.stringify(s))+'"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Gráfico de progresso: dívida e patrimônio mês a mês. Toque para ver os valores.">'+
    line('divida','var(--accent)')+line('patrimonio','var(--ok)')+
    '<line class="cx" x1="0" x2="0" y1="'+pt+'" y2="'+(H-pb)+'" stroke="var(--muted)" stroke-width="1" style="display:none"/>'+
    '<text x="'+pl+'" y="'+(H-4)+'" font-size="10" fill="var(--muted)">'+esc(fmtYM(s[0].ym))+'</text>'+
    '<text x="'+(W-pr)+'" y="'+(H-4)+'" font-size="10" fill="var(--muted)" text-anchor="end">'+esc(fmtYM(s[n-1].ym))+'</text></svg><div class="chart-tip" hidden></div></div>';
}
function metasHTML(){
  var list=state.metas.map(function(m){
    var p=m.alvo>0?clamp(cts(m.guardado)/cts(m.alvo)*100,0,100):0;
    return '<div class="debt" role="button" tabindex="0" data-a="meta-open" data-id="'+esc(m.id)+'"><div class="dh"><div class="dn"><b>'+esc(m.nome)+'</b><span>'+pill(p>=100?'ok':'neutral',p>=100?'check':'cal',p>=100?'alcançada':'até '+fmtYM(m.mes))+'</span></div><div class="da">'+M(cts(m.guardado))+'<small>de '+M(cts(m.alvo))+'</small></div></div><div class="bar" role="img" aria-label="'+Math.round(p)+'% da meta"><i class="fill '+(p>=100?'ok':'')+'" style="width:'+p+'%"></i></div></div>';
  }).join('');
  return '<section class="card"><h2>Metas</h2>'+(list||'<p class="small muted">Depois das dívidas, um objetivo de cada vez: uma viagem, um curso, uma reserva maior.</p>')+
    '<button class="btn soft block" data-a="meta-new">'+ic('plus','md')+'Nova meta</button></section>';
}
function metaForm(m){
  ui.editMeta=m?m.id:null;
  openSheet(m?'Meta: '+m.nome:'Nova meta',
    '<div class="field"><label for="me-nome">Nome da meta</label><input type="text" id="me-nome" maxlength="60" value="'+esc(m?m.nome:'')+'" placeholder="Ex.: Viagem em família"></div>'+
    '<div class="grid2"><div class="field"><label for="me-alvo">Valor alvo</label><input type="text" inputmode="decimal" id="me-alvo" value="'+(m?toInput(cts(m.alvo)):'')+'" placeholder="R$ 0,00"></div>'+
    '<div class="field"><label for="me-guardado">Já guardado</label><input type="text" inputmode="decimal" id="me-guardado" value="'+(m?toInput(cts(m.guardado)):'')+'" placeholder="R$ 0,00"></div></div>'+
    '<div class="field"><label for="me-mes">Quero alcançar até</label><input type="month" id="me-mes" value="'+esc(m?m.mes:addMonths(curYM(),12))+'"></div>'+
    (m?'<div class="field"><label for="me-aporte">Aportar agora (soma ao guardado)</label><input type="text" inputmode="decimal" id="me-aporte" placeholder="R$ 0,00"></div>':'')+
    '<p class="err" id="me-err" hidden></p><button class="btn primary block" data-a="meta-save">Salvar meta</button>'+
    (m?'<button class="btn danger block" data-a="meta-del" data-id="'+esc(m.id)+'">Excluir meta</button>':''));
}
function ativosHTML(){
  var tot=sum(state.ativos,function(a){return cts(a.valor)});
  var list=state.ativos.map(function(a){
    return '<div class="row" role="button" tabindex="0" data-a="ativo-open" data-id="'+esc(a.id)+'" style="padding:8px 0;cursor:pointer"><div style="min-width:0"><b style="font-weight:600;overflow-wrap:anywhere">'+esc(a.nome)+'</b><div class="xs muted">'+esc(a.tipo)+'</div></div><b class="num">'+M(cts(a.valor))+'</b></div>';
  }).join('');
  return '<section class="card"><h2>Patrimônio</h2><p class="xs muted">O que você tem hoje'+(tot>0?': <b class="num">'+M(tot)+'</b>':'')+', fora a reserva de emergência. Entra no gráfico de progresso.</p>'+list+
    '<button class="btn soft block" data-a="ativo-new">'+ic('plus','md')+'Adicionar item</button></section>';
}
function ativoForm(a){
  ui.editAtivo=a?a.id:null;
  openSheet(a?'Editar item':'Novo item do patrimônio',
    '<div class="field"><label for="at-nome">Nome</label><input type="text" id="at-nome" maxlength="60" value="'+esc(a?a.nome:'')+'" placeholder="Ex.: Conta corrente"></div>'+
    '<div class="field"><label for="at-tipo">Tipo</label><select id="at-tipo">'+TIPOS_ATIVO.map(function(t){return '<option'+(a&&a.tipo===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label for="at-valor">Valor atual</label><input type="text" inputmode="decimal" id="at-valor" value="'+(a?toInput(cts(a.valor)):'')+'" placeholder="R$ 0,00"></div>'+
    '<p class="err" id="at-err" hidden></p><button class="btn primary block" data-a="ativo-save">Salvar</button>'+
    (a?'<button class="btn danger block" data-a="ativo-del" data-id="'+esc(a.id)+'">Excluir item</button>':''));
}

/* ====================== PIN ====================== */
function pinHash(salt,pin){
  var data=new TextEncoder().encode(salt+':'+pin);
  return crypto.subtle.digest('SHA-256',data).then(function(buf){
    return Array.prototype.map.call(new Uint8Array(buf),function(b){return ('0'+b.toString(16)).slice(-2)}).join('');
  });
}
function pinSheet(){
  openSheet('PIN de abertura',
    '<p class="small muted">Com PIN, o app pede o código ao abrir. Ele fica guardado só como resumo criptográfico (hash com salt), nunca em texto puro.</p>'+
    '<div class="card" style="box-shadow:none;background:var(--warn-soft);border-color:transparent;padding:14px;margin:0"><p class="small">Se esquecer o PIN, não há recuperação: só restaurando um backup ou apagando os dados locais do app. Guarde um backup antes de ligar.</p></div>'+
    (prefs.pin?'<div class="field"><label for="pin-atual">PIN atual</label><input type="password" inputmode="numeric" id="pin-atual" maxlength="6" autocomplete="off"></div>':'')+
    '<div class="field"><label for="pin-novo">'+(prefs.pin?'Novo PIN (4 a 6 dígitos)':'PIN (4 a 6 dígitos)')+'</label><input type="password" inputmode="numeric" id="pin-novo" maxlength="6" autocomplete="off"></div>'+
    '<p class="err" id="pin-err" hidden></p><button class="btn primary block" data-a="pin-save">'+(prefs.pin?'Trocar PIN':'Ligar PIN')+'</button>'+
    (prefs.pin?'<button class="btn danger block" data-a="pin-off">Desligar PIN (usa o PIN atual acima)</button>':''));
}
function pinErr(m){var e=qs('#pin-err');if(e){e.textContent=m;e.hidden=false}}
function pinVerify(pin){
  if(!prefs.pin)return Promise.resolve(true);
  return pinHash(prefs.pin.salt,pin).then(function(h){return h===prefs.pin.hash});
}
function pinLock(){
  if(!prefs.pin)return;
  var w=document.createElement('div');
  w.id='pin-lock';
  w.innerHTML='<div class="pin-box"><h2>Mapa das Dívidas</h2><p class="small muted">Digite seu PIN para abrir.</p>'+
    '<input type="password" inputmode="numeric" id="pin-in" maxlength="6" autocomplete="off" aria-label="PIN">'+
    '<p class="err" id="pin-lock-err" hidden>PIN incorreto. Tente de novo.</p>'+
    '<button class="btn primary block" id="pin-go">Abrir</button></div>';
  document.body.appendChild(w);document.body.classList.add('lock');
  function tentar(){
    pinVerify(qs('#pin-in').value).then(function(ok){
      if(ok){w.remove();document.body.classList.remove('lock');checkNotif()}
      else{qs('#pin-lock-err').hidden=false;qs('#pin-in').value='';qs('#pin-in').focus()}
    });
  }
  qs('#pin-go').addEventListener('click',tentar);
  qs('#pin-in').addEventListener('keydown',function(e){if(e.key==='Enter')tentar()});
  setTimeout(function(){try{qs('#pin-in').focus()}catch(e){}},60);
}

/* ====================== Eventos ====================== */
function go(tab){ui.page=null;ui.tab=tab;ui.sub=tab==='dividas'?ui.sub:'lista';ui.txLimit=25;closeSheet(true);window.scrollTo(0,0);renderAll(true);try{history.replaceState(null,'','#'+tab)}catch(e){}}
function findTx(id){return state.tx.filter(function(t){return t.id===id})[0]}
function findDebt(id){return state.debts.filter(function(d){return d.id===id})[0]}
function openRenda(){openSheet('Renda mensal','<p class="small muted">Usada quando você ainda não lançou receitas no mês. Se lançar uma receita, o app usa as receitas lançadas.</p><div class="field"><label for="in-renda">Renda mensal líquida</label><input type="text" inputmode="decimal" id="in-renda" value="'+toInput(cts(state.renda))+'" placeholder="R$ 0,00"></div><p class="err" id="rd-err" hidden></p><button class="btn primary block" data-a="renda-save">Salvar</button>')}
var A={
  tab:function(t){go(t.dataset.v)},
  add:function(){openTx(null)},
  'add-desp':function(){openTx(null,'despesa')},
  'add-rec':function(){openTx(null,'receita')},
  'rcb-go':function(){ui.tab='gastos';ui.page='rcb';window.scrollTo(0,0);renderAll(true)},
  'diarias-imp':function(t){importDiarias([t.dataset.v])},
  'diarias-imp-all':function(){importDiarias((diariasGroups()||[]).filter(function(g){return !g.imported||g.changed}).map(function(g){return g.key}))},
  'cat-go':function(t){if(t.dataset.v==='Outras'){ui.catF=null}else{ui.catF=t.dataset.v}ui.q='';ui.ym=curYM();go('gastos')},
  'cat-f':function(t){ui.catF=ui.catF===t.dataset.v?null:t.dataset.v;ui.txLimit=25;renderAll(false)},
  mpick:function(){ui.mpickY=+ui.ym.split('-')[0];openSheet('Escolher mês',monthPickerHTML(ui.mpickY))},
  'mpick-y':function(t){ui.mpickY=(ui.mpickY||+ui.ym.split('-')[0])+(+t.dataset.v);setSheet(monthPickerHTML(ui.mpickY))},
  'mpick-go':function(t){ui.ym=t.dataset.v;ui.txLimit=25;closeSheet(true);renderAll(true)},
  close:function(){closeSheet()},
  eye:function(){prefs.hide=!prefs.hide;savePrefs();renderAll(false)},
  gear:function(){openSheet('Ajustes',settingsHTML())},
  tema:function(t){prefs.tema=t.dataset.v;savePrefs();applyTheme();setSheet(settingsHTML())},
  undo:function(){var f=ui.undo;ui.undo=null;qs('#toast').hidden=true;if(f)f()},
  np:function(t){var a=t.dataset.v;if(a==='renda')openRenda();else if(a==='cut')openSheet('Onde cortar',cutSheetHTML());else if(a==='plano'){ui.sub='plano';go('dividas')}else go(a)},
  renda:function(){openRenda()},
  'renda-save':function(){var c=parseMoney(qs('#in-renda').value);if(isNaN(c)&&qs('#in-renda').value.trim()!==''){var e=qs('#rd-err');e.textContent='Digite um valor válido, como 3500,00.';e.hidden=false;return}
    mutate('Renda salva',function(){state.renda=(isNaN(c)?0:c)/100;state.rendaExemplo=false})},
  seg:function(t){var i=+t.dataset.i,s=ui.donut&&ui.donut[i];if(!s)return;var tot=sum(ui.donut,function(x){return x.v});qs('#dn-l').textContent=s.n;qs('#dn-v').textContent=M(s.v);qsa('.seg-c').forEach(function(c){c.style.opacity=c===t?1:.35})},
  pago:function(t){var d=findDebt(t.dataset.id);if(!d)return;if(d.acordo)payAcordo(d.id);else if(d.situ==='atraso')payOff(d.id);else payInst(d.id)},
  mprev:function(){ui.ym=addMonths(ui.ym,-1);ui.txLimit=25;renderAll(false)},
  mnext:function(){ui.ym=addMonths(ui.ym,1);ui.txLimit=25;renderAll(false)},
  'more-tx':function(){ui.txLimit+=25;renderAll(false)},
  'edit-tx':function(t){if(Date.now()-ui.noClick<350)return;var x=findTx(t.dataset.id);if(x)openTx(x)},
  rcb:function(){ui.page='rcb';window.scrollTo(0,0);renderAll(true)},
  'rcb-sel':function(t){var k=ui.ym+'|'+t.dataset.id;if(ui.rcbSel[k])delete ui.rcbSel[k];else ui.rcbSel[k]=true;haptic();renderAll(false)},
  'rcb-clr':function(){ui.rcbSel={};renderAll(false)},
  'rcb-back':function(){ui.rcbSel={};ui.page=null;window.scrollTo(0,0);renderAll(true)},
  'rcb-tog':function(t){var id=t.dataset.id,was=t.dataset.p==='1',ym=ui.ym;mutate(was?'Desmarcado':'Marcado como pago',function(){var x=findTx(id);if(x){x.pg=x.pg||{};x.pg[ym]=!was}})},
  'rcb-pay':function(t){payInst(t.dataset.id)},
  'rcb-new':function(){openTx(null,'receita')},
  orc:function(){openSheet('Orçamento',orcSheetHTML())},
  cut:function(){openSheet('Onde cortar',cutSheetHTML())},
  imp:function(){openSheet('Importar extrato','<p class="small muted">Baixe o extrato ou a fatura no app do banco (CSV ou OFX) e escolha o arquivo aqui. O app lê, sugere categorias e você confere antes de salvar. Nada sai do seu aparelho.</p><p class="err" id="imp-err" hidden></p><button class="btn primary block" data-a="imp-pick">Escolher arquivo</button>')},
  'imp-pick':function(){qs('#f-imp').click()},
  'imp-ok':function(){var sel=ui.imp.rows.filter(function(r){return r.sel});if(!sel.length)return;
    mutate(sel.length+' lançamentos importados',function(){sel.forEach(function(r){state.tx.push({id:uid(),tipo:r.tipo,desc:r.desc,valor:r.valor,cat:r.cat,mes:r.ym,dia:r.dia,rec:false,exemplo:false})});
      state.tx=state.tx.filter(function(t){return !t.exemplo});ui.ym=sel.map(function(r){return r.ym}).sort().pop();ui.tab='gastos'})},
  'orc-sug':function(){var c=ctx(ui.ym),n=0;
    mutate('Limites sugeridos: essenciais no valor atual, flexíveis 10% menores',function(){CATS_D.forEach(function(k){var g=c.porCat[k[0]]||0;if(g>0){state.orcamento[k[0]]=Math.max(10,Math.ceil((k[1]==='flex'?g*0.9:g)/1000)*10);n++}});state.orcExemplo=false});},
  'orc-clear':function(){mutate('Limites removidos',function(){state.orcamento={};state.orcExemplo=false})},
  k:function(t){var v=t.dataset.v,x=ui.tx;if(v==='b')x.cents=Math.floor(x.cents/10);else if(v==='00')x.cents=x.cents*100;else x.cents=x.cents*10+(+v);x.cents=Math.min(x.cents,99999999999);updAmt();var e=qs('#tx-err');if(e)e.hidden=true},
  'tx-tipo':function(t){ui.tx.tipo=t.dataset.v;qsa('[data-a="tx-tipo"]').forEach(function(b){b.setAttribute('aria-pressed',b===t)});updCats()},
  'tx-cat':function(t){ui.tx.cat=t.dataset.v;updCats()},
  'tx-save':function(){saveTx()},
  'tx-del':function(){var id=ui.tx.id;mutate('Lançamento apagado',function(){state.tx=state.tx.filter(function(t){return t.id!==id})})},
  'debt-add':function(){debtForm(null)},
  'debt-open':function(t){var d=findDebt(t.dataset.id);if(d)debtSheet(d)},
  'debt-edit':function(t){var d=findDebt(t.dataset.id);if(d)debtForm(d)},
  'debt-del':function(t){var id=t.dataset.id,d=findDebt(id);if(!d)return;mutate('Dívida excluída',function(){state.debts=state.debts.filter(function(x){return x.id!==id})})},
  'debt-save':function(){saveDebt()},
  'debt-paid':function(t){payOff(t.dataset.id)},
  'pay-inst':function(t){payInst(t.dataset.id)},
  sub:function(t){ui.sub=t.dataset.v;renderAll(false)},
  'di-sort':function(t){ui.diSort=t.dataset.v;renderAll(false)},
  cabe:function(){
    var inp=qs('#cabe'),out=qs('#cabe-out');if(!inp||!out)return;
    var pq=parseQuick(inp.value),c=ctx(curYM());
    if(!(pq.cents>0)){out.textContent='Escreve o valor, tipo: tênis 280.';return}
    var resta=c.sobra-pq.cents;
    out.innerHTML=resta>=0
      ?'Cabe sim. Depois dessa compra ainda sobram <b class="num">'+M(resta)+'</b> no mês.'
      :'Não cabe sem apertar: faltariam <b class="num">'+M(-resta)+'</b>. Se esperar o próximo recebimento, volta a caber.';
  },
  voz:function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var inp=qs('#tx-quick');
    if(!SR){if(inp){inp.focus();inp.placeholder='Sem microfone aqui — escreve: mercado 87,50'}return}
    var r=new SR();r.lang='pt-BR';r.interimResults=false;
    if(inp)inp.placeholder='Ouvindo… fala o gasto';
    r.onresult=function(e){
      var txt=e.results[0][0].transcript;
      if(inp){inp.value=txt;inp.dispatchEvent(new Event('input',{bubbles:true}))}
    };
    r.onerror=function(){if(inp)inp.placeholder='Não consegui ouvir — escreve: mercado 87,50'};
    r.start();
  },
  all:function(t){ui[t.dataset.v]=true;if(t.dataset.v==='planAll'){qs('#plan-out').innerHTML=planOutHTML()}else renderAll(false)},
  'usa-sobra':function(){var c=ctx(curYM());state.verba=Math.max(0,c.sobra)/100;save();renderAll(false)},
  'inv-step':function(t){var n=+t.dataset.v;ui.inv=(ui.inv===n)?-1:n;if(ui.inv===-1)ui.inv=null,ui.invClosed=true;renderAll(false)},
  'res-meses':function(t){state.reservaMeses=+t.dataset.v;save();renderAll(false)},
  'exp-json':function(){exportBackup()},
  'imp-json':function(){qs('#f-json').click()},
  'rest-ant':function(){
    var raw=null;try{raw=localStorage.getItem(KEY+'-antes-importar')}catch(e){}
    if(!raw){toast('Não encontrei uma cópia anterior neste aparelho.');return}
    try{var prev=sanitize(JSON.parse(raw));var cur=JSON.stringify(state);
      var ids={};prev.debts.forEach(function(d){ids[d.id]=1});
      state.debts.forEach(function(d){if(!ids[d.id])prev.debts.push(d)});
      state=prev;save();closeSheet(true);renderAll(false);
      toast('Dados anteriores recuperados',function(){state=sanitize(JSON.parse(cur));save();renderAll(false)})}
    catch(e){toast('Não consegui ler a cópia anterior. Nada foi alterado.')}},
  'exp-csv':function(){expCsv()},
  'rm-ex':function(){mutate('Exemplos removidos',function(){state.debts=state.debts.filter(function(d){return !d.exemplo});state.tx=state.tx.filter(function(t){return !t.exemplo});state.metas=state.metas.filter(function(m){return !m.exemplo});state.ativos=state.ativos.filter(function(a){return !a.exemplo});
    if(state.orcExemplo){state.orcamento={};state.orcExemplo=false}if(state.rendaExemplo){state.renda=0;state.rendaExemplo=false}if(state.extraExemplo){state.extra=0;state.extraExemplo=false}if(state.exemploInv){state.reserva=0;state.aporte=0;state.exemploInv=false}})},
  wipe:function(t){if(t.dataset.ok!=='1'){t.dataset.ok='1';t.textContent='Toque de novo para apagar tudo';return}
    mutate('Todos os dados foram apagados',function(){state=sanitize({debts:[]})})},
  'exp-json2':function(){exportBackup()},
  relatorio:function(){shareText('Resumo do mês',relatorioTexto())},
  'exp-ics':function(){var itens=C.proximosVencimentos(state,new Date(),90);
    if(!itens.length){toast('Nenhum vencimento nos próximos 90 dias.');return}
    if(download('vencimentos-mapa-das-dividas.ics',C.icsVencimentos(itens,function(v){return nf.format(v/100)}),'text/calendar;charset=utf-8'))toast('Calendário gerado: importe no seu app de calendário.')},
  'notif-tog':function(){
    if(prefs.notif){prefs.notif=false;savePrefs();setSheet(settingsHTML());toast('Lembretes desligados');return}
    if(!('Notification' in window)){toast('Este aparelho não suporta notificações do navegador. Use o calendário (.ics).');return}
    Notification.requestPermission().then(function(p){
      if(p==='granted'){prefs.notif=true;savePrefs();setSheet(settingsHTML());toast('Lembretes ligados: aviso ao abrir o app, com vencimento em até 3 dias.');checkNotif()}
      else toast('Permissão negada. Você pode liberar nas configurações do navegador ou usar o calendário (.ics).');
    })},
  'pin-open':function(){pinSheet()},
  'pin-save':function(){
    var novo=qs('#pin-novo').value;
    if(!/^\d{4,6}$/.test(novo)){pinErr('O PIN precisa ter de 4 a 6 dígitos.');return}
    var atual=prefs.pin?qs('#pin-atual').value:'';
    pinVerify(atual).then(function(ok){
      if(!ok){pinErr('PIN atual incorreto.');return}
      var salt=uid()+uid();
      pinHash(salt,novo).then(function(h){prefs.pin={salt:salt,hash:h};savePrefs();closeSheet(true);toast('PIN ligado. Ele será pedido ao abrir o app.')});
    })},
  'pin-off':function(){
    pinVerify(qs('#pin-atual').value).then(function(ok){
      if(!ok){pinErr('PIN atual incorreto.');return}
      prefs.pin=null;savePrefs();closeSheet(true);toast('PIN desligado.');
    })},
  estrategia:function(t){state.estrategia=t.dataset.v;save();renderAll(false)},
  'acordo-new':function(t){acordoForm(t.dataset.id)},
  'acordo-save':function(){
    var id=ui.acordoId,d=findDebt(id);if(!d)return;
    var entrada=parseMoney(qs('#ac-entrada').value),n=parseInt(qs('#ac-n').value,10),parc=parseMoney(qs('#ac-parcela').value),dia=parseInt(qs('#ac-dia').value,10),inicio=qs('#ac-inicio').value;
    var err=[];
    if(!(n>=1&&n<=120))err.push('Informe o número de parcelas.');
    if(!(parc>0))err.push('Informe o valor da parcela.');
    if(!(dia>=1&&dia<=31))err.push('Informe o dia do vencimento (1 a 31).');
    if(!isYM(inicio))err.push('Escolha o mês da primeira parcela.');
    if(err.length){var e=qs('#ac-err');e.textContent=err.join(' ');e.hidden=false;return}
    var entradaPaga=qs('#ac-entrada-paga').checked;
    mutate('Acordo registrado. Boa — agora é cumprir mês a mês.',function(){
      var dd=findDebt(id);
      dd.acordo={entrada:isNaN(entrada)?0:entrada/100,entradaPaga:entradaPaga,parcela:parc/100,n:n,dia:dia,inicio:inicio,pagas:0};
      dd.exemplo=false;
    })},
  'acordo-pay':function(t){payAcordo(t.dataset.id)},
  'rcb-acordo':function(t){payAcordo(t.dataset.id)},
  'acordo-del':function(t){var id=t.dataset.id;mutate('Registro do acordo cancelado',function(){var d=findDebt(id);if(d)d.acordo=null})},
  parcial:function(t){parcialForm(t.dataset.id)},
  'parcial-save':function(){
    var id=ui.parcialId,d=findDebt(id);if(!d)return;
    var v=parseMoney(qs('#pa-valor').value);
    if(!(v>0)){var e=qs('#pa-err');e.textContent='Informe quanto você pagou.';e.hidden=false;return}
    if(v>=payoffC(d)){payOff(id);return}
    mutate('Pagamento parcial registrado',function(){
      var dd=findDebt(id),hoje=new Date();
      state.tx.push({id:uid(),tipo:'despesa',desc:('Pagamento parcial: '+dd.nome).slice(0,60),valor:v/100,cat:'Outros',mes:hoje.getFullYear()+'-'+pad(hoje.getMonth()+1),dia:hoje.getDate(),rec:false,meses:0,dv:'',exemplo:false});
      dd.saldo=Math.max(0,Math.round((cts(dd.saldo)-v))/100);
      if(dd.quit>0)dd.quit=Math.max(0,Math.round((cts(dd.quit)-v))/100);
      dd.exemplo=false;
    })},
  'quitada-open':function(t){quitadaSheet(+t.dataset.i)},
  'quitada-chk':function(t){
    var i=+t.dataset.i,k=t.dataset.k,q=state.quitadas[i];if(!q)return;
    q.chk=q.chk||{baixa:0,cpf:0,limpo:0};
    q.chk[k]=q.chk[k]?0:Date.now();save();quitadaSheet(i);renderAll(false)},
  'meta-new':function(){metaForm(null)},
  'meta-open':function(t){var m=state.metas.filter(function(x){return x.id===t.dataset.id})[0];if(m)metaForm(m)},
  'meta-save':function(){
    var nome=qs('#me-nome').value.trim(),alvo=parseMoney(qs('#me-alvo').value),guardado=parseMoney(qs('#me-guardado').value),mes=qs('#me-mes').value;
    var aporte=qs('#me-aporte')?parseMoney(qs('#me-aporte').value):NaN;
    var err=[];
    if(!nome)err.push('Dê um nome para a meta.');
    if(!(alvo>0))err.push('Informe o valor alvo.');
    if(!isYM(mes))err.push('Escolha até quando quer alcançar.');
    if(err.length){var e=qs('#me-err');e.textContent=err.join(' ');e.hidden=false;return}
    var id=ui.editMeta;
    mutate(aporte>0?'Aporte registrado. Rumo à meta!':'Meta salva',function(){
      var rec={id:id||uid(),nome:nome,alvo:alvo/100,guardado:(isNaN(guardado)?0:guardado/100)+(aporte>0?aporte/100:0),mes:mes,exemplo:false};
      if(id)state.metas=state.metas.map(function(m){return m.id===id?rec:m});else state.metas.push(rec);
    })},
  'meta-del':function(t){var id=t.dataset.id;mutate('Meta excluída',function(){state.metas=state.metas.filter(function(m){return m.id!==id})})},
  'ativo-new':function(){ativoForm(null)},
  'ativo-open':function(t){var a=state.ativos.filter(function(x){return x.id===t.dataset.id})[0];if(a)ativoForm(a)},
  'ativo-save':function(){
    var nome=qs('#at-nome').value.trim(),valor=parseMoney(qs('#at-valor').value),tipo=qs('#at-tipo').value;
    var err=[];
    if(!nome)err.push('Dê um nome para o item.');
    if(isNaN(valor))err.push('Informe o valor atual.');
    if(err.length){var e=qs('#at-err');e.textContent=err.join(' ');e.hidden=false;return}
    var id=ui.editAtivo;
    mutate('Patrimônio salvo',function(){
      var rec={id:id||uid(),nome:nome,tipo:tipo,valor:valor/100,exemplo:false};
      if(id)state.ativos=state.ativos.map(function(a){return a.id===id?rec:a});else state.ativos.push(rec);
    })},
  'ativo-del':function(t){var id=t.dataset.id;mutate('Item excluído',function(){state.ativos=state.ativos.filter(function(a){return a.id!==id})})},
  'imp-more':function(){ui.impLimit=(ui.impLimit||50)+100;var sc=qs('#sheet-b').scrollTop;setSheet(impSheetHTML());qs('#sheet-b').scrollTop=sc}
};
document.addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t)return;var f=A[t.dataset.a];if(f)f(t,e)});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&sh){closeSheet();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-a]')){e.preventDefault();e.target.click()}
});
function onField(e){
  var t=e.target,f=t.dataset&&t.dataset.f;if(!f)return;var isInput=e.type==='input';
  if(f==='diarias-auto'){prefs.diariasAuto=t.checked;savePrefs();renderAll(false);return}
  if(f==='q'&&isInput){ui.q=t.value;ui.txLimit=25;var pos=t.selectionStart;renderAll(false);var nq=qs('#tx-q');if(nq){nq.focus();try{nq.setSelectionRange(pos,pos)}catch(x){}}return}
  if(f==='quick'&&isInput){var q=parseQuick(t.value);if(q.cents>0){ui.tx.cents=Math.min(q.cents,99999999999);updAmt()}
    if(q.text){var g=guessCat(q.text,ui.tx.tipo);if(g){ui.tx.cat=g;updCats()}ui.tx.desc=q.text}}
  else if(f==='note'&&isInput)ui.tx.note=t.value;
  else if(f==='date'){var d=pDate(t.value);if(d){ui.tx.date=t.value;var l=qs('#dlbl');if(l)l.textContent=txDateLabel();var mh3=qs('#tx-meses-h');if(mh3)mh3.textContent=mesesHint()}}
  else if(f==='rec'){ui.tx.rec=t.checked;var mw=qs('#tx-meses-w');if(mw)mw.hidden=!t.checked;var mh=qs('#tx-meses-h');if(mh)mh.textContent=mesesHint()}
  else if(f==='meses'){var mn=parseInt(String(t.value).replace(/\D/g,''),10);ui.tx.meses=mn>0?Math.min(mn,120):0;var mh2=qs('#tx-meses-h');if(mh2)mh2.textContent=mesesHint()}
  else if(f==='situ'&&!isInput)toggleSitu();
  else if(f==='orc'&&!isInput){var k=CATS_D[+t.dataset.i][0],c=parseMoney(t.value);mutate('Limite salvo',function(){if(c>0)state.orcamento[k]=c/100;else delete state.orcamento[k];state.orcExemplo=false});openSheet('Orçamento',orcSheetHTML())}
  else if(f==='verba'&&isInput){var v=parseMoney(t.value);state.verba=isNaN(v)?0:v/100;save();var o=qs('#plan-out');if(o)o.innerHTML=planOutHTML();var hd=qs('.hero');}
  else if(f==='agora'&&isInput){var a=parseMoney(t.value);state.agora=isNaN(a)?0:a/100;save();var o2=qs('#plan-out');if(o2)o2.innerHTML=planOutHTML()}
  else if(f==='what'&&isInput){ui.what=t.value;var w=qs('#what-out');if(w)w.innerHTML=whatHTML()}
  else if(f==='reserva'&&isInput){var r=parseMoney(t.value);state.reserva=isNaN(r)?0:r/100;state.exemploInv=false;save();var ro=qs('#res-out');if(ro)ro.innerHTML=resHTML()}
  else if(f==='aporte'&&isInput){var p=parseMoney(t.value);state.aporte=isNaN(p)?0:p/100;state.exemploInv=false;save();var so=qs('#sim-out');if(so)so.innerHTML=simHTML()}
  else if(f==='anos'&&isInput){var y=parseInt(t.value,10);if(y>=1&&y<=40){state.anos=y;save();var s2=qs('#sim-out');if(s2)s2.innerHTML=simHTML()}}
  else if(f==='taxa'&&isInput){var tx=Number(String(t.value).replace(',','.'));if(isFinite(tx)&&tx>=0&&tx<=60){state.taxaBruta=tx;state.taxa=tx;save();var s3=qs('#sim-out');if(s3)s3.innerHTML=simHTML()}}
  else if(f==='adianta'&&isInput){var dd=findDebt(t.dataset.id),ex=parseMoney(t.value),ao=qs('#ad-out');if(dd&&ao)ao.innerHTML=ex>0?adiantaOut(dd,ex):'<span class="muted">Digite um valor para ver a economia de juros e quando termina.</span>'}
  else if(f==='imp-conv'&&!isInput){ui.imp.conv=t.value;ui.imp.rows=impBuild(ui.imp.parsed.items,t.value,state.tx);setSheet(impSheetHTML())}
  else if(f==='imp-sel'&&!isInput){ui.imp.rows[+t.dataset.i].sel=t.checked;var sc=qs('#sheet-b').scrollTop;setSheet(impSheetHTML());qs('#sheet-b').scrollTop=sc}
  else if(f==='imp-cat'&&!isInput){ui.imp.rows[+t.dataset.i].cat=t.value}
}
document.addEventListener('input',onField);document.addEventListener('change',onField);
/* arquivos */
qs('#f-imp').addEventListener('change',function(){
  var f=this.files&&this.files[0];this.value='';if(!f)return;
  function err(m){var e=qs('#imp-err');if(e){e.textContent=m;e.hidden=false}else toast(m)}
  if(f.size>5*1024*1024){err('Arquivo grande demais (limite de 5 MB).');return}
  var rd=new FileReader();rd.onerror=function(){err('Não consegui ler o arquivo. Tente de novo.')};
  rd.onload=function(){var p=impParse(impDecode(rd.result));
    if(!p.items.length){err('Não encontrei lançamentos nesse arquivo. Use o extrato em CSV ou OFX baixado no app ou site do banco.');return}
    ui.impLimit=50;ui.imp={parsed:p,conv:p.conv,rows:impBuild(p.items,p.conv,state.tx)};openSheet('Conferir extrato',impSheetHTML())};
  rd.readAsArrayBuffer(f);
});
qs('#f-json').addEventListener('change',function(){
  var f=this.files&&this.files[0];this.value='';if(!f)return;var rd=new FileReader();
  rd.onerror=function(){toast('Não consegui ler o arquivo.')};
  rd.onload=function(){
    try{var s=sanitize(JSON.parse(rd.result));
      try{localStorage.setItem(KEY+'-antes-importar',JSON.stringify(state))}catch(e){}
      var prev=JSON.stringify(state);state=s;save();closeSheet(true);renderAll(false);toast('Backup importado',function(){state=sanitize(JSON.parse(prev));save();renderAll(false)})}
    catch(e){toast('Esse arquivo não parece um backup deste app. Nada foi alterado.')}};
  rd.readAsText(f);
});
/* swipe para apagar */
var swp=null;
document.addEventListener('pointerdown',function(e){var r=e.target.closest('.row-item');if(!r)return;swp={el:r,id:e.pointerId,sx:e.clientX,sy:e.clientY,dx:0,lock:false}});
document.addEventListener('pointermove',function(e){
  if(!swp)return;var dx=e.clientX-swp.sx,dy=e.clientY-swp.sy;
  if(!swp.lock){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.5){swp.lock=true;try{swp.el.setPointerCapture(e.pointerId)}catch(x){}}else if(Math.abs(dy)>10){swp=null;return}}
  if(swp.lock){swp.dx=Math.min(0,dx);swp.el.style.transform='translateX('+swp.dx+'px)'}
});
function swEnd(){
  if(!swp)return;var s=swp;swp=null;
  if(s.lock){ui.noClick=Date.now();
    if(s.dx<-100){var id=s.el.dataset.id;s.el.style.transition='transform .15s';s.el.style.transform='translateX(-110%)';
      setTimeout(function(){mutate('Lançamento apagado',function(){state.tx=state.tx.filter(function(t){return t.id!==id})})},140);return}
    s.el.style.transition='transform .15s';s.el.style.transform='';setTimeout(function(){s.el.style.transition=''},170)}
}
document.addEventListener('pointerup',swEnd);document.addEventListener('pointercancel',swEnd);
/* gráfico: toque para ver o valor */
function chartAt(e){
  var ch=e.target.closest('.chart');if(!ch)return;
  if(ch.classList.contains('hist-chart')){
    var s;try{s=JSON.parse(ch.dataset.v)}catch(x){return}
    var r0=ch.getBoundingClientRect(),p0=clamp((e.clientX-r0.left)/r0.width,0,1),i0=Math.round(p0*(s.length-1)),tip0=qs('.chart-tip',ch),ln0=qs('.cx',ch);
    var x0=8+(320-16)*(s.length===1?0.5:i0/(s.length-1));
    ln0.setAttribute('x1',x0);ln0.setAttribute('x2',x0);ln0.style.display='';
    tip0.hidden=false;tip0.textContent=fmtYM(s[i0].ym)+' · dívida '+M(s[i0].divida)+' · patrimônio '+M(s[i0].patrimonio);
    var tw0=tip0.offsetWidth;tip0.style.left=clamp(p0*r0.width-tw0/2,0,Math.max(0,r0.width-tw0))+'px';
    return;
  }
  var vals;try{vals=JSON.parse(ch.dataset.v)}catch(x){return}
  var r=ch.getBoundingClientRect(),p=clamp((e.clientX-r.left)/r.width,0,1),i=Math.round(p*(vals.length-1)),tip=qs('.chart-tip',ch),ln=qs('.cx',ch),W=320,x=8+(W-16)*i/(vals.length-1);
  ln.setAttribute('x1',x);ln.setAttribute('x2',x);ln.style.display='';
  tip.hidden=false;tip.textContent=(i===0?'Hoje':monthLabel(i-1))+': '+M(vals[i]);
  var tw=tip.offsetWidth;tip.style.left=clamp(p*r.width-tw/2,0,r.width-tw)+'px';
}
document.addEventListener('pointermove',function(e){if(e.target.closest&&e.target.closest('.chart')&&(e.pointerType!=='mouse'||e.buttons||true))chartAt(e)});
document.addEventListener('pointerdown',chartAt);

/* ====================== Início ====================== */
applyTheme();
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
var h0=(location.hash||'').replace('#','');if(['inicio','gastos','dividas','investir'].indexOf(h0)>=0)ui.tab=h0;
var abrirGasto=false;
try{var qs0=new URLSearchParams(location.search);
  if(qs0.get('aba')==='dividas')ui.tab='dividas';
  if(qs0.get('acao')==='gasto'){ui.tab='gastos';abrirGasto=true}
}catch(e){}
renderAll(true);
if(abrirGasto&&!prefs.pin)openTx(null);
pinLock();
if(!prefs.pin)checkNotif();
window.__mapaTeste={core:C,planoAtraso:planoAtraso,verbaPara:verbaPara,ordemAtraso:ordemAtraso,simulaRF:simulaRF,sanitize:sanitize,ctx:ctx,getState:function(){return state},parseMoney:parseMoney,impParse:impParse,impBuild:impBuild,payoffC:payoffC,mesesDesde:mesesDesde,nextDueD:nextDueD,daysInMonth:daysInMonth,pDate:pDate,cadastroInfo:cadastroInfo};
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
})();
