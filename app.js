"use strict";
const KEY = 'ursinho.financeiro.v2';
const $ = (id) => document.getElementById(id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ym = (d) => d.slice(0, 7);
const monthIndex = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
function monthAt(i) { return `${String(Math.floor(i / 12)).padStart(4, '0')}-${String(i % 12 + 1).padStart(2, '0')}`; }
function validMonth(m) { return typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && +m.slice(0, 4) >= 1900; }
function lastDay(m) { const [y, n] = m.split('-').map(Number); return new Date(y, n, 0).getDate(); }
function validDate(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && validMonth(ym(d)) && +d.slice(8) >= 1 && +d.slice(8) <= lastDay(ym(d)); }
function dateInMonth(m, d) { return `${m}-${String(Math.min(d, lastDay(m))).padStart(2, '0')}`; }
const money = (n) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n / 100);
const editMoney = (n) => (n / 100).toFixed(2).replace('.', ',');
function parseMoney(s) { let t = s.trim().replace(/\s|R\$/g, ''); if (t.includes(',')) {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(t))
        return NaN;
    t = t.replace(/\./g, '').replace(',', '.');
}
else if (!/^\d+(?:\.\d{1,2})?$/.test(t))
    return NaN; const n = Math.round(Number(t) * 100); return n > 0 && n <= 999999999999 && Number.isSafeInteger(n) ? n : NaN; }
