'use strict';
const el=id=>document.getElementById(id);
const languages=['en','ru','de'];
const params=new URLSearchParams(location.search);
function read(key){try{return localStorage.getItem('jf.'+key)}catch{return null}}
function remember(key,value){try{localStorage.setItem('jf.'+key,value);return true}catch{return false}}
let lang=Math.max(0,languages.indexOf(params.get('lang')||read('language')||navigator.language.slice(0,2)));
let level=Number(params.get('level')||read('level')||0);
if(!Number.isInteger(level)||level<0||level>4)level=0;
const section=[0,2,4,10,16];
const ids=l=>l===4?financeCases.map((_,i)=>i):financeCases.map((_,i)=>i).slice(section[l],section[l+1]);
let pick=Number(params.get('case')||read('case')||1)-1;
if(!ids(level).includes(pick))pick=ids(level)[0];
let answer=null;
let solved=new Set((read('solved')||'').split(',').filter(x=>/^([0-9]|1[0-5])$/.test(x)).map(Number));
const say=s=>s.split('|')[lang]??s;
const put=(id,t)=>{el(id).textContent=say(t)};
const stages=['From zero|С нуля|Einstieg','Junior','Middle','Senior','Software Architect'];
const guidance=[
 ['Solve it yourself|Решите сами|Selbst lösen','Predict the result, then trace each line. Keep AI assistance off for this first attempt.|Предскажите результат и пройдите код по строкам. На этом этапе решайте без ИИ.|Sage das Ergebnis voraus und gehe die Zeilen durch. Löse den ersten Versuch ohne KI.'],
 ['Ask for a hint|Попросите подсказку|Um einen Hinweis bitten','Write your solution and run the checks. Ask for one counterexample and fix the issue yourself.|Напишите решение и запустите проверки. Попросите один контрпример и сами исправьте ошибку.|Schreibe die Lösung und starte die Tests. Bitte um ein Gegenbeispiel und behebe den Fehler selbst.'],
 ['Challenge the design|Проверьте решение|Entwurf hinterfragen','Describe the rule first. Ask AI to find an edge case. Reproduce it with an independent test.|Сначала сформулируйте правило. Попросите ИИ найти граничный случай и воспроизведите его тестом.|Formuliere die Regel. Lass die KI einen Grenzfall suchen und reproduziere ihn mit einem eigenen Test.'],
 ['Review a delegated task|Проверьте работу агента|Delegierte Arbeit prüfen','Delegate one small change. Inspect the diff, rerun checks and explain what the logs prove.|Поручите агенту небольшую задачу. Изучите изменения, запустите тесты и объясните, что доказывают логи.|Delegiere eine kleine Änderung. Prüfe den Diff, wiederhole die Tests und erkläre, was die Logs belegen.'],
 ['Defend your decision|Защитите решение|Entscheidung begründen','Compare independent proposals using the same constraints. Own the final decision and explain when to revisit it.|Сравните предложения при одинаковых ограничениях. Примите решение и назовите условия для его пересмотра.|Vergleiche Vorschläge unter denselben Bedingungen. Begründe die Entscheidung und nenne einen Anlass zur Neubewertung.']
];
const available = lessonPath.filter(item => !item.planned);
const lesson = available.find(item => item.id === params.get('lesson'));
const resume = available.find(item => item.id === read('lesson'));
const route = (key, value, atLevel = level) => `?lang=${languages[lang]}&level=${atLevel}&${key}=${value}`;
const lessonUrl = item => route('lesson', item.id);
const chapterUrl = item => item.chapter + languages[lang] + '.html';
const caseUrl = () => route('case', pick + 1);
function setLevel(l){level=l;pick=ids(level)[0];answer=null;paint();el('levels').children[l].focus({preventScroll:true})}
function paint(){
 document.documentElement.lang=languages[lang];
 el('lang').value=languages[lang];
 document.querySelector('.brand').href=lang?'./'+languages[lang]+'/':'./';
 remember('language',languages[lang]);remember('level',level);
 if(!lesson)remember('case',pick+1);
 try{history.replaceState(null,'',lesson?lessonUrl(lesson):caseUrl())}catch{}
 el('lab').href='./bank.html?lang='+languages[lang]+'&level='+level;
 el('book').href=chapterUrl(lessonPath.find(item => item.chapter));
 put('book','Book|Книга|Buch');
 el('learn').href=lessonUrl(lesson||resume||available[0]);
 el('learn').textContent=!lesson&&resume?say(lessonText.resume)+' · '+say(resume.title):say(lessonText.learn);
 el('catalogue').href=caseUrl();put('catalogue',lessonText.catalogue);
 el(lesson?'learn':'catalogue').setAttribute('aria-current','page');
 el('pathlabel').textContent=say(lessonText.level);
 el('levels').replaceChildren(...stages.map((s,i)=>{
  const b=document.createElement('button'),n=document.createElement('span');
  n.textContent='0'+(i+1);b.append(n,say(s));b.setAttribute('aria-pressed',String(level===i));b.onclick=()=>setLevel(i);return b
 }));
 put('source','Source code ↗|Исходный код ↗|Quellcode ↗');
 put('foot','Fictional data · No sign-in|Учебные данные · Без регистрации|Fiktive Daten · Ohne Anmeldung');
 if(lesson){
  paintLesson();
  exercise.paint(true);
  return;
 }
 put('series','Interactive preview  /  16 cases|Интерактивная демоверсия  /  16 задач|Interaktive Vorschau  /  16 Fälle');
 put('heading','Java through finance|Java в мире финансов|Java in der Finanzwelt');
 put('solved','Cases solved|Решено задач|Fälle gelöst');
 put('aititle','Working with AI|Работа с ИИ|Arbeiten mit KI');put('role',guidance[level][0]);put('aibody',guidance[level][1]);
 put('aiguide','Review guide ↗|Руководство по ревью ↗|Review-Leitfaden ↗');el('aiguide').hidden=level===0;
 const [,name,q,options,correct,explain,sample,challenge]=financeCases[pick];
 const architecture=level===4;
 const label='F'+String(pick+1).padStart(2,'0');
 el('topic').replaceChildren(...ids(level).map(i=>new Option('F'+String(i+1).padStart(2,'0')+'  ·  '+say(financeCases[i][1]),i)));
 el('topic').value=String(pick);el('topic').setAttribute('aria-label',say('Select case|Выберите задачу|Fall auswählen'));
 put('meta',architecture?'A01 – A06 · Design|A01 – A06 · Архитектура|A01 – A06 · Architektur':label+'  /  '+say(stages[level]));
 put('name',name);put('question',architecture?challenge:q);
 const java=/^(int |long )/.test(sample);
 put('samplekind',java?'Java · Read the code|Java · Чтение кода|Java · Code lesen':'Scenario · Input|Сценарий · Условия|Szenario · Eingaben');put('number',label);
 el('snippet').textContent=sample;
 el('scales').replaceChildren();
 if(pick===0&&!architecture){
  put('samplekind','Java · Cents|Java · Центы|Java · Cent');
  for(const amount of [999,1000,1001]){
   const line=document.createElement('div'),bar=document.createElement('b'),fill=document.createElement('i'),diff=document.createElement('em');
   line.className='mini';fill.style.width=(50+(amount-1000)*20)+'%';diff.textContent=['−1','0','+1'][amount-999];bar.append(fill);line.append(String(amount),bar,diff);el('scales').append(line)
  }
  el('snippet').textContent=sample+'\n'+say('// Difference from the limit, in cents|// Отклонение от лимита в центах|// Abstand zum Limit in Cent');
 }
 put('choiceLabel',architecture?'Architecture review|Архитектурное ревью|Architekturprüfung':'Choose your answer|Выберите ответ|Antwort auswählen');
 el('design').hidden=!architecture;
 put('brief','Identify the source of truth. Compare two designs and give a failure test, a metric and a rollback plan. Defend the decision in your own words.|Назовите источник истины. Сравните два решения, предложите тест на сбой, метрику и план отката. Обоснуйте выбор своими словами.|Benenne die maßgebliche Datenquelle. Vergleiche zwei Entwürfe. Beschreibe einen Ausfalltest, eine Kennzahl und einen Rückweg. Begründe deine Wahl.');
 put('guide','Open the design rubric ↗|Критерии оценки ↗|Bewertungskriterien ↗');
 el('choices').replaceChildren();
 if(!architecture)options.forEach((option,i)=>{
  const b=document.createElement('button');b.textContent=option;b.onclick=()=>{answer=i;if(i===correct){solved.add(pick);remember('solved',[...solved].join(','))}result()};el('choices').append(b)
 });
 el('restart').hidden=architecture;put('restart','↻ Try again|↻ Ещё раз|↻ Erneut versuchen');
 el('java').hidden=level!==0;put('java','Java exercises ↗|Задачи на Java ↗|Java-Aufgaben ↗');
 exercise.paint(level===0&&pick===0);
 put('next',pick===15?(architecture?'Back to start ↺|В начало ↺|Zum Start ↺':'Architecture →|Архитектура →|Architektur →'):'Next case →|Далее →|Nächster Fall →');
 result()
}
function result(){
 const [,,,,correct,explain]=financeCases[pick];
 const success=answer===correct;
 [...el('choices').children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===answer));b.className=i===answer?(success?'right':'wrong'):''});
 el('feedback').className=success?'':'error';
 el('feedback').textContent=answer===null?'':success?say('Correct. |Верно. |Richtig. ')+say(explain):say('Try again. |Попробуйте ещё раз. |Versuche es erneut. ')+say(explain);
 el('meter').value=solved.size;el('score').textContent=solved.size+' / 16';el('meter').setAttribute('aria-label',el('solved').textContent)
}
el('restart').onclick=()=>{answer=null;result();el('choices').firstElementChild?.focus()};
el('next').onclick=()=>{
 if(pick===15){level=level===4?0:4;pick=0}else{pick++;if(level!==4&&!ids(level).includes(pick))level++}
 answer=null;paint();el('topic').focus();el('meta').scrollIntoView({block:'center'})
};
el('topic').onchange=e=>{pick=Number(e.target.value);answer=null;paint()};
el('lang').onchange=e=>{lang=languages.indexOf(e.target.value);paint()};

