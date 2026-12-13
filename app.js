"use strict";
const KEY = 'ursinho.financeiro.v2';
const CATEGORIES = ["Sem categoria","Moradia","Alimentação","Transporte","Saúde","Lazer","Compras","Serviços","Cartão de crédito","Educação","Salário","Renda extra","Outros"];
function prefs(d=data) {return {themeMode:d.theme,color:'pink',name:'',visible:true,voxel:true,reminders:true,goals:[],received:[],...(d.v4||{})}}
function validExtra(d){
 const cats=CATEGORIES;
 if(d.v4!==undefined){
  const p=d.v4;
  if(!p||typeof p!=='object'||Array.isArray(p))return false;
  if(p.themeMode!==undefined&&!['light','dark','auto'].includes(p.themeMode))return false;
  if(p.color!==undefined&&!['pink','lilac','mint','blue'].includes(p.color))return false;
  if(p.name!==undefined&&(typeof p.name!=='string'||p.name.length>40))return false;
  for(const k of ['visible','voxel','reminders'])if(p[k]!==undefined&&typeof p[k]!=='boolean')return false;
  if(p.goals!==undefined&&(!Array.isArray(p.goals)||p.goals.length>5000||new Set(p.goals.map(g=>g?.id)).size!==p.goals.length||!p.goals.every(g=>g&&typeof g.id==='string'&&g.id.length<=100&&typeof g.title==='string'&&g.title.trim()&&g.title.length<=60&&Number.isSafeInteger(g.target)&&g.target>0&&g.target<=999999999999&&Number.isSafeInteger(g.saved)&&g.saved>=0&&g.saved<=999999999999&&['◎','✈','⌂','♡','▣'].includes(g.icon))))return false;
  if(p.received!==undefined&&(!Array.isArray(p.received)||p.received.length>50000||!p.received.every(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id))))return false;
 }
 for(const s of d.series){
  if(s.category!==undefined&&!cats.includes(s.category))return false;
  if(s.categoryRules!==undefined&&(!Array.isArray(s.categoryRules)||s.categoryRules.length>50000||!s.categoryRules.every(r=>r&&validMonth(r.from)&&(!r.to||(validMonth(r.to)&&r.to>=r.from))&&cats.includes(r.category))))return false;
 }
 return true;
}
function categoryOf(s,m){
 let category=CATEGORIES.includes(s.category)?s.category:'Sem categoria';
 for(const r of s.categoryRules||[])if(m>=r.from&&(!r.to||m<=r.to))category=r.category;
 return category;
}
function setCategoryRule(s,m,scope,category){
 (s.categoryRules??(s.categoryRules=[])).push({from:scope==='all'?ym(s.date):m,...(scope==='one'?{to:m}:{}),category});
}

const $ = (id) => document.getElementById(id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ym = (d) => d.slice(0, 7);
const monthIndex = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
function monthAt(i) { return `${String(Math.floor(i / 12)).padStart(4, '0')}-${String(i % 12 + 1).padStart(2, '0')}`; }
function validMonth(m) { return typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && +m.slice(0, 4) >= 1900; }
function lastDay(m) { const [y, n] = m.split('-').map(Number); return new Date(y, n, 0).getDate(); }
function validDate(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && validMonth(ym(d)) && +d.slice(8) >= 1 && +d.slice(8) <= lastDay(ym(d)); }
function dateInMonth(m, d) { return `${m}-${String(Math.min(d, lastDay(m))).padStart(2, '0')}`; }
const formatMoney = (n) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n / 100);
const money = n => prefs().visible ? formatMoney(n) : 'R$ ••••';
// Currency input is never masked, rounded, or modified while typing.
const MONEY_ERROR = 'Informe um valor válido com até duas casas decimais. Exemplos: 1234,56, 1234.56 ou 1.234,56. Para milhares sem centavos, digite 1234 ou 1.234,00.';
const editMoney = n => {
    const digits = String(n).padStart(3, '0');
    return digits.slice(0,-2)+','+digits.slice(-2);
};
function parseMoney(raw, allowZero = false) {
    if (typeof raw !== 'string' || raw.length > 80) return NaN;
    const t = raw.trim().replace(/^R\$[ \u00a0\u202f]*/, '');
    let whole, fractional = '';
    if (/^\d+$/.test(t)) {
        whole = t;
    } else if (/^\d*[,.]\d{1,2}$/.test(t)) {
        [whole, fractional] = t.split(/[,.]/);
        whole = whole || '0';
    } else if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(t)) {
        const [a,b] = t.split(',');
        whole = a.replace(/\./g,''); fractional = b;
    } else if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(t)) {
        const [a,b] = t.split('.');
        whole = a.replace(/,/g,''); fractional = b;
    } else {
        // An isolated separator followed by three digits is ambiguous:
        // never silently interpret it as a decimal or thousands separator.
        return NaN;
    }
    const digits = (whole + fractional.padEnd(2,'0')).replace(/^0+(?=\d)/,'');
    if (digits.length > 12) return NaN;
    const cents = Number(digits);
    return Number.isSafeInteger(cents) && cents <= 999999999999 && (allowZero ? cents >= 0 : cents > 0) ? cents : NaN;
}
const MONEY_FIELDS = ['amount','goalTarget','goalSaved','depositValue','requestAmount'];
function refreshMoneyPreview(id) {
    const input = $(id), hint = $(id+'Preview'), raw = input.value;
    if (!raw.trim()) {
        hint.textContent = 'Ex.: 123,45 ou 123.45';
        hint.classList.remove('invalid');
        input.removeAttribute('aria-invalid');
        return;
    }
    const cents = parseMoney(raw,id==='goalSaved');
    const valid = Number.isSafeInteger(cents);
    hint.textContent = valid ? 'Valor reconhecido: '+formatMoney(cents) : 'Valor incompleto ou ambíguo. Use 1234,56 ou 1234.56.';
    hint.classList.toggle('invalid',!valid);
    if(valid)input.removeAttribute('aria-invalid');else input.setAttribute('aria-invalid','true');
}
function bindMoneyPreviews() {
    for (const id of MONEY_FIELDS) {
        const input = $(id);
        input.addEventListener('input',()=>refreshMoneyPreview(id));
        input.addEventListener('change',()=>refreshMoneyPreview(id));
        refreshMoneyPreview(id);
    }
}
function occurrence(s, m) { const diff = monthIndex(m) - monthIndex(ym(s.date)); if (diff < 0 || (s.repeat === 'once' && diff !== 0) || (s.repeat === 'installments' && diff >= s.installments))
    return null; const c = { ...(s.changes[m] || {}) }; for (const rule of s.rules || []) {
    if (m >= rule.from && (!rule.to || m <= rule.to)) {
        const { day, ...rest } = rule.patch;
        Object.assign(c, rest);
        if (day !== undefined)
            c.date = dateInMonth(m, day);
    }
} if (c.deleted)
    return null; const base = s.repeat === 'installments' ? Math.floor(s.cents / s.installments) + (diff < s.cents % s.installments ? 1 : 0) : s.cents; return { id: s.id, month: m, kind: s.kind, title: c.title ?? s.title, cents: c.cents ?? base, date: c.date ?? dateInMonth(m, +s.date.slice(8)), notes: c.notes ?? s.notes, category: categoryOf(s,m), paid: c.paid ?? false, repeat: s.repeat, part: diff + 1, installments: s.installments }; }