function occurrence(s, m) { const diff = monthIndex(m) - monthIndex(ym(s.date)); if (diff < 0 || (s.repeat === 'once' && diff !== 0) || (s.repeat === 'installments' && diff >= s.installments))
    return null; const c = { ...(s.changes[m] || {}) }; for (const rule of s.rules || []) {
    if (m >= rule.from && (!rule.to || m <= rule.to)) {
        const { day, ...rest } = rule.patch;
        Object.assign(c, rest);
        if (day !== undefined)
            c.date = dateInMonth(m, day);
    }
} if (c.deleted)
    return null; const base = s.repeat === 'installments' ? Math.floor(s.cents / s.installments) + (diff < s.cents % s.installments ? 1 : 0) : s.cents; return { id: s.id, month: m, kind: s.kind, title: c.title ?? s.title, cents: c.cents ?? base, date: c.date ?? dateInMonth(m, +s.date.slice(8)), notes: c.notes ?? s.notes, paid: c.paid ?? false, repeat: s.repeat, part: diff + 1, installments: s.installments }; }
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
} return true; }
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
let current = ym(today()), filter = 'all', editing = null, page = 0, installPrompt = null, view = 'home';
function addRule(s, month, scope, patch) { (s.rules ?? (s.rules = [])).push({ from: scope === 'all' ? ym(s.date) : month, ...(scope === 'one' ? { to: month } : {}), patch }); }
function selectedScope(name) { return (document.querySelector(`input[name=${name}]:checked`)?.value || 'one'); }
function announce(msg, error = false) { const n = $('notice'); n.textContent = msg; n.hidden = false; n.classList.toggle('error', error); }
function commit(next, success = '') { if (!storageOK) {
    announce(loadError, true);
    return false;
} try {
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
function applyTheme() { document.documentElement.dataset.theme = data.theme; $('theme').textContent = data.theme === 'dark' ? '☀ Claro' : '☾ Escuro'; for (const [id, theme] of [['lightTheme', 'light'], ['darkTheme', 'dark']]) {
    const b = $(id);
    b.textContent = data.theme === theme ? '✓ Ativo' : 'Ativar';
    b.setAttribute('aria-pressed', String(data.theme === theme));
} ; document.querySelector('meta[name=theme-color]')?.setAttribute('content', data.theme === 'dark' ? '#211d27' : '#fff7fa'); }
function create(tag, cls = '', text = '') { const el = document.createElement(tag); if (cls)
    el.className = cls; el.textContent = text; return el; }
function button(text, fn, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', fn); return b; }
function updateMonth(m) { if (!validMonth(m))
    return; current = m; render(); }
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
    const list = all.filter(x => filter === 'all' || filter === x.kind || filter === 'pending' && x.kind === 'expense' && !x.paid);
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
        const head = create('div', 'entry-main');
        const ico = create('div', `entry-icon ${x.kind}`, x.kind === 'income' ? '↙' : '↗');
        ico.setAttribute('aria-hidden', 'true');
        const info = create('div', 'entry-info');
        info.append(create('div', 'entry-name', x.title), create('div', 'entry-meta', `${x.date.split('-').reverse().join('/')} · ${x.repeat === 'monthly' ? 'Mensal' : x.repeat === 'installments' ? `Parcela ${x.part} de ${x.installments}` : 'Único'}`));
        const amount = create('div', `entry-amount ${x.kind}-text`, `${x.kind === 'income' ? '+' : '−'} ${money(x.cents)}`);
        head.append(ico, info, amount);
        row.append(head);
        if (x.notes)
            row.append(create('p', 'entry-note', `Obs.: ${x.notes}`));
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
}
function togglePaid(x) { const n = clone(); const s = n.series.find(s => s.id === x.id); if (!s)
    return; s.changes[x.month] = { ...s.changes[x.month], paid: !x.paid }; commit(n, x.paid ? 'Status desmarcado neste mês.' : 'Status registrado somente neste mês.'); }
function showInfo(title, msg, confirm, label = 'Confirmar', scope = false) { $('deleteScope').hidden = !scope; const first = document.querySelector('input[name=deleteScope][value=one]'); if (first)
    first.checked = true; $('infoTitle').textContent = title; $('infoText').textContent = msg; const b = $('infoConfirm'); b.hidden = !confirm; b.textContent = label; b.onclick = () => { $('infoDialog').close(); confirm?.(); }; $('infoDialog').showModal(); }
function remove(x) { showInfo('Excluir lançamento?', `Excluir “${x.title}” de ${x.month.split('-').reverse().join('/')}? Confira quais meses serão afetados.`, () => { const n = clone(); const s = n.series.find(s => s.id === x.id); if (!s)
    return; const scope = selectedScope('deleteScope'); if (s.repeat === 'once' || scope === 'all')
    n.series = n.series.filter(y => y.id !== x.id);
else
    addRule(s, x.month, scope, { deleted: true }); commit(n, scope === 'one' || s.repeat === 'once' ? 'Lançamento excluído somente deste mês.' : 'Lançamentos excluídos no período escolhido.'); }, 'Excluir', x.repeat !== 'once'); }
function resetForm() { $('entryForm').reset(); $('formError').hidden = true; $('editScope').hidden = true; $('repeatFields').hidden = false; $('installmentField').hidden = true; const d = $('date'); d.min = '1900-01-01'; d.max = '9999-12-31'; d.value = dateInMonth(current, +today().slice(8)); $('amountLabel').firstChild.textContent = 'Valor (R$)'; }
let formKind = 'expense';
function openNew(k) { editing = null; formKind = k; resetForm(); $('formTitle').textContent = k === 'income' ? 'Nova entrada' : 'Nova saída'; $('entryDialog').showModal(); $('title').focus(); }
function openEdit(x) { editing = x; formKind = x.kind; resetForm(); $('formTitle').textContent = 'Editar lançamento'; $('editScope').hidden = x.repeat === 'once'; $('repeatFields').hidden = true; $('title').value = x.title; $('amount').value = editMoney(x.cents); $('date').value = x.date; $('notes').value = x.notes; if (x.repeat !== 'once') {
    const d = $('date');
    d.min = x.month + '-01';
    d.max = dateInMonth(x.month, 31);
} if (x.repeat === 'installments')
    $('amountLabel').firstChild.textContent = 'Valor desta parcela (R$)'; $('entryDialog').showModal(); }
function errorForm(t) { $('formError').textContent = t; $('formError').hidden = false; }
$('entryForm').addEventListener('submit', ev => { ev.preventDefault(); const title = $('title').value.trim(), cents = parseMoney($('amount').value), date = $('date').value, notes = $('notes').value.trim(), repeat = $('repeat').value, installments = repeat === 'installments' ? Number($('installments').value) : 1; if (!title || !Number.isSafeInteger(cents) || !validDate(date)) {
    errorForm('Preencha descrição, valor positivo e data válida. Exemplo: 123,45.');
    return;
} const n = clone(); if (editing) {
    const s = n.series.find(s => s.id === editing.id);
    if (!s) {
        errorForm('Lançamento não encontrado.');
        return;
    }
    if (s.repeat === 'once') {
        const paid = editing.paid;
        s.title = title;
        s.cents = cents;
        s.date = date;
        s.notes = notes;
        s.changes = paid ? { [ym(date)]: { paid: true } } : {};
    }
    else {
        if (ym(date) !== editing.month) {
            errorForm('Para uma repetição, a data deve permanecer no mês selecionado.');
            return;
        }
        addRule(s, editing.month, selectedScope('editScope'), { title, cents, day: +date.slice(8), notes });
    }
}
else {
    if (!['once', 'monthly', 'installments'].includes(repeat) || !Number.isInteger(installments) || installments < 1 || installments > 360 || repeat === 'installments' && (installments < 2 || cents < installments)) {
        errorForm('Informe de 2 a 360 parcelas, com pelo menos R$ 0,01 em cada.');
        return;
    }
    if (repeat === 'installments' && monthIndex(ym(date)) + installments - 1 > monthIndex('9999-12')) {
        errorForm('A data da última parcela ultrapassa o limite.');
        return;
    }
    n.series.push({ id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2), kind: formKind, title, cents, date, notes, repeat, installments, changes: {} });
} if (commit(n, editing ? (selectedScope('editScope') === 'one' ? 'Alteração salva somente neste mês.' : 'Alterações salvas no período escolhido.') : 'Lançamento salvo.')) {
    $('entryDialog').close();
    updateMonth(ym(date));
}
else
    errorForm('Não foi possível salvar. Verifique o armazenamento.'); });
$('repeat').onchange = () => { const p = $('repeat').value === 'installments'; $('installmentField').hidden = !p; $('amountLabel').firstChild.textContent = p ? 'Valor total da compra (R$)' : 'Valor (R$)'; };
$('newIncome').onclick = () => openNew('income');
$('newExpense').onclick = () => openNew('expense');
$('closeDialog').onclick = $('cancel').onclick = () => $('entryDialog').close();
$('closeInfo').onclick = $('infoCancel').onclick = () => $('infoDialog').close();
function setTheme(t) { const n = clone(); n.theme = t; commit(n); }
$('theme').onclick = () => setTheme(data.theme === 'light' ? 'dark' : 'light');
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
function setView(v) { view = v; $('overview').hidden = v !== 'home'; $('period').hidden = v === 'settings'; $('newActions').hidden = v === 'settings'; $('ledger').hidden = v === 'settings'; $('settings').hidden = v !== 'settings'; $('hero').hidden = v === 'entries'; for (const [id, name] of [['navHome', 'home'], ['navEntries', 'entries'], ['navSettings', 'settings']]) {
    const b = $(id);
    b.classList.toggle('active', name === view);
    if (name === view)
        b.setAttribute('aria-current', 'page');
    else
        b.removeAttribute('aria-current');
} if (v === 'home')
    $('slides').scrollLeft = page * $('slides').clientWidth; window.scrollTo(0, 0); }
$('navHome').onclick = () => setView('home');
$('navEntries').onclick = () => setView('entries');
$('navSettings').onclick = () => setView('settings');
document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { filter = b.dataset.filter || 'all'; document.querySelectorAll('[data-filter]').forEach(t => { t.classList.toggle('selected', t === b); t.setAttribute('aria-pressed', String(t === b)); }); render(); });
function showPanel(p) { page = p; $('panelTitle').textContent = p ? 'Controle de pagamentos' : 'Resumo financeiro'; $('pageNum').textContent = `${p + 1} / 2`; $('swipeHint').textContent = p ? '← Deslize para voltar ao resumo' : 'Deslize para o lado ou toque nas bolinhas para ver os pagamentos →'; for (let i = 0; i < 2; i++) {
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
    navigator.serviceWorker.register('./sw.js').catch(() => announce('Não foi possível ativar o modo offline. O aplicativo continua utilizável com internet.', true));
}
render();
if (loadError)
    announce(loadError, true);