function element(tag, text) {
 const item = document.createElement(tag);
 item.textContent = text;
 return item;
}

function paintLesson() {
 const t = lessonText;
 document.title = say(lesson.title) + ' — Fintech from Zero';
 put('pathTitle',t.path);
 put('currentLevel',stages[level]);
 put('planned',t.planned);
 el('path').replaceChildren(...lessonPath.map(item => {
  const row = document.createElement('li');
  const entry = document.createElement(item.planned && !item.chapter ? 'span' : 'a');
  entry.textContent = say(item.title);
  if (item.chapter) entry.href = chapterUrl(item);
  else if (item.planned) entry.title = say(t.planned);
  else entry.href = lessonUrl(item);
  if (item === lesson) entry.setAttribute('aria-current','page');
  row.append(entry);
  return row;
 }));
 el('lessonId').textContent = say(t.path);
 el('prerequisites').textContent = lesson.prerequisites.length
  ? say(t.prerequisite) + ' · ' + lesson.prerequisites.map(id => say(lessonPath.find(item => item.id === id).title)).join(', ') : '';
 put('lessonTitle',lesson.title);
 put('objective',lesson.objective);
 put('ruleLabel',t.rule);
 put('rule',lesson.rule);
 if (lesson.project) {
  el('project').hidden = false;
  el('project').href = lesson.project + '?lang=' + languages[lang] + '&level=' + level;
  put('simulate',t.simulate);
  put('model',t.model);
 }
 put('checksTitle',t.checks);
 const header = document.createElement('tr');
 header.append(...lesson.inputs.map(input => element('th',say(input.label))), element('th',say(t.checks)));
 el('checks').replaceChildren(header,...lesson.checks.map(check => {
  const row = document.createElement('tr');
  row.append(...[...check.inputs,check.expected].map(value => element('td',value)));
  return row;
 }));
 put('hintTitle',t.hints);
 el('hints').replaceChildren(...lesson.hints.map(text => element('p',say(text))));
 put('explanationTitle',t.explanation);
 put('explanation',lesson.explanation);
 put('glossaryTitle',t.glossary);
 el('glossary').replaceChildren(...lesson.terms.flatMap(key => {
  const {term,definition} = glossary[key];
  return [element('dt',say(term)),element('dd',say(definition))];
 }));

 const index = available.indexOf(lesson);
 const previous = available[index-1], next = available[index+1];
 el('previousLesson').href = previous ? lessonUrl(previous) : caseUrl();
 el('previousLesson').textContent = '← ' + (previous ? say(t.back) + ' · ' + say(previous.title) : say(t.cases));
 el('nextLesson').hidden = !next;
 if (next) {
  el('nextLesson').href = lessonUrl(next);
  el('nextLesson').textContent = say(t.next) + ' · ' + say(next.title) + ' →';
 }
 el('relatedCase').hidden = !lesson.caseId;
 if (lesson.caseId) {
  const number = Number(lesson.caseId.slice(1));
  el('relatedCase').href = route('case',number,0);
  el('relatedCase').textContent = lesson.caseId + ' · ' + say(financeCases[number-1][1]) + ' →';
 }
}

