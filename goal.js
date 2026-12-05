var goals=[],GMAX=6;
function sanitizeGoal(g){
  if(!g||typeof g!=="object"||Array.isArray(g))return null;
  var n=Math.round(+g.n),name=typeof g.ex==="string"?g.ex.trim().slice(0,80):"";
  if(!(n>=1)||!name)return null;
  if(!KEYRE.test(g.from)||!KEYRE.test(g.to)||g.to<g.from)return null;
  return {id:typeof g.id==="string"&&g.id.length<40?g.id:String(Date.now()+Math.random()),ex:name,n:Math.min(n,99999),from:g.from,to:g.to};
}
function loadGoals(){
  var raw=null;try{raw=JSON.parse(localStorage.getItem("wk:goals"))}catch(e){raw=null}
  if(!Array.isArray(raw)){try{var one=JSON.parse(localStorage.getItem("wk:goal"));raw=one?[one]:[]}catch(e){raw=[]}}
  goals=raw.map(sanitizeGoal).filter(Boolean).slice(0,GMAX);
}
loadGoals();
function persistGoals(){try{localStorage.setItem("wk:goals",JSON.stringify(goals));localStorage.removeItem("wk:goal")}catch(e){}}
try{if(localStorage.getItem("wk:goal")!==null&&localStorage.getItem("wk:goals")===null)persistGoals()}catch(e){}
function dkey(k){var p=k.split("-");return new Date(+p[0],+p[1]-1,+p[2])}
function ddiff(a,b){return Math.round((dkey(b)-dkey(a))/864e5)}
function addDays(k,n){var d=dkey(k);d.setDate(d.getDate()+n);return key(d.getFullYear(),d.getMonth(),d.getDate())}
function todayKey(){var t=new Date();return key(t.getFullYear(),t.getMonth(),t.getDate())}
function fmtKey(k){var p=k.split("-");return +p[2]+" "+MONTHS_GEN[+p[1]-1]}
function plRep(n){var a=n%10,b=n%100;return (a==1&&b!=11)?"повтор":(a>=2&&a<=4&&(b<10||b>=20))?"повтора":"повторов"}
function goalDone(g){
  var want=g.ex.toLowerCase(),sum=0;
  Object.keys(data).forEach(function(k){if(k<g.from||k>g.to)return;(data[k].ex||[]).forEach(function(x){if(x.n.trim().toLowerCase()==want)sum+=x.s*x.r})});
  return sum;
}
function goalInfo(g){
  var done=goalDone(g),left=ddiff(todayKey(),g.to),p=Math.min(1,done/g.n),st;
  if(done>=g.n)st="done";else if(left<0)st="over";else if(done==0)st="start";else if(p>=0.8)st="near";else st="run";
  var CAP={start:"Старт",run:"В пути",near:"Почти у цели",done:"Выполнено",over:"Срок вышел"};
  var more=Math.max(0,g.n-done),msg={start:"Первые повторы впереди. Начать можно сегодня.",run:"Осталось "+more+" "+plRep(more)+".",near:"Совсем чуть-чуть: осталось "+more+" "+plRep(more)+".",done:"Цель выполнена. Можно поставить новую.",over:"Не хватило "+more+" "+plRep(more)+"."}[st];
  return {g:g,ex:g.ex,n:g.n,done:done,left:left,more:more,p:p,st:st,cap:CAP[st],msg:msg};
}
function goalBar(I){
  var b=el("div","gbar"+(I.n>24?" gcont":""));
  if(I.n>24){var i=el("i");i.style.width=Math.round(I.p*100)+"%";b.append(i)}
  else for(var k=0;k<I.n;k++){var s=el("i");if(k<I.done)s.className="on";b.append(s)}
  return b;
}
function goalCard(I){
  var c=el("button","gcard g-"+I.st);c.onclick=function(){openGoalSheet(I.g.id)};
  var top=el("div","gtop"),num=el("div","gnum");
  top.append(el("span","glabel",I.ex),el("span","gcap",I.cap));
  num.append(el("b",null,I.done),el("small",null,"/ "+I.n+" "+plRep(I.n)));
  var pct=Math.round(I.p*100),dial=el("div","gdial");dial.style.setProperty("--p",pct);dial.setAttribute("data-p",pct);
  c.append(top,num,dial,el("p","gmore",I.msg));
  return c;
}
function goalsSection(){
  var f=document.createDocumentFragment();
  f.append(el("p","th","Цели"));
  var list=goals.map(function(g){return goalInfo(g)});
  if(!list.length){var e=el("button","gcard gnone");e.onclick=function(){openGoalSheet(null)};e.append(el("span","glabel","Цели"),el("b",null,"Поставить первую цель"),el("span","gcap","Например, 100 отжиманий за месяц"));f.append(e)}
  else list.forEach(function(I){f.append(goalCard(I))});
  var add=el("button","plink gadd","+ Новая цель");add.onclick=function(){if(goals.length>=GMAX){noteText("Можно держать до "+GMAX+" целей. Удали одну, чтобы добавить новую.");return}openGoalSheet(null)};
  f.append(add);return f;
}
function openGoalSheet(id){
  var g=id?goals.filter(function(x){return x.id==id})[0]:null,isNew=!g;
  var I=g?goalInfo(g):null,presets=[7,14,30],pn=[50,100,200];
  var d={ex:g?g.ex:"",n:g?g.n:100,days:g?ddiff(g.from,g.to)+1:30,from:g?g.from:todayKey()};
  if(g&&I.st=="over"){d.from=todayKey()}
  var custom=presets.indexOf(d.days)<0;
  sheet.replaceChildren(el("h2","title",isNew?"Новая цель":"Цель"));
  sheet.append(el("p","glabel","Упражнение"));
  var dl=el("datalist"),seen={};dl.id="gex";
  Object.keys(data).forEach(function(k){(data[k].ex||[]).forEach(function(x){var nm=x.n.trim();if(nm&&!seen[nm.toLowerCase()]){seen[nm.toLowerCase()]=1;var o=el("option");o.value=nm;dl.append(o)}})});
  var ei=el("input","gname");ei.placeholder="Например, Отжимания";ei.setAttribute("list","gex");ei.value=d.ex;ei.oninput=function(){d.ex=ei.value};
  sheet.append(dl,ei);
  sheet.append(el("p","glabel","Сколько повторов"));
  var nc=el("div","chips");
  function paintN(){Array.prototype.forEach.call(nc.children,function(b,i){b.setAttribute("aria-pressed",d.n==pn[i])})}
  pn.forEach(function(p){var b=el("button","chip",String(p));b.onclick=function(){d.n=p;ni.value=p;paintN()};nc.append(b)});
  var ni=el("input","gname gnum2");ni.type="number";ni.inputMode="numeric";ni.min="1";ni.max="99999";ni.value=d.n;ni.setAttribute("aria-label","Количество повторов");
  ni.oninput=function(){d.n=Math.max(1,Math.min(99999,Math.round(+ni.value||1)));paintN()};
  sheet.append(nc,ni);paintN();
  sheet.append(el("p","glabel","На какой срок"));
  var pc=el("div","chips"),cw=el("div","gcustom"),ci=el("input");
  function paint(){Array.prototype.forEach.call(pc.children,function(b,i){b.setAttribute("aria-pressed",i<3?(!custom&&d.days==presets[i]):custom)});cw.hidden=!custom}
  presets.forEach(function(p){var b=el("button","chip",p+" дней");b.onclick=function(){custom=false;d.days=p;paint()};pc.append(b)});
  var cb=el("button","chip","Свой срок");cb.onclick=function(){custom=true;ci.value=d.days;paint()};pc.append(cb);
  ci.type="number";ci.inputMode="numeric";ci.min="1";ci.max="365";ci.value=d.days;ci.setAttribute("aria-label","Срок в днях");
  ci.oninput=function(){d.days=Math.max(1,Math.min(365,Math.round(+ci.value||1)))};
  cw.append(ci,el("span",null,"дней"));sheet.append(pc,cw);paint();
  sheet.append(el("p","hint","Считаются повторы этого упражнения за срок. Отсчёт идёт с "+fmtKey(d.from)+"."));
  var sv=el("button","go",isNew?"Добавить цель":"Сохранить цель");
  sv.onclick=function(){
    var ng=sanitizeGoal({id:g?g.id:null,ex:d.ex,n:d.n,from:d.from,to:addDays(d.from,d.days-1)});
    if(!ng){ei.focus();return}
    if(g)goals[goals.indexOf(g)]=ng;else goals.push(ng);
    persistGoals();closeSheet();
  };
  sheet.append(sv);
  if(g){var del=el("button","clr","Удалить цель");del.onclick=function(){goals=goals.filter(function(x){return x!==g});persistGoals();closeSheet()};sheet.append(del)}
  scrim.classList.add("on");
}
