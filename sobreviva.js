import { GAME_DATA as DATA } from './sobreviva-data.js';

const initialState = () => ({ step:0, monthlyBudget:0, budgetMode:'', selectedExpenses:new Map(), totalExpenses:0, remainingBalance:0, healthChoice:'', healthSimulationCost:970, protectionScore:0, playerProfile:'', healthBudgetRange:'' });
const state = initialState();
const root = document.querySelector('#game');
const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const money = n => currency.format(n);
const analytics = () => {}; // Medição desativada por decisão do responsável.
function calculateMonthlyExpenses(){ return [...state.selectedExpenses.values()].reduce((sum,item)=>sum + item.value,0); }
function calculateRemainingBalance(){ return state.monthlyBudget - state.totalExpenses; }
function calculateHealthImpact(){ return calculateRemainingBalance() - state.healthSimulationCost; }
function calculateProtectionScore(){ const discretionary = state.totalExpenses / Math.max(state.monthlyBudget,1); const reserve = Math.max(calculateBalanceAfterEvent(),0) / Math.max(state.monthlyBudget,1); const choice = { plano:14, reserva:6, adiar:-10, particular:0 }[state.healthChoice] || 0; return Math.max(12,Math.min(94,Math.round(42 + reserve*42 - discretionary*18 + choice))); }
// Só pagar particular tira o imprevisto do saldo do mês; reserva e plano não, adiar empurra o custo.
function calculateBalanceAfterEvent(){ return state.healthChoice==='particular' ? calculateHealthImpact() : calculateRemainingBalance(); }
function calculateProfile(){ if(state.protectionScore>=76) return ['Prevenido','Você criou espaço no orçamento antes de precisar dele.']; if(state.protectionScore>=55) return ['Equilibrista','Seu mês funciona bem enquanto tudo acontece conforme o esperado.']; if(state.totalExpenses>state.monthlyBudget*.72) return ['Espontâneo','Seu orçamento privilegia o presente e deixa pouco espaço para desvios.']; return ['Planejador','Você está olhando para o seu mês com atenção e margem para ajustar.']; }
function header(){
  const total=10;
  return `<div class="topbar"><a class="brand" href="index.html" aria-label="Legatto, voltar ao início"><img src="assets/legatto-assinatura.webp" width="804" height="581" alt="Legatto Consultoria de Seguros"></a>${state.step?`<div class="progress"><label for="game-progress">Etapa ${state.step} de ${total}</label><progress id="game-progress" max="${total}" value="${state.step}"></progress></div>`:''}<a class="back" href="index.html#desafio">Sair do desafio</a></div>`;
}
function shell(content, disclaimer=true){
  root.innerHTML=`<section class="screen">${header()}<div class="content">${state.step>0?`<button class="game-prev" data-back type="button">← ${state.step===1?'Voltar à introdução':'Voltar uma etapa'}</button>`:''}${content}</div>${disclaimer?'<p class="disclaimer">Esta experiência é uma simulação. Os valores são ilustrativos e não representam preços garantidos de atendimento ou planos.</p>':''}</section>`;
  attach();
}
function intro(){ state.step=0; shell(`<p class="eyebrow">Uma experiência Legatto</p><h1 class="title">Seu dinheiro<br />sobreviveria a um <em>imprevisto?</em></h1><p class="lede">Monte um orçamento e veja como um imprevisto pode afetar a rotina financeira da sua família.</p><div class="actions"><button class="button" data-next>Começar o desafio <span>↘</span></button></div><p class="caption">Simulação breve, sem cadastro.</p>`,false); }
function budget(){
  state.step=1;
  shell(`<p class="eyebrow">Seu ponto de partida</p><h1 class="title">Quanto você costuma ter disponível por mês?</h1><p class="lede">Pense nos gastos do dia a dia. Você pode usar um valor fictício.</p><div class="choice-grid">${[500,1000,1500,2000,3000].map(n=>{ const chosen=state.budgetMode==='preset'&&state.monthlyBudget===n;return `<button class="choice${chosen?' selected':''}" data-budget="${n}" aria-pressed="${chosen}"><strong>${money(n)}</strong><small>${n===3000?'ou mais':'disponíveis'}</small></button>`; }).join('')}<label class="choice"><strong>Outro valor</strong><input class="field" aria-label="Valor personalizado" inputmode="numeric" placeholder="R$" maxlength="9" value="${state.budgetMode==='custom'&&state.monthlyBudget?state.monthlyBudget:''}" data-custom /></label></div><div class="actions"><button class="button" data-next ${state.monthlyBudget?'':'disabled'}>Continuar</button></div>`);
}
function expenses(){ state.step=2; state.totalExpenses=calculateMonthlyExpenses(); state.remainingBalance=calculateRemainingBalance(); shell(`<div class="expense-layout"><div><p class="eyebrow">Monte seu mês</p><h1 class="title">Pequenos gastos também contam.</h1><p class="lede">Selecione o que costuma fazer parte da sua rotina. Você pode mudar de ideia a qualquer momento.</p><div class="expense-list">${DATA.expenses.map(([id,label,value])=>`<label class="expense ${state.selectedExpenses.has(id)?'active':''}"><input type="checkbox" data-expense="${id}" ${state.selectedExpenses.has(id)?'checked':''}/><b>${label}</b><span>${money(state.selectedExpenses.get(id)?.value ?? value)}/mês</span></label>`).join('')}</div></div><aside class="meter"><p>Seu orçamento</p><strong class="money">${money(state.monthlyBudget)}</strong><div class="bar"><span style="width:${Math.min(100,state.totalExpenses/state.monthlyBudget*100)}%"></span></div><div class="mini"><span>Gastos escolhidos</span><b>${money(state.totalExpenses)}</b></div><div class="mini"><span>Restante</span><b class="${state.remainingBalance<0?'negative':''}">${money(state.remainingBalance)}</b></div><div class="actions"><button class="button" data-next>Ver meu mês</button></div></aside></div>`); }
function timeline(){ state.step=3; analytics('timeline_started'); const chosen=[...state.selectedExpenses.values()]; const remaining=calculateRemainingBalance(); const items=chosen.map((item,i)=>`<div class="event" style="animation-delay:${i*.12}s"><time>Dia ${String(Math.round(2 + i*16/Math.max(chosen.length,1))).padStart(2,'0')}</time><div><b>${item.label}</b><p>-${money(item.value)}</p></div></div>`).join(''); const tight = remaining >= 0 && remaining < state.monthlyBudget*.15; const title = remaining < 0 ? 'Seu mês fechou<br />no vermelho.' : tight ? 'Até aqui,<br />no limite.' : 'Até aqui,<br />tudo sob controle.'; const empty = chosen.length ? '' : '<p class="lede">Você não marcou gastos variáveis. O orçamento chega inteiro ao dia 19.</p>'; shell(`<p class="eyebrow">Seu mês começou</p><h1 class="title">${title}</h1>${empty}<div class="timeline">${items}</div><div class="compare"><div class="compare-card"><p>Saldo no dia 18</p><strong class="${remaining<0?'negative':''}">${money(remaining)}</strong></div></div><div class="actions"><button class="button" data-next>Continuar <span>→</span></button></div>`); }
function healthEvent(){ state.step=4; analytics('health_event_viewed'); shell(`<div class="interrupt"><p class="day">DIA 19</p><h1 class="title">Isso não estava<br />no orçamento.</h1><p class="lede">Você acordou com uma dor forte e precisa procurar atendimento.</p><div class="actions"><button class="button" data-next>O que eu faria? <span>→</span></button></div></div>`); }
function decision(){ state.step=5; shell(`<p class="eyebrow">Escolha uma reação</p><h1 class="title">O que você faria?</h1><div class="decision-grid"><button class="decision" data-choice="particular"><strong>Pagar particular</strong><small>Usar o orçamento disponível para atendimento.</small></button><button class="decision" data-choice="reserva"><strong>Usar minha reserva</strong><small>Recorrer ao valor separado para imprevistos.</small></button><button class="decision" data-choice="adiar"><strong>Adiar e esperar</strong><small>Postergar uma decisão de cuidado.</small></button><button class="decision" data-choice="plano"><strong>Tenho plano de saúde</strong><small>Usar uma cobertura já planejada.</small></button></div><p class="notice">Sintomas importantes devem ser avaliados por profissionais de saúde. Esta escolha é apenas uma simulação financeira e não é recomendação médica.</p>`); }
function impact(){ state.step=6; const before=calculateRemainingBalance(), after=calculateBalanceAfterEvent(), cost=state.healthSimulationCost; const copy={ particular:['Seu saldo mudou.','O atendimento particular sai do orçamento do mês.',['Saldo após o imprevisto',money(after)]], reserva:['Sua reserva pagou a conta.','O saldo do mês fica igual, mas o valor guardado para imprevistos diminui.',['Saiu da sua reserva',money(cost)]], adiar:['O custo ficou para depois.','Hoje o saldo não muda. O problema e o custo continuam, e podem crescer se a saúde piorar.',['Custo adiado, pelo menos',money(cost)]], plano:['Seu plano entrou em cena.','O atendimento usa a cobertura do plano, conforme o contrato (carências e coparticipação podem se aplicar).',['Custo coberto pelo plano',money(cost)]] }[state.healthChoice] || ['Seu saldo mudou.','',['Saldo após o imprevisto',money(after)]]; shell(`<p class="eyebrow">Simulação ilustrativa</p><h1 class="title">${copy[0]}</h1><p class="lede">${copy[1]} Usamos como exemplo um atendimento particular:</p><div class="impact"><div><p>Consulta</p><strong>${money(DATA.healthCost.consulta)}</strong></div><div><p>Exames</p><strong>${money(DATA.healthCost.exames)}</strong></div><div><p>Imagem</p><strong>${money(DATA.healthCost.imagem)}</strong></div></div><p class="notice">Valores meramente ilustrativos. Custos reais variam conforme estabelecimento, região, procedimento e situação clínica.</p><div class="compare"><div class="compare-card"><p>Saldo do mês antes</p><strong class="${before<0?'negative':''}">${money(before)}</strong></div><div class="compare-card highlight"><p>${copy[2][0]}</p><strong>${copy[2][1]}</strong></div></div><div class="actions"><button class="button" data-next>Agora compare <span>→</span></button></div>`); }
function comparison(){ state.step=7; const labels=[...state.selectedExpenses.values()].map(x=>x.label); const list=labels.length ? labels.join(', ') + '.' : 'Nenhum gasto variável marcado.'; const health = state.healthChoice==='plano' ? '<div class="compare-card highlight"><p>Seu plano de saúde</p><strong>Já planejado</strong><p>Vale revisar de tempos em tempos se ele ainda atende à sua rotina.</p></div>' : `<div class="compare-card highlight"><p>Exemplo de orçamento destinado à saúde</p><strong>${money(300)}</strong><p>Não é preço de plano. É uma referência de planejamento.</p></div>`; shell(`<p class="eyebrow">Planejamento</p><h1 class="title">Alguns gastos são previsíveis.<br /><em>Outros não.</em></h1><div class="compare"><div class="compare-card"><p>Seus gastos mensais selecionados</p><strong>${money(state.totalExpenses)}</strong><p>${list}</p></div>${health}</div><p class="notice">Existem planos e modalidades em diferentes faixas de preço. O valor real depende de idade, região, cobertura, acomodação, coparticipação e contratação.</p><div class="actions"><button class="button" data-next>Ver meu índice <span>→</span></button></div>`); }
function score(){ state.step=8; state.protectionScore=calculateProtectionScore(); [state.playerProfile,state.profileText]=calculateProfile(); const cta = state.healthChoice==='plano' ? 'Revisar meu plano de saúde' : 'Incluir saúde no plano'; shell(`<p class="eyebrow">Seu Índice de Proteção</p><h1 class="title">Uma leitura lúdica do seu mês.</h1><div class="score-wrap"><div class="score-ring"><div><strong>${state.protectionScore}</strong><span>/ 100</span></div></div><div><h2 class="title" style="font-size:44px">${state.playerProfile}</h2><p class="lede">${state.profileText}</p><p class="notice">Este índice não é diagnóstico financeiro nem recomendação profissional. Ele é uma forma simples de enxergar o impacto de escolhas e imprevistos.</p></div></div><div class="actions"><button class="button" data-next>${cta} <span>→</span></button></div>`); }
function healthBudget(){ state.step=9; const has = state.healthChoice==='plano'; const title = has ? 'Seu plano ainda faz sentido para você?' : 'E se saúde já estivesse no planejamento?'; const lede = has ? 'Quanto você investe hoje, ou gostaria de investir, por mês em saúde? Isso ajuda a comparar com outras opções.' : 'Quanto você consideraria investir por mês em saúde?'; shell(`<p class="eyebrow">Próximo passo</p><h1 class="title">${title}</h1><p class="lede">${lede}</p><div class="choice-grid">${DATA.ranges.map(range=>`<button class="choice ${state.healthBudgetRange===range?'selected':''}" data-range="${range}" aria-pressed="${state.healthBudgetRange===range}"><strong>${range}</strong><small>Faixa de investimento</small></button>`).join('')}</div><div class="actions"><button class="button" data-next ${state.healthBudgetRange?'':'disabled'}>Ver meu resultado</button></div>`); }
function result(){ state.step=10; analytics('result_viewed',{profile:state.playerProfile}); const message = state.healthChoice==='plano' ? 'Olá, concluí o desafio Sobreviva ao Mês, já tenho plano de saúde e quero revisar minhas opções.' : 'Olá, concluí o desafio Sobreviva ao Mês e quero falar sobre opções de saúde.'; shell(`<p class="eyebrow">Seu resultado</p><h1 class="title">O que seu mês mostrou</h1><p class="lede">Seu resultado fica nesta página. Você pode voltar, refazer a simulação ou conversar com a Legatto.</p><div class="compare"><div class="compare-card"><p>Faixa que você escolheu para saúde</p><strong>${state.healthBudgetRange}</strong></div><div class="compare-card"><p>Seu perfil</p><strong>${state.playerProfile}</strong></div></div><div class="actions"><a class="button" href="https://wa.me/5511971371823?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" data-whatsapp>Falar no WhatsApp <span>↗</span></a><button class="button ghost" data-restart>Refazer simulação</button></div><button class="share" data-share>Compartilhar meu resultado ↗</button><p class="share-feedback" role="status"></p>`); }
const screens=[intro,budget,expenses,timeline,healthEvent,decision,impact,comparison,score,healthBudget,result];
function render(moveFocus=false){
  screens[state.step]();
  if(moveFocus){
    const title=root.querySelector('h1');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
}
function move(delta){state.step=Math.min(screens.length-1,Math.max(0,state.step+delta));render(true);}
function attach(){
  root.querySelector('[data-next]')?.addEventListener('click',()=>move(1));
  root.querySelector('[data-back]')?.addEventListener('click',()=>move(-1));
  const budgetButtons=[...root.querySelectorAll('[data-budget]')];
  const custom=root.querySelector('[data-custom]');
  function selectBudget(selected){
    budgetButtons.forEach(button=>{button.classList.toggle('selected',button===selected);button.setAttribute('aria-pressed',String(button===selected));});
    root.querySelector('[data-next]').disabled=!state.monthlyBudget;
  }
  budgetButtons.forEach(button=>button.addEventListener('click',()=>{
    state.monthlyBudget=Number(button.dataset.budget);state.budgetMode='preset';
    if(custom) custom.value='';
    selectBudget(button);
  }));
  custom?.addEventListener('input',()=>{
    custom.value=custom.value.replace(/\D/g,'');
    state.monthlyBudget=Number(custom.value);state.budgetMode='custom';selectBudget(null);
  });
  root.querySelectorAll('[data-expense]').forEach(input=>input.addEventListener('change',()=>{
    const key=input.dataset.expense;
    const [id,label,value]=DATA.expenses.find(item=>item[0]===key);
    if(input.checked) state.selectedExpenses.set(id,{label,value});else state.selectedExpenses.delete(id);
    expenses();
    root.querySelector('[data-expense="'+key+'"]')?.focus({preventScroll:true});
  }));
  root.querySelectorAll('[data-choice]').forEach(button=>button.addEventListener('click',()=>{state.healthChoice=button.dataset.choice;move(1);}));
  root.querySelectorAll('[data-range]').forEach(button=>button.addEventListener('click',()=>{
    state.healthBudgetRange=button.dataset.range;
    root.querySelectorAll('[data-range]').forEach(item=>{item.classList.toggle('selected',item===button);item.setAttribute('aria-pressed',String(item===button));});
    root.querySelector('[data-next]').disabled=false;
  }));
  root.querySelector('[data-restart]')?.addEventListener('click',()=>{Object.assign(state,initialState());render(true);});
  root.querySelector('[data-share]')?.addEventListener('click',share);
}
async function share(){
  const text=`Meu perfil no desafio Sobreviva ao Mês foi: ${state.playerProfile}. Faça o seu.`;
  const status=root.querySelector('.share-feedback');
  try {
    if(navigator.share) await navigator.share({title:'Sobreviva ao Mês | Legatto',text,url:location.href});
    else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(`${text} ${location.href}`);status.textContent='Link copiado.';}
    else status.textContent='Copie o endereço da página para compartilhar o desafio.';
  } catch(error){if(error.name!=='AbortError')status.textContent='Não foi possível compartilhar. Você pode copiar o endereço da página.';}
}
analytics('game_started'); render();