if (lesson) {
 document.body.classList.add('learning');
 for (const id of ['caseIntro','caseBody','caseActions','assist']) el(id).hidden = true;
 for (const id of ['chapter','lessonIntro','lessonTools']) el(id).hidden = false;
 el('chapter').append(el('levelPicker'));
 el('chapter').open = matchMedia('(min-width: 851px)').matches;
 remember('lesson',lesson.id);
}

// F01 keeps its in-tab editor. Only the dedicated lesson route resumes a draft.
const exercise = (() => {
 const form = el('exercise');
 const task = lesson || available.find(item => item.caseId === 'F01');
 const key = 'draft.' + task.id;
 let step = 0, saved = false;
 el('code').defaultValue = task.starter;
 const inputs = task.inputs.map(({id,min,max,value}) => {
  const label = document.createElement('label');
  const field = document.createElement('input');
  Object.assign(field,{id,type:'number',inputMode:'numeric',min,max,defaultValue:value,required:true});
  label.append(document.createElement('span'),field);
  el('inputs').append(label);
  return field;
 });

 function showStep() {
  const original = el('code').value === task.starter && inputs.every(field => field.value === field.defaultValue);
  put('stepTitle',lessonText.step);
  put('stepNote',original ? lessonText.replay : lessonText.changed);
  el('stepBody').firstElementChild.hidden = !original;
  el('stepCode').textContent = task.steps[step].code;
  put('stepText',task.steps[step].text);
  el('stepCount').textContent = (step+1) + ' / ' + task.steps.length;
  el('stepBack').textContent = '← ' + say(lessonText.back);
  el('stepNext').textContent = say(lessonText.next) + ' →';
  el('stepBack').disabled = !original || step === 0;
  el('stepNext').disabled = !original || step === task.steps.length-1;
  put('storage',saved ? lessonText.saved : lessonText.session);
 }
 function saveDraft() {
  const draft = { code: el('code').value, inputs: inputs.map(field => field.value), step };
  saved = remember(key,JSON.stringify(draft));
  showStep();
 }
 if (lesson) {
  let draft;
  try { draft = JSON.parse(read(key)) } catch {}
  if (typeof draft?.code === 'string' && Array.isArray(draft.inputs) && draft.inputs.length === inputs.length
      && draft.inputs.every(value => typeof value === 'string') && Number.isInteger(draft.step) && task.steps[draft.step]) {
   el('code').value = draft.code;
   inputs.forEach((field,i) => { field.value = draft.inputs[i] });
   step = draft.step;
  }
  saveDraft();
  el('stepBack').onclick = () => { step--; saveDraft() };
  el('stepNext').onclick = () => { step++; saveDraft() };
 }
 let runner, attempt = 0, result = { state: 'idle' };

 function report(next) {
  result = next;
  const { state, diagnostics = [], output = '' } = result;
  const busy = ['loading', 'compiling', 'running'].includes(state);
  for (const field of [el('code'), ...inputs]) field.readOnly = busy;
  el('run').disabled = busy;
  el('stop').disabled = !busy;
  put('runLabel', state === 'unavailable' ? lessonText.retry : lessonText.run);
  el('console').dataset.state = state;
  put('runStatus', lessonText[state]);
  el('diagnostics').textContent = diagnostics.map(d =>
   d.file ? `${d.file}:${d.line}  ${d.message}` : d.message).join('\n');
  el('output').textContent = output;
  el('trace').hidden = state !== 'unavailable';
  if (state !== 'unavailable') el('trace').open = false;
 }

 form.onsubmit = async event => {
  event.preventDefault();
  if (el('run').disabled) return;
  if (!runner) {
   const current = ++attempt;
   report({ state: 'loading' });
   try {
    const { JavaRunner } = await import('./java-runner.js' + (current === 1 ? '' : '?retry=' + current));
    if (attempt !== current) return;
    runner = new JavaRunner(report);
   } catch {
    if (attempt === current) report({ state: 'unavailable' });
    return;
   }
  }
  const args = inputs.map(field => field.valueAsNumber).join(', ');
  runner.run({
   [task.file]: el('code').value,
   'Main.java': `public class Main {
    public static void main(String[] args) {
        System.out.println(${task.method}(${args}));
    }
}`,
  }, 'Main');
 };
 el('stop').onclick = () => {
  attempt++;
  if (runner) runner.stop();
  else report({ state: 'stopped' });
 };
 el('reset').onclick = () => {
  attempt++;
  for (const field of [el('code'), ...inputs]) field.value = field.defaultValue;
  if (runner) runner.reset();
  else report({ state: 'idle' });
  if (lesson) {
   step = 0;
   saveDraft();
  }
 };
 form.oninput = () => {
  if (result.state !== 'unavailable' && result.state !== 'idle') report({ state: 'idle' });
  if (lesson) saveDraft();
 };
 return { paint(visible) {
  form.hidden = !visible;
  if (!visible) {
   if (!el('stop').disabled) el('stop').click();
   return;
  }
  if (lesson) showStep();
  el('fileName').textContent = (lesson ? '' : task.id + '  /  ') + task.file;
  put('instructions',lessonText.instructions);
  inputs.forEach((field,i) => { field.previousElementSibling.textContent = say(task.inputs[i].label) });
  put('stop',lessonText.stop);
  put('reset',lessonText.reset);
  put('traceTitle',lessonText.traceTitle);
  el('traceText').textContent = task.steps.map(item => item.code + ' · ' + say(item.text)).join('\n');
  report(result);
 }};
})();
paint();