function validData(x) { if (!x || x.version !== 2 || !['light', 'dark'].includes(x.theme) || !Array.isArray(x.series) || x.series.length > 50000)
    return false; const ids = new Set(); const cents = (n) => Number.isSafeInteger(n) && n > 0 && n <= 999999999999; const str = (v, len) => typeof v === 'string' && v.length <= len; for (const s of x.series) {
    if (!s || !str(s.id, 100) || !s.id || ids.has(s.id) || !['income', 'expense'].includes(s.kind) || !str(s.title, 100) || !s.title.trim() || !cents(s.cents) || !validDate(s.date) || !str(s.notes, 2000) || !['once', 'monthly', 'installments'].includes(s.repeat) || !Number.isInteger(s.installments) || s.installments < 1 || s.installments > 360 || s.repeat === 'installments' && (s.installments < 2 || s.cents < s.installments) || !s.changes || typeof s.changes !== 'object' || Array.isArray(s.changes))
        return false;
    ids.add(s.id);
    for (const [m, c0] of Object.entries(s.changes)) {
        const c = c0;
        if (!validMonth(m) || !c || typeof c !== 'object' || Array.isArray(c))
            return false;
        if (c.title !== undefined && (!str(c.title, 100) || !c.title.trim()) || c.cents !== undefined && !cents(c.cents) || c.date !== undefined && (!validDate(c.date) || ym(c.date) !== m) || c.notes !== undefined && !str(c.notes, 2000) || c.paid !== undefined && typeof c.paid !== 'boolean' || c.deleted !== undefined && typeof c.deleted !== 'boolean')
            return false;
    }
    if (s.rules !== undefined) {
        if (!Array.isArray(s.rules) || s.rules.length > 50000)
            return false;
        for (const rule of s.rules) {
            if (!rule || !validMonth(rule.from) || (rule.to !== undefined && (!validMonth(rule.to) || rule.to < rule.from)) || !rule.patch || typeof rule.patch !== 'object' || Array.isArray(rule.patch))
                return false;
            const p = rule.patch;
            if (Object.keys(p).some(k => !['title', 'cents', 'day', 'notes', 'deleted'].includes(k)) || p.title !== undefined && (!str(p.title, 100) || !p.title.trim()) || p.cents !== undefined && !cents(p.cents) || p.day !== undefined && (!Number.isInteger(p.day) || p.day < 1 || p.day > 31) || p.notes !== undefined && !str(p.notes, 2000) || p.deleted !== undefined && typeof p.deleted !== 'boolean')
                return false;
        }
    }
} return validExtra(x); }
let data = { version: 2, theme: 'light', series: [] }, storageOK = true, loadError = '';
try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
        const parsed = JSON.parse(raw);
        if (!validData(parsed))
            throw Error('Dados inválidos');
        data = parsed;
    }
    else {
        localStorage.setItem(KEY, JSON.stringify(data));
    }
}
catch (e) {
    storageOK = false;
    loadError = 'Não foi possível ler ou gravar os dados locais. Nenhum dado existente será sobrescrito. Verifique o armazenamento do navegador.';
}
let snapshotWarning='';
if(storageOK){try{const old=localStorage.getItem(KEY);if(old&&!localStorage.getItem(KEY+'.pre-v4')&&!JSON.parse(old).v4)localStorage.setItem(KEY+'.pre-v4',old)}catch{snapshotWarning='Não foi possível criar a cópia local pré-4.0. Baixe um backup manual em Ajustes.'}}
function buildV4(){
 let selectedDay=+today().slice(8),reportMode='analysis',goalEditing=null,depositId=null,incoming=null;
 const palette=['#ba91d9','#e6a0c1','#86c6ab','#8cb2de','#e0bb88','#c5a5b1','#b3a8d9','#9ac2c2','#c4b4a1','#b1bf91','#c0a0bd','#8da7c8','#c9b9d3'];
 const categoryIcons={'Moradia':'⌂','Alimentação':'◈','Transporte':'↗','Saúde':'♡','Lazer':'☆','Compras':'▧','Serviços':'▤','Cartão de crédito':'▣','Educação':'▥','Salário':'↙','Renda extra':'＋','Outros':'⋯'};
 function newId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
 function updatePrefs(patch,success=''){const n=clone();n.v4={...prefs(n),...patch};return commit(n,success)}
 function monthRows(m){return data.series.map(s=>occurrence(s,m)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title))}
 const total=(r)=>r.reduce((a,x)=>a+x.cents,0);
 const expenseRows=m=>monthRows(m).filter(x=>x.kind==='expense');
 function matchFilter(x){const q=$('searchEntries').value.trim().toLocaleLowerCase('pt-BR'),cat=$('categoryFilter').value;return (!cat||cat==='all'||cat===x.category)&&(!q||[x.title,x.notes,x.category].join(' ').toLocaleLowerCase('pt-BR').includes(q))}
 function miniList(root,items,empty='Nenhum lançamento.'){
  root.replaceChildren();
  if(!items.length){root.append(create('p','empty',empty));return}
  for(const x of items){
   const r=create('div','mini-row'),symbol=create('span','mini-symbol '+(x.kind==='income'?'income':'expense'),categoryIcons[x.category]||(x.kind==='income'?'↙':'↗'));
   cardArea(r,()=>openEdit(x));
   const main=button('',()=>openEdit(x),'mini-main');main.append(create('b','',x.title),create('small','',x.date.split('-').reverse().join('/')+' · '+x.category));
   const val=create('div','mini-value');const value=button((x.kind==='income'?'+ ':'− ')+money(x.cents),()=>openEdit(x),'mini-amount '+(x.kind==='income'?'income-text':''));value.setAttribute('aria-label','Editar valor de '+x.title);val.append(value);
   {const status=button(x.kind==='income'?(x.paid?'✓ Recebido':'A receber'):(x.paid?'✓ Pago':x.date<today()?'! Vencido':'A pagar'),()=>togglePaid(x),'mini-status'+(x.paid?' paid':''));status.setAttribute('aria-pressed',String(x.paid));val.append(status)}
   r.append(symbol,main,val);root.append(r)
  }
 }
 function progress(root,value){const track=create('div','progress'),bar=create('span');bar.style.width=Math.max(0,Math.min(100,value))+'%';track.append(bar);root.append(track)}
 function goalCard(g,compact=false){
  const r=create('div',compact?'goal-content':'v4-card goal-content');
  const p=prefs(),pct=Math.round(g.saved/g.target*100);
  const head=create('div','goal-head'),sym=create('span','mini-symbol',g.icon),txt=create('div','goal-text'),percent=create('b','goal-percent',p.visible?pct+'%':'•••');
  txt.append(create('b','',g.title),create('small','',money(g.saved)+' de '+money(g.target)));head.append(sym,txt,percent);r.append(head);clickable(head,()=>openGoal(g),'Editar meta '+g.title);progress(r,p.visible?pct:0);cardArea(r,()=>openGoal(g));
  if(!compact){r.append(create('p','hint',g.saved>=g.target?'Meta alcançada!':'Falta '+money(g.target-g.saved)));const buttons=create('div','goal-buttons');buttons.append(button('＋ Guardar dinheiro',()=>openDeposit(g),'button secondary'),button('Editar',()=>openGoal(g),'button secondary'));r.append(buttons)}
  return r
 }
 function showReport(mode){reportMode=mode;setView('reports')}
 function render(all,inc,exp,paid){
  const p=prefs(),sumExp=total(exp),pct=sumExp?Math.round(paid/sumExp*100):0;
  $('greeting').textContent=p.name?'Olá, '+p.name+'!':'Olá, tudo bem?';
  document.querySelector('.voxel-backdrop')?.toggleAttribute('hidden',!p.voxel);
  $('privacy').setAttribute('aria-pressed',String(!p.visible));$('privacy').title=p.visible?'Ocultar valores':'Mostrar valores';
  $('walletPrivacy').setAttribute('aria-pressed',String(!p.visible));
  $('payPercent').textContent=p.visible?pct+'%':'•••';$('payProgress').style.width=(p.visible?pct:0)+'%';
  $('payCount').textContent=exp.filter(x=>x.paid).length+' de '+exp.length+' contas';
  if(document.activeElement!==$('profileName'))$('profileName').value=p.name;
  $('voxelToggle').checked=p.voxel;$('privacyToggle').checked=p.visible;$('reminderToggle').checked=p.reminders;
  document.querySelectorAll('[data-color-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.colorChoice===p.color)));
  miniList($('homeUpcoming'),exp.filter(x=>!x.paid).slice(0,3),'Nenhuma conta pendente neste mês.');
  miniList($('homeRecent'),all.slice().reverse().slice(0,3),'Nenhum lançamento neste mês.');
  const hg=$('homeGoal');hg.replaceChildren();if(p.goals.length)hg.append(goalCard(p.goals[0],true));else hg.append(create('p','empty','Crie sua primeira meta financeira.'),button('Nova meta',()=>openGoal(null),'button secondary'));
  if(view==='agenda')renderCalendar(all,exp);
  if(view==='reports')renderReports(exp);
 }
 function renderCalendar(all,exp){
  selectedDay=Math.min(Math.max(1,selectedDay),lastDay(current));const cal=$('calendar');cal.replaceChildren();
  for(const d of ['D','S','T','Q','Q','S','S'])cal.append(create('span','weekday',d));
  const first=new Date(+current.slice(0,4),+current.slice(5,7)-1,1).getDay();for(let i=0;i<first;i++)cal.append(create('span'));
  for(let day=1;day<=lastDay(current);day++){
   const date=dateInMonth(current,day),r=exp.filter(x=>x.date===date),b=button(String(day),()=>{selectedDay=day;renderCalendar(all,exp)},'cal-day'+(day===selectedDay?' selected':'')+(date===today()?' today':''));
   b.setAttribute('aria-label',date.split('-').reverse().join('/')+', '+r.length+' despesas');b.setAttribute('aria-pressed',String(day===selectedDay));
   const dots=create('span','day-dots');if(r.some(x=>x.paid))dots.append(create('i','green-dot'));if(r.some(x=>!x.paid))dots.append(create('i','red-dot'));b.append(dots);cal.append(b)
  }
  $('selectedDateTitle').textContent='Dia '+selectedDay+' · '+current.slice(5,7)+'/'+current.slice(0,4);
  miniList($('calendarDay'),all.filter(x=>x.date===dateInMonth(current,selectedDay)),'Nenhuma conta ou entrada nesta data.');
  const pending=exp.filter(x=>!x.paid);$('agendaPending').textContent=money(total(pending));$('agendaOverdue').textContent=pending.filter(x=>x.date<today()).length+' conta(s) vencida(s) · Total pendente do mês';
  miniList($('calendarPending'),pending,'Tudo pago!');
 }
 function renderReports(exp){
  const p=prefs(),goals=reportMode==='goals';
  $('analysisPanel').hidden=goals;$('goalsPanel').hidden=!goals;$('period').hidden=goals;
  for(const [id,active] of [['analysisTab',!goals],['goalsTab',goals]]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}
  if(goals){$('goalsTotal').textContent=money(p.goals.reduce((s,g)=>s+g.saved,0));const root=$('goalsList');root.replaceChildren();if(!p.goals.length)root.append(create('p','empty','Nenhuma meta. Crie seu primeiro objetivo.'));for(const g of p.goals)root.append(goalCard(g));return}
  const sums=new Map();for(const x of exp)sums.set(x.category,(sums.get(x.category)||0)+x.cents);
  const groups=[...sums].sort((a,b)=>b[1]-a[1]),sum=total(exp);$('reportTotal').textContent=money(sum);
  const legend=$('categoryLegend');legend.replaceChildren();let pos=0,stops=[];
  groups.forEach(([c,v],i)=>{const pct=v/(sum||1)*100,clr=palette[i%palette.length];stops.push(clr+' '+pos+'% '+(pos+pct)+'%');pos+=pct;const row=button('',()=>setLedgerFilter('expense',c),'chart-row chart-category'),dot=create('span','legend-dot');row.setAttribute('aria-label','Ver despesas da categoria '+c);dot.style.background=clr;row.append(dot,create('span','',c),create('b','',p.visible?Math.round(pct)+'%':'•••'));legend.append(row)});
  if(!groups.length)legend.append(create('p','hint','Sem despesas.'));
  $('donut').style.background=p.visible&&stops.length?'conic-gradient('+stops.join(',')+')':'var(--line)';
  const idx=monthIndex(current),months=[];for(let i=3;i>=0;i--){const j=idx-i;if(j>=monthIndex('1900-01')){const m=monthAt(j);months.push({m,v:total(expenseRows(m))})}}
  const max=Math.max(1,...months.map(x=>x.v)),bars=$('historyBars');bars.replaceChildren();
  for(const {m,v} of months){const col=button('',()=>setLedgerFilter('expense','all',m),'bar-col chart-month'),bar=create('span','bar'+(m===current?' current':''));col.setAttribute('aria-label','Ver despesas de '+m);bar.style.height=(p.visible?Math.max(2,v/max*88):2)+'px';col.append(create('small','',p.visible?Math.round(v/100).toLocaleString('pt-BR'):'•••'),bar,create('small','',new Intl.DateTimeFormat('pt-BR',{month:'short'}).format(new Date(+m.slice(0,4),+m.slice(5,7)-1,1))));bars.append(col)}
  const previous=months.length>1?months[months.length-2].v:0;$('reportDelta').textContent=p.visible&&previous?((sum-previous>=0?'+':'')+Math.round((sum-previous)/previous*100)+'% vs. anterior'):'';
  miniList($('reportLargest'),exp.slice().sort((a,b)=>b.cents-a.cents).slice(0,2),'Sem despesas.');
 }
 function openGoal(g){goalEditing=g?.id||null;$('goalTitle').textContent=g?'Editar meta':'Nova meta';$('goalName').value=g?.title||'';$('goalTarget').value=g?editMoney(g.target):'';$('goalSaved').value=g?editMoney(g.saved):'0,00';$('goalIcon').value=g?.icon||'◎';$('goalError').hidden=true;$('goalDelete').hidden=!g;refreshMoneyPreview('goalTarget');refreshMoneyPreview('goalSaved');$('goalDialog').showModal()}
 function openDeposit(g){depositId=g.id;$('depositName').textContent=g.title+' · Já guardado: '+money(g.saved);$('depositValue').value='';$('depositError').hidden=true;refreshMoneyPreview('depositValue');$('depositDialog').showModal()}
 function err(id,msg){$(id).textContent=msg;$(id).hidden=false}
 function amountAllowZero(s){return parseMoney(s,true)}
 function exportCsv(){
  const quote=(v,text=false)=>{let s=String(v??'');if(text&&/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const header=['Data','Descrição','Tipo','Categoria','Valor (R$)','Situação','Frequência','Observações'];
  const lines=monthRows(current).map(x=>[quote(x.date),quote(x.title,true),quote(x.kind==='income'?'Entrada':'Saída'),quote(x.category,true),quote(editMoney(x.cents)),quote(x.paid?'Confirmado':'Pendente'),quote(x.repeat==='installments'?'Parcela '+x.part+'/'+x.installments:x.repeat==='monthly'?'Mensal':'Único'),quote(x.notes,true)].join(';'));
  download(new File(['\uFEFF'+[header.map(s=>quote(s)).join(';'),...lines].join('\r\n')],'mayfinancas-'+current+'.csv',{type:'text/csv;charset=utf-8'}));announce('CSV preparado. Guarde-o em local seguro.');
 }
 function parseRequest(hash){
  if(!hash.startsWith('#despesa='))return null;
  if(hash.length>7000)throw Error('Link muito longo.');
  const r=JSON.parse(decodeURIComponent(hash.slice(9)));
  if(!r||r.v!==1||typeof r.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(r.id)||typeof r.sender!=='string'||!r.sender.trim()||r.sender.length>40||typeof r.title!=='string'||!r.title.trim()||r.title.length>100||!Number.isSafeInteger(r.cents)||r.cents<=0||r.cents>999999999999||!validDate(r.date)||!CATEGORIES.includes(r.category)||typeof r.notes!=='string'||r.notes.length>250)throw Error('Link inválido.');
  return r;
 }
 function clearRequest(){if(location.hash.startsWith('#despesa='))history.replaceState(null,'',location.pathname+location.search);incoming=null}
 function checkRequest(){
  try{
   const r=parseRequest(location.hash);if(!r)return;
   if(prefs().received.includes(r.id)){clearRequest();announce('Esta proposta já foi recebida. Nenhuma despesa duplicada.');return}
   incoming=r;$('incomingText').textContent='De: '+r.sender+'\nDescrição: '+r.title+'\nValor: '+formatMoney(r.cents)+'\nVencimento: '+r.date.split('-').reverse().join('/')+'\nCategoria: '+r.category+(r.notes?'\nObservação: '+r.notes:'');
   if(!$('incomingDialog').open)$('incomingDialog').showModal();
  }catch{clearRequest();announce('O link de proposta de despesa é inválido.',true)}
 }
 function bind(){
  $('privacy').onclick=$('walletPrivacy').onclick=()=>updatePrefs({visible:!prefs().visible});
  $('privacyToggle').onchange=()=>updatePrefs({visible:$('privacyToggle').checked});
  $('voxelToggle').onchange=()=>updatePrefs({voxel:$('voxelToggle').checked});
  $('reminderToggle').onchange=()=>updatePrefs({reminders:$('reminderToggle').checked});
  $('saveName').onclick=()=>updatePrefs({name:$('profileName').value.trim().slice(0,40)},'Nome atualizado.');
  $('autoTheme').onclick=()=>setTheme('auto');
  document.querySelectorAll('[data-color-choice]').forEach(b=>b.onclick=()=>updatePrefs({color:b.dataset.colorChoice}));
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(prefs().themeMode==='auto')renderAll()});
  $('searchEntries').oninput=$('categoryFilter').onchange=()=>renderAll();
  $('quickAgenda').onclick=$('homeAgenda').onclick=()=>setView('agenda');
  $('quickGoals').onclick=$('homeGoals').onclick=()=>showReport('goals');
  $('homeEntries').onclick=()=>setView('entries');
  $('navAgenda').onclick=()=>setView('agenda');$('navReports').onclick=()=>showReport('analysis');
  $('analysisTab').onclick=()=>showReport('analysis');$('goalsTab').onclick=()=>showReport('goals');
  $('alerts').onclick=()=>{if(!prefs().reminders){showInfo('Lembretes','Os avisos estão desativados. Ative-os em Ajustes.');return}const now=today(),d=new Date();d.setDate(d.getDate()+7);const end=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const r=[...expenseRows(ym(now)),...(ym(end)!==ym(now)?expenseRows(ym(end)):[])].filter(x=>!x.paid&&x.date<=end);showInfo('Avisos de vencimento',r.length?r.map(x=>(x.date<now?'Vencida: ':'A pagar: ')+x.title+' · '+money(x.cents)+' · '+x.date.split('-').reverse().join('/')).join('\n'):'Nenhuma conta pendente nos próximos sete dias.');};
  $('newGoal').onclick=()=>openGoal(null);$('goalClose').onclick=()=>$('goalDialog').close();
  $('goalForm').onsubmit=e=>{e.preventDefault();const p=prefs(),title=$('goalName').value.trim(),target=parseMoney($('goalTarget').value),saved=amountAllowZero($('goalSaved').value),icon=$('goalIcon').value;if(!Number.isSafeInteger(target)||!Number.isSafeInteger(saved)||saved<0)return err('goalError',MONEY_ERROR);if(!title||title.length>60)return err('goalError','Confira o nome da meta.');const g={id:goalEditing||newId(),title,target,saved,icon};const goals=goalEditing?p.goals.map(x=>x.id===goalEditing?g:x):[...p.goals,g];if(goals.length>5000)return err('goalError','Limite de metas atingido.');if(updatePrefs({goals},'Meta salva.'))$('goalDialog').close();else err('goalError','Não foi possível salvar.');};
  $('goalDelete').onclick=()=>{const id=goalEditing;$('goalDialog').close();showInfo('Excluir meta?','O objetivo e seu valor reservado serão removidos do aplicativo.',()=>updatePrefs({goals:prefs().goals.filter(g=>g.id!==id)},'Meta excluída.'),'Excluir')};
  $('depositClose').onclick=()=>$('depositDialog').close();
  $('depositForm').onsubmit=e=>{e.preventDefault();const val=parseMoney($('depositValue').value),p=prefs(),g=p.goals.find(x=>x.id===depositId);if(!Number.isSafeInteger(val))return err('depositError',MONEY_ERROR);if(!g||g.saved+val>999999999999)return err('depositError','Valor acumulado acima do limite ou meta não encontrada.');if(updatePrefs({goals:p.goals.map(x=>x.id===g.id?{...x,saved:x.saved+val}:x)},'Economia registrada.'))$('depositDialog').close();else err('depositError','Não foi possível salvar.');};
  $('exportEntries').onclick=$('exportReport').onclick=$('exportSettings').onclick=exportCsv;
  $('backupV3').onclick=()=>{try{const raw=localStorage.getItem(KEY+'.pre-v4');if(!raw){showInfo('Backup pré-4.0','Não existe uma cópia anterior neste navegador. Use Baixar backup para guardar os dados atuais.');return}download(new File([raw],'mayfinancas-pre-v4-'+today()+'.json',{type:'application/json'}));announce('Cópia anterior preparada. Guarde em local seguro.')}catch{announce('Não foi possível acessar a cópia anterior.',true)}};
  $('sendExpense').onclick=()=>{$('requestForm').reset();$('requestSender').value=prefs().name;$('requestDate').value=today();$('requestError').hidden=true;refreshMoneyPreview('requestAmount');$('requestDialog').showModal()};
  $('requestClose').onclick=()=>$('requestDialog').close();
  $('requestForm').onsubmit=async e=>{e.preventDefault();const r={v:1,id:newId(),sender:$('requestSender').value.trim(),title:$('requestTitle').value.trim(),cents:parseMoney($('requestAmount').value),date:$('requestDate').value,category:$('requestCategory').value,notes:$('requestNotes').value.trim()};if(!Number.isSafeInteger(r.cents))return err('requestError',MONEY_ERROR);const hash='#despesa='+encodeURIComponent(JSON.stringify(r));try{parseRequest(hash)}catch{return err('requestError','Confira os dados da proposta.')}const u=new URL('./',location.href);u.hash=hash;$('requestDialog').close();try{if(navigator.share){await navigator.share({title:'Proposta de despesa · Mayfinanças',text:'Confira a proposta e aceite somente se estiver de acordo.',url:u.href});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(u.href);announce('Link da proposta copiado. Envie à pessoa desejada.')}catch{showInfo('Copiar link da proposta',u.href)}};
  $('incomingClose').onclick=()=>$('incomingDialog').close();
  $('incomingReject').onclick=()=>{clearRequest();$('incomingDialog').close();announce('Proposta recusada. Nenhuma despesa registrada.')};
  $('incomingAccept').onclick=()=>{if(!incoming)return;const r=incoming,p=prefs();if(p.received.includes(r.id)){clearRequest();$('incomingDialog').close();announce('Proposta já registrada.');return}if(p.received.length>=50000){announce('Limite de propostas atingido.',true);return}const n=clone();n.v4={...p,received:[...p.received,r.id]};n.series.push({id:newId(),kind:'expense',title:r.title,cents:r.cents,date:r.date,notes:('Proposta de '+r.sender+(r.notes?' · '+r.notes:'')).slice(0,2000),category:r.category,repeat:'once',installments:1,changes:{}});if(commit(n,'Despesa recebida e registrada como pendente.')){clearRequest();$('incomingDialog').close();updateMonth(ym(r.date));setView('entries')}};
  window.addEventListener('hashchange',checkRequest);
 }
 // The existing render() handles all original financial calculations.
 function renderAll(){window.__mfRender()}
 return {render,matchFilter,bind,checkRequest,categoryIcons,showReport};
}
const V4=buildV4();
let current = ym(today()), filter = 'all', editing = null, page = 0, installPrompt = null, view = 'home';
function addRule(s, month, scope, patch) { (s.rules ?? (s.rules = [])).push({ from: scope === 'all' ? ym(s.date) : month, ...(scope === 'one' ? { to: month } : {}), patch }); }
function selectedScope(name) { return (document.querySelector(`input[name=${name}]:checked`)?.value || 'one'); }
function announce(msg, error = false) { const n = $('notice'); n.textContent = msg; n.hidden = false; n.classList.toggle('error', error); }
function commit(next, success = '') { if (!storageOK) {
    announce(loadError, true);
    return false;
} try {
    if(!validData(next))throw Error('Dados inválidos');
    localStorage.setItem(KEY, JSON.stringify(next));
    data = next;
    if (success)
        announce(success);
    render();
    return true;
}
catch {
    announce('Não foi possível salvar. Libere espaço ou permita o armazenamento local. Nenhuma alteração foi aplicada.', true);
    return false;
} }
const clone = () => JSON.parse(JSON.stringify(data));
function applyTheme(){
 const p=prefs(), dark=p.themeMode==='auto'?window.matchMedia?.('(prefers-color-scheme: dark)').matches:p.themeMode==='dark';
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.documentElement.dataset.color=p.color;
 $('theme').textContent=dark?'☀':'☾';
 $('theme').setAttribute('aria-label',dark?'Ativar tema claro':'Ativar tema escuro');
 for(const [id,t,label] of [['lightTheme','light','Claro'],['darkTheme','dark','Escuro'],['autoTheme','auto','Automático']]){
  $(id).textContent=(p.themeMode===t?'✓ ':'')+label;$(id).setAttribute('aria-pressed',String(p.themeMode===t));
 }
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#14131c':'#f6f5fa');
}
function create(tag, cls = '', text = '') { const el = document.createElement(tag); if (cls)
    el.className = cls; el.textContent = text; return el; }
function button(text, fn, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', fn); return b; }
function updateMonth(m) { if (!validMonth(m))
    return; current = m; render(); }

function setLedgerFilter(value,category='all',month=current){
 if(validMonth(month))current=month;
 filter=value;$('searchEntries').value='';$('categoryFilter').value=category;
 document.querySelectorAll('[data-filter]').forEach(b=>{const active=b.dataset.filter===value;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});
 setView('entries');
}
function filterMatches(x){return filter==='all'||filter===x.kind||(x.kind==='expense'&&((filter==='pending'&&!x.paid)||(filter==='paid'&&x.paid)||(filter==='overdue'&&!x.paid&&x.date<today())))}
function clickable(el,action,label){
 if(!el)return;el.classList.add('clickable-data');
 if(el.tagName!=='BUTTON'){el.setAttribute('role','button');el.setAttribute('tabindex','0');el.addEventListener('keydown',e=>{if(e.target===el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();action()}})}
 if(label)el.setAttribute('aria-label',label);el.addEventListener('click',action);
}
function cardArea(el,action){
 if(!el)return;el.classList.add('clickable-area');
 el.addEventListener('click',e=>{if(e.target.closest('button,a,input,select,textarea,label,[role="button"]'))return;e.stopPropagation();action()});
}
function bindFinancialNavigation(){
 for(const [id,dest,label] of [['income','income','entradas'],['expense','expense','despesas'],['paidTotal','paid','despesas pagas'],['pendingTotal','pending','despesas a pagar']])clickable($(id).closest('.metric'),()=>setLedgerFilter(dest),'Ver '+label);
 clickable($('balance'),()=>setLedgerFilter('all'),'Ver lançamentos que compõem o saldo');
 cardArea($('balance').closest('.wallet'),()=>setLedgerFilter('all'));
 clickable($('payPercent').closest('.paycard'),()=>setLedgerFilter('paid'),'Ver despesas pagas');
 clickable($('agendaPending'),()=>setLedgerFilter('pending'),'Ver despesas a pagar');
 clickable($('agendaOverdue'),()=>setLedgerFilter('overdue'),'Ver despesas vencidas');
 clickable($('donut'),()=>setLedgerFilter('expense'),'Ver despesas no extrato');
 clickable($('reportDelta'),()=>setLedgerFilter('expense'),'Ver despesas do mês');
 clickable($('goalsTotal'),()=>{if(prefs().goals.length)$('goalsList').scrollIntoView({block:'start',behavior:'smooth'});else $('newGoal').click()},'Ver metas financeiras');
 cardArea($('goalsTotal').closest('.wallet'),()=>$('goalsTotal').click());
 clickable($('greeting'),()=>{setView('settings');$('profileName').focus()},'Editar nome do perfil');
 clickable(document.querySelector('.topbar .mascot'),()=>{setView('settings');$('profileName').focus()},'Abrir perfil e ajustes');
 clickable($('count'),()=>setLedgerFilter('all'),'Limpar filtros e ver todos os lançamentos');
 for(const [id,action] of [['homeUpcoming',()=>setLedgerFilter('pending')],['homeRecent',()=>setLedgerFilter('all')],['homeGoal',()=>V4.showReport('goals')],['calendarPending',()=>setLedgerFilter('pending')],['reportLargest',()=>setLedgerFilter('expense')]])cardArea($(id),action);
 for(const [id,action] of [['homeAgenda',()=>setView('agenda')],['homeGoals',()=>V4.showReport('goals')],['homeEntries',()=>setLedgerFilter('all')]])clickable($(id).closest('.section-head')?.querySelector('h2'),action);
}

function render() {
    applyTheme();
    $('monthTitle').textContent = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(+current.slice(0, 4), +current.slice(5, 7) - 1, 1));
    $('prev').toggleAttribute('disabled', current === '1900-01');
    $('next').toggleAttribute('disabled', current === '9999-12');
    const all = data.series.map(s => occurrence(s, current)).filter((x) => x !== null).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    const sum = (list) => list.reduce((n, x) => n + x.cents, 0);
    const inc = all.filter(x => x.kind === 'income'), exp = all.filter(x => x.kind === 'expense');
    const paid = sum(exp.filter(x => x.paid));
    $('income').textContent = money(sum(inc));
    $('expense').textContent = money(sum(exp));
    $('balance').textContent = money(sum(inc) - sum(exp));
    $('paidTotal').textContent = money(paid);
    $('pendingTotal').textContent = money(sum(exp) - paid);
    const biggest = new Set(exp.slice().sort((a, b) => b.cents - a.cents || a.id.localeCompare(b.id)).slice(0, 2).map(x => x.id));
    const list = all.filter(x => filterMatches(x) && V4.matchFilter(x));
    $('count').textContent = `${list.length} de ${all.length}`;
    const root = $('entries');
    root.replaceChildren();
    if (!list.length) {
        const e = create('div', 'empty');
        e.append(create('span', 'heart', '♡'), create('p', '', all.length ? 'Nenhum lançamento neste filtro.' : 'Ainda não há lançamentos neste mês. Use os botões acima para começar.'));
        root.append(e);
    }
    for (const x of list) {
        const overdue = x.kind === 'expense' && !x.paid && x.date < today();
        const row = create('article', 'entry' + (biggest.has(x.id) ? ' big' : ''));
        row.dataset.id = x.id;
        cardArea(row,()=>openEdit(x));
        const head = button('', () => openEdit(x), 'entry-main entry-open');
        head.setAttribute('aria-label', `Abrir ${x.kind === 'income' ? 'entrada' : 'despesa'}: ${x.title}`);
        const ico = create('span', `entry-icon ${x.kind}`, V4.categoryIcons[x.category] || (x.kind === 'income' ? '↙' : '↗'));
        ico.setAttribute('aria-hidden', 'true');
        const info = create('span', 'entry-info');
        info.append(create('span', 'entry-name', x.title), create('span', 'entry-meta', `${x.date.split('-').reverse().join('/')} · ${x.category} · ${x.repeat === 'monthly' ? 'Mensal' : x.repeat === 'installments' ? `Parcela ${x.part} de ${x.installments}` : 'Único'}`));
        const amount = create('span', `entry-amount ${x.kind}-text`, `${x.kind === 'income' ? '+' : '−'} ${money(x.cents)}`);
        head.append(ico, info, amount);
        row.append(head);
        const frequencyText=x.repeat==='once'?'Único':x.repeat==='monthly'?'Mensal':`Parcelado (${x.part}/${x.installments})`;
        const frequency=button('Frequência: '+frequencyText+' ›',()=>openEdit(x,'repeat'),'frequency-link');
        frequency.setAttribute('aria-label','Alterar frequência de '+x.title);row.append(frequency);
        if (x.notes) row.append(button(`Obs.: ${x.notes}`,()=>openEdit(x,'notes'),'entry-note note-link'));
        const actions = create('div', 'entry-actions');
        {
            const inc = x.kind === 'income';
            const status = button(inc ? (x.paid ? '✓ Recebido (desmarcar)' : 'Marcar como recebido') : (x.paid ? '✓ Pago (desmarcar)' : overdue ? 'Vencido · Marcar pago' : 'Marcar como pago'), () => togglePaid(x), `status-btn${overdue ? ' overdue' : ''}`);
            status.setAttribute('aria-pressed', String(x.paid));
            status.setAttribute('aria-label', `${inc ? (x.paid ? 'Desmarcar recebimento' : 'Marcar como recebido') : (x.paid ? 'Desmarcar pagamento' : 'Marcar como pago')}: ${x.title}`);
            actions.append(status);
        }
        const minis = create('div', 'mini-actions');
        const edit = button('Editar', () => openEdit(x));
        edit.setAttribute('aria-label', `Editar ${x.title}`);
        const del = button('Excluir', () => remove(x));
        del.setAttribute('aria-label', `Excluir ${x.title}`);
        minis.append(edit, del);
        actions.append(minis);
        row.append(actions);
        root.append(row);
    }
    V4.render(all,inc,exp,paid);
}
function togglePaid(x) { const n = clone(); const s = n.series.find(s => s.id === x.id); if (!s)
    return; s.changes[x.month] = { ...s.changes[x.month], paid: !x.paid }; commit(n, x.paid ? 'Status desmarcado neste mês.' : 'Status registrado somente neste mês.'); }
function showInfo(title, msg, confirm, label = 'Confirmar', scope = false) { $('deleteScope').hidden = !scope; const first = document.querySelector('input[name=deleteScope][value=one]'); if (first)
    first.checked = true; $('infoTitle').textContent = title; $('infoText').textContent = msg; const b = $('infoConfirm'); b.hidden = !confirm; b.textContent = label; b.onclick = () => { $('infoDialog').close(); confirm?.(); }; $('infoDialog').showModal(); }
function remove(x, afterDelete) { showInfo(x.kind === 'income' ? 'Excluir entrada?' : 'Excluir despesa?', `Excluir “${x.title}” de ${x.month.split('-').reverse().join('/')}? Confira quais meses serão afetados.`, () => { const n = clone(); const s = n.series.find(s => s.id === x.id); if (!s)
    return; const scope = selectedScope('deleteScope'); if (s.repeat === 'once' || scope === 'all')
    n.series = n.series.filter(y => y.id !== x.id);
else
    addRule(s, x.month, scope, { deleted: true }); if (commit(n, scope === 'one' || s.repeat === 'once' ? 'Lançamento excluído somente deste mês.' : 'Lançamentos excluídos no período escolhido.')) afterDelete?.(); }, 'Excluir', x.repeat !== 'once'); }
// Structural edits build a replacement schedule using the existing v2 format.
function structuralEdit(x, form) {
    return !!x && (form.kind !== x.kind || form.repeat !== x.repeat ||
      (form.repeat === 'installments' && form.installments !== x.installments) ||
      (x.repeat !== 'once' && validDate(form.date) && ym(form.date) !== x.month));
}
function scheduleContains(start, repeat, installments, month) {
    if (!validDate(start) || !validMonth(month)) return false;
    const diff = monthIndex(month) - monthIndex(ym(start));
    return diff >= 0 && (repeat === 'monthly' || (repeat === 'once' ? diff === 0 : Number.isInteger(installments) && diff < installments));
}
function buildScheduleEdit(next, x, form, scope, freshId) {
    const old = x ? next.series.find(s => s.id === x.id) : null;
    if (x && !old) throw Error('Lançamento não encontrado.');
    const structural = structuralEdit(x, form);
    const total = form.repeat === 'installments' && (!x || structural) && form.mode === 'per' ? form.cents * form.installments : form.cents;
    if (!Number.isSafeInteger(total) || total <= 0 || total > 999999999999) throw Error('O valor total ultrapassa o limite permitido.');
    if (form.repeat === 'installments' && (!Number.isInteger(form.installments) || form.installments < 2 || form.installments > 360)) throw Error('Informe de 2 a 360 parcelas.');
    if (form.repeat === 'installments' && (!x || structural) && total < form.installments) throw Error('Cada parcela deve ter pelo menos R$ 0,01.');
    if (form.repeat === 'installments' && (!x || structural) && monthIndex(ym(form.date)) + form.installments - 1 > monthIndex('9999-12')) throw Error('A data da última parcela ultrapassa o limite.');
    if (!structural && old) {
        if (old.repeat === 'once') {
            old.title = form.title; old.cents = form.cents; old.date = form.date; old.notes = form.notes; old.category = form.category; old.categoryRules = [];
            old.changes = form.paid ? {[ym(form.date)]:{paid:true}} : {};
        } else {
            addRule(old,x.month,scope,{title:form.title,cents:form.cents,day:+form.date.slice(8),notes:form.notes});
            setCategoryRule(old,x.month,scope,form.category);
            old.changes[x.month] = {...old.changes[x.month],paid:form.paid};
        }
        return {structural:false,removedPaid:0,keptPaid:0};
    }
    const from = ym(form.date);
    const future = !!old && old.repeat !== 'once' && scope === 'future';
    if (old && old.repeat !== 'once' && !['future','all'].includes(scope)) throw Error('Escolha este mês e os próximos ou todos os meses.');
    if (future && from < x.month) throw Error('Para preservar os meses anteriores, a nova data deve ser deste mês ou posterior.');
    const keepOld = future && x.month > ym(old.date);
    const newSeries = {id:old&&!keepOld?old.id:freshId,kind:form.kind,title:form.title,cents:total,date:form.date,notes:form.notes,category:form.category,repeat:form.repeat,installments:form.installments,changes:{}};
    let removedPaid=0,keptPaid=0;
    if (old && old.repeat !== 'once') {
        // Payment flags belong to actual calendar months, not installment numbers.
        // Excluded months are not treated as payments; earlier history stays intact.
        for (const [m,c] of Object.entries(old.changes)) {
            if (!c.paid || (future && m < x.month) || !occurrence(old,m)?.paid) continue;
            if (scheduleContains(form.date,form.repeat,form.installments,m)) {
                newSeries.changes[m]={paid:true}; keptPaid++;
            } else removedPaid++;
        }
        if (scheduleContains(form.date,form.repeat,form.installments,x.month)) {
            newSeries.changes[x.month]={...newSeries.changes[x.month],paid:form.paid};
        }
    } else if (form.paid) {
        newSeries.changes[from]={paid:true};
    }
    if (old) {
        if (keepOld) {
            addRule(old,x.month,'future',{deleted:true});
            next.series.push(newSeries);
        } else {
            next.series[next.series.indexOf(old)]=newSeries;
        }
    } else {
        next.series.push(newSeries);
    }
    return {structural,removedPaid,keptPaid,total,from,keepOld};
}
function entryValues() {
    const repeat=$('repeat').value;
    return {kind:$('entryKind').value,title:$('title').value.trim(),cents:parseMoney($('amount').value),
        date:$('date').value,notes:$('notes').value.trim(),category:$('entryCategory').value,
        repeat,installments:repeat==='installments'?Number($('installments').value):1,
        paid:$('entryStatus').value==='paid',mode:$('installmentValueMode').value};
}
function refreshEntryOptions(){
    const form=entryValues(), structural=structuralEdit(editing,form), parcel=form.repeat==='installments';
    const recurring=!!editing&&editing.repeat!=='once';
    const newPlan=!editing||structural;
    $('repeatFields').hidden=false;
    $('frequencyHelp').textContent=editing&&editing.repeat==='once'&&form.repeat==='monthly'?'Ao salvar, o lançamento será repetido todo mês a partir da data informada, sem duplicar o original.':'Escolha Único, Mensal ou Parcelado.';
    $('installmentField').hidden=!parcel;
    $('installments').disabled=!parcel;
    $('installmentValueField').hidden=!(parcel&&structural);
    $('installmentValueMode').disabled=!(parcel&&structural);
    $('editScope').hidden=!recurring;
    $('editScopeOne').disabled=recurring&&structural;
    if(recurring&&structural&&selectedScope('editScope')==='one')$('editScopeFuture').checked=true;
    $('editScopeHint').textContent=recurring&&structural?
      'Mudanças de frequência, quantidade, tipo ou mês criam uma nova sequência. A data informada será a primeira ocorrência. Escolha quais meses substituir; os anteriores são preservados na opção “Este mês e os próximos”.':
      'A situação de pagamento é independente e será alterada apenas no mês selecionado.';
    $('entryDateLabel').firstChild.textContent=structural?'Data inicial da nova sequência':'Data';
    $('amountLabel').firstChild.textContent=parcel?(newPlan?(structural&&form.mode==='per'?'Valor de cada nova parcela (R$)':'Valor total (R$)'):'Valor desta parcela (R$)'):'Valor (R$)';
    $('entryStatusLabel').textContent=editing&&recurring?'Situação no mês selecionado':'Situação';
    $('entryStatus').options[1].textContent=form.kind==='income'?'Recebido':'Pago';
    const statusAvailable=!recurring||!structural||scheduleContains(form.date,form.repeat,form.installments,editing.month);
    $('entryStatus').disabled=!statusAvailable;
    $('entryStatusHint').hidden=statusAvailable;
    $('entryStatusHint').textContent='O mês selecionado não existe na nova sequência. Os pagamentos que ficarem fora dela serão informados na confirmação.';
    const summary=$('installmentSummary');
    summary.hidden=!parcel;
    if(parcel){
        const count=form.installments,validCount=Number.isInteger(count)&&count>=2&&count<=360;
        if(!validCount)summary.textContent='Informe de 2 a 360 parcelas.';
        else if(!Number.isSafeInteger(form.cents))summary.textContent=newPlan?'Informe o valor para conferir a nova sequência.':'O valor informado se refere à parcela selecionada.';
        else if(!newPlan)summary.textContent='Parcela '+editing.part+' de '+editing.installments+'. O valor informado será aplicado ao período escolhido.';
        else {
            const t=structural&&form.mode==='per'?form.cents*count:form.cents;
            if(!Number.isSafeInteger(t)||t>999999999999||t<count)summary.textContent='Valor total ou valor por parcela inválido.';
            else {
                const low=Math.floor(t/count),rem=t%count;
                summary.textContent=count+' parcelas de '+formatMoney(low)+(rem?' a '+formatMoney(low+1):'')+' · Total: '+formatMoney(t)+'.'+(structural?' A quantidade começa na data inicial informada.':'');
            }
        }
    }
}
function resetForm(){
    $('entryForm').reset();$('deleteEntry').hidden=true;$('formError').hidden=true;
    $('entryCategory').value='Sem categoria';$('entryStatus').value='pending';
    $('installmentValueMode').value='total';$('repeat').value='once';$('installments').value='2';
    $('editScopeOne').checked=true;
    $('date').min='1900-01-01';$('date').max='9999-12-31';$('date').value=dateInMonth(current,+today().slice(8));
    refreshMoneyPreview('amount');
}
function openNew(k){
    editing=null;resetForm();$('entryKind').value=k;
    $('formTitle').textContent=k==='income'?'Nova entrada':'Nova saída';
    refreshEntryOptions();$('entryDialog').showModal();$('title').focus();
}
function openEdit(x,focusField){
    editing=x;resetForm();$('deleteEntry').hidden=false;
    $('deleteEntryLabel').textContent=x.kind==='income'?'Excluir entrada':'Excluir despesa';
    $('formTitle').textContent='Editar lançamento';$('entryKind').value=x.kind;
    $('title').value=x.title;$('amount').value=editMoney(x.cents);$('date').value=x.date;
    $('notes').value=x.notes;$('entryCategory').value=x.category;
    $('repeat').value=x.repeat;$('installments').value=String(x.repeat==='installments'?x.installments:2);
    $('installmentValueMode').value=x.repeat==='installments'?'per':'total';
    $('entryStatus').value=x.paid?'paid':'pending';
    refreshMoneyPreview('amount');refreshEntryOptions();$('entryDialog').showModal();if(focusField)$(focusField).focus();
}
function errorForm(t){$('formError').textContent=t;$('formError').hidden=false;}
$('entryForm').addEventListener('submit',ev=>{
    ev.preventDefault();$('formError').hidden=true;
    const form=entryValues(),x=editing,structural=structuralEdit(x,form),scope=x&&x.repeat!=='once'?selectedScope('editScope'):'all';
    if(!Number.isSafeInteger(form.cents))return errorForm(MONEY_ERROR);
    if(!form.title||!validDate(form.date)||!CATEGORIES.includes(form.category)||!['income','expense'].includes(form.kind)||!['once','monthly','installments'].includes(form.repeat))return errorForm('Confira o tipo, descrição, categoria, frequência e data.');
    if(!structural&&form.repeat==='installments'&&x)form.mode='per';
    if(!x)form.mode='total';
    let next,result;
    try {
        next=clone();
        const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
        result=buildScheduleEdit(next,x,form,scope,id);
        if(!validData(next))throw Error('Os dados resultantes são inválidos ou excedem o limite. Nenhuma alteração foi realizada.');
    } catch(e){return errorForm(e.message||'Não foi possível preparar a alteração.');}
    const finish=()=>{
        if(commit(next,x?'Lançamento atualizado.':'Lançamento salvo.')){
            editing=null;$('entryDialog').close();updateMonth(ym(form.date));
        }else errorForm('Não foi possível salvar. Verifique o armazenamento.');
    };
    if(structural && x.repeat==='once' && form.repeat==='monthly' && form.kind===x.kind){
        finish();
    }else if(structural){
        const kind=form.kind==='income'?'Entrada':'Despesa';
        const repeat=form.repeat==='once'?'Único':form.repeat==='monthly'?'Mensal':form.installments+' parcelas';
        let msg=kind+' · '+form.title+'\nFrequência: '+repeat+'\nData inicial: '+form.date.split('-').reverse().join('/')+'\n';
        if(form.repeat==='installments'){
            const lo=Math.floor(result.total/form.installments),rem=result.total%form.installments;
            msg+='Valor por parcela: '+formatMoney(lo)+(rem?' a '+formatMoney(lo+1):'')+'\nTotal: '+formatMoney(result.total)+'\n';
        }else msg+='Valor: '+formatMoney(form.cents)+'\n';
        if(x.repeat!=='once'){
            msg+='\n'+(scope==='future'?'Somente o mês selecionado e os seguintes serão substituídos; meses anteriores permanecem como estão.':'Toda a sequência anterior será substituída, inclusive os meses anteriores.')+'\nOs ajustes e exclusões individuais do período substituído não serão reaplicados à nova sequência. Os pagamentos existentes serão mantidos quando houver ocorrência no mesmo mês.';
            if(result.removedPaid)msg+='\nATENÇÃO: '+result.removedPaid+' pagamento(s) confirmado(s) não terão ocorrência correspondente na nova sequência e serão removidos do período substituído.';
        }else msg+='\nO lançamento original será convertido. A situação de pagamento informada será aplicada à primeira ocorrência.';
        showInfo('Confirmar alteração de frequência ou sequência?',msg,finish,'Aplicar alteração');
    }else finish();
});
for(const id of ['entryKind','repeat','installments','installmentValueMode','date','editScopeOne','editScopeFuture','editScopeAll']){
    $(id).addEventListener('change',refreshEntryOptions);
}
$('installments').addEventListener('input',refreshEntryOptions);
$('amount').addEventListener('input',refreshEntryOptions);
$('newIncome').onclick=()=>openNew('income');
$('newExpense').onclick=()=>openNew('expense');
$('closeDialog').onclick = $('cancel').onclick = () => $('entryDialog').close();
$('deleteEntry').onclick = () => {
    if (!editing || !$('entryDialog').open) return;
    const x = editing;
    remove(x, () => { editing = null; $('entryDialog').close(); });
};
$('closeInfo').onclick = $('infoCancel').onclick = () => $('infoDialog').close();
function setTheme(t){const n=clone();n.theme=t==='auto'?(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):t;n.v4={...prefs(n),themeMode:t};commit(n)}
$('theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('lightTheme').onclick = () => setTheme('light');
$('darkTheme').onclick = () => setTheme('dark');
$('prev').onclick = () => updateMonth(monthAt(monthIndex(current) - 1));
$('next').onclick = () => updateMonth(monthAt(monthIndex(current) + 1));
$('pickMonth').onclick = () => { $('monthChoice').value = current.slice(5, 7); $('yearChoice').value = current.slice(0, 4); $('monthDialog').showModal(); };
$('closeMonth').onclick = () => $('monthDialog').close();
$('thisMonth').onclick = () => { updateMonth(ym(today())); $('monthDialog').close(); };
$('monthForm').addEventListener('submit', e => { e.preventDefault(); const m = $('yearChoice').value + '-' + $('monthChoice').value; if (validMonth(m)) {
    updateMonth(m);
    $('monthDialog').close();
} });
function setView(v){
 view=v;
 $('overview').hidden=v!=='home';$('homeExtras').hidden=v!=='home';$('hero').hidden=v!=='home';$('period').hidden=v==='settings';
 $('newActions').hidden=!['home','entries'].includes(v);$('ledger').hidden=v!=='entries';$('agenda').hidden=v!=='agenda';$('reports').hidden=v!=='reports';$('settings').hidden=v!=='settings';
 for(const [id,name] of [['navHome','home'],['navEntries','entries'],['navAgenda','agenda'],['navReports','reports'],['navSettings','settings']]){
  const b=$(id);b.classList.toggle('active',name===view);if(name===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 render();if(v==='home')$('slides').scrollLeft=page*$('slides').clientWidth;window.scrollTo(0,0);
}
$('navHome').onclick = () => setView('home');
$('navEntries').onclick = () => setView('entries');
$('navSettings').onclick = () => setView('settings');
document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { filter = b.dataset.filter || 'all'; document.querySelectorAll('[data-filter]').forEach(t => { t.classList.toggle('selected', t === b); t.setAttribute('aria-pressed', String(t === b)); }); render(); });
function showPanel(p) { page = p; $('panelTitle').textContent = p ? 'Controle de pagamentos' : 'Minha conta'; $('pageNum').textContent = `${p + 1} / 2`; $('swipeHint').textContent = p ? '← Deslize para voltar ao resumo' : 'Deslize para o lado ou toque nas bolinhas para ver os pagamentos →'; for (let i = 0; i < 2; i++) {
    const b = $(`panel${i}`);
    b.classList.toggle('active', i === p);
    b.setAttribute('aria-current', String(i === p));
    const t = $(`tab${i}`);
    t.classList.toggle('active', i === p);
    t.setAttribute('aria-pressed', String(i === p));
} }
function goPanel(p) { showPanel(p); $('slides').scrollTo({ left: p * $('slides').clientWidth, behavior: 'smooth' }); }
$('panel0').onclick = $('tab0').onclick = () => goPanel(0);
$('panel1').onclick = $('tab1').onclick = () => goPanel(1);
$('slides').addEventListener('scroll', () => { const w = $('slides').clientWidth; if (w)
    showPanel(Math.min(1, Math.max(0, Math.round($('slides').scrollLeft / w)))); }, { passive: true });
$('slides').addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    goPanel(e.key === 'ArrowRight' ? 1 : 0);
} });
window.addEventListener('resize', () => { $('slides').scrollLeft = page * $('slides').clientWidth; });
function makeBackup() { return new File([JSON.stringify(data, null, 2)], `mayfinancas-backup-${today()}.json`, { type: 'application/json' }); }
function download(f) { const u = URL.createObjectURL(f); const a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
$('backup').onclick = () => { if (!storageOK) {
    announce(loadError, true);
    return;
} download(makeBackup()); announce('Backup preparado. Guarde o arquivo em local seguro.'); };
$('emailBackup').onclick = async () => { if (!storageOK) {
    announce(loadError, true);
    return;
} const f = makeBackup(); try {
    if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Backup Mayfinanças' });
        return;
    }
}
catch (e) {
    if (e.name === 'AbortError')
        return;
} download(f); showInfo('Enviar backup por e-mail', 'O arquivo JSON foi preparado para baixar. Abra seu e-mail, crie uma mensagem para seu próprio endereço e anexe o arquivo baixado. Nenhum e-mail é enviado automaticamente.'); };
$('restore').onclick = () => $('backupFile').click();
$('backupFile').onchange = async () => { const input = $('backupFile'), f = input.files?.[0]; input.value = ''; if (!f)
    return; try {
    if (f.size > 20 * 1024 * 1024)
        throw Error('Arquivo muito grande.');
    const restored = JSON.parse(await f.text());
    if (!validData(restored))
        throw Error('Backup incompatível com este aplicativo. Guarde o original e não apague a versão antiga.');
    showInfo('Restaurar backup?', `O arquivo contém ${restored.series.length} lançamentos ou séries. Restaurar substituirá os dados desta versão. Faça um backup dos dados atuais antes de confirmar.`, () => commit(restored, 'Backup restaurado.'), 'Restaurar');
}
catch (e) {
    showInfo('Não foi possível restaurar', e.message);
} };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
window.addEventListener('appinstalled', () => { installPrompt = null; announce('Aplicativo instalado.'); });
$('install').onclick = async () => { if (installPrompt) {
    await installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
}
else
    showInfo('Instalar no celular', 'iPhone: abra o endereço publicado no Safari, toque em Compartilhar e em Adicionar à Tela de Início.\n\nAndroid: abra no Chrome, toque no menu de três pontos e em Instalar aplicativo ou Adicionar à tela inicial.\n\nÉ necessário publicar em HTTPS (por exemplo, GitHub Pages).'); };
$('share').onclick = async () => { if (!/^https?:$/.test(location.protocol)) {
    showInfo('Compartilhar', 'Publique pelo GitHub Pages primeiro e compartilhe o endereço público.');
    return;
} const url = new URL('./', location.href).href; try {
    if (navigator.share) {
        await navigator.share({ title: 'Mayfinanças', url });
        return;
    }
    await navigator.clipboard.writeText(url);
    announce('Link copiado. Cole no WhatsApp.');
}
catch (e) {
    if (e.name !== 'AbortError')
        showInfo('Copiar link', url);
} };
if ('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(() => announce('Não foi possível ativar o modo offline. O aplicativo continua utilizável com internet.', true));
}
window.__mfRender=render;
V4.bind();
bindMoneyPreviews();
bindFinancialNavigation();
render();
if (loadError) announce(loadError, true); else if(snapshotWarning) announce(snapshotWarning,true);
V4.checkRequest();
