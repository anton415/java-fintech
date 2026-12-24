'use strict';
const el=id=>document.getElementById(id);
const languages=['en','ru','de'];
const params=new URLSearchParams(location.search);
function read(key){try{return localStorage.getItem('jf.'+key)}catch{return null}}
function remember(key,value){try{localStorage.setItem('jf.'+key,value)}catch{}}
let lang=Math.max(0,languages.indexOf(params.get('lang')||read('language')||navigator.language.slice(0,2)));
let level=Number(params.get('level')||read('level')||0);
if(!Number.isInteger(level)||level<0||level>4)level=0;
const section=[0,2,4,10,16];
const ids=l=>l===4?lessons.map((_,i)=>i):lessons.map((_,i)=>i).slice(section[l],section[l+1]);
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
function setLevel(l){level=l;pick=ids(level)[0];answer=null;paint();el('levels').children[l].focus({preventScroll:true})}
function paint(){
 document.documentElement.lang=languages[lang];
 el('lang').value=languages[lang];
 remember('language',languages[lang]);remember('level',level);remember('case',pick+1);
 try{history.replaceState(null,'','?lang='+languages[lang]+'&level='+level+'&case='+(pick+1))}catch{}
 el('lab').href='./bank.html?lang='+languages[lang]+'&level='+level;
 put('series','Interactive preview  /  16 cases|Интерактивная демоверсия  /  16 задач|Interaktive Vorschau  /  16 Fälle');
 put('heading','Java through finance|Java в мире финансов|Java in der Finanzwelt');
 put('solved','Cases solved|Решено задач|Fälle gelöst');put('pathlabel','Learning path|Уровень|Lernpfad');
 el('levels').replaceChildren(...stages.map((s,i)=>{
  const b=document.createElement('button'),n=document.createElement('span');
  n.textContent='0'+(i+1);b.append(n,say(s));b.setAttribute('aria-pressed',String(level===i));b.onclick=()=>setLevel(i);return b
 }));
 put('aititle','Working with AI|Работа с ИИ|Arbeiten mit KI');put('role',guidance[level][0]);put('aibody',guidance[level][1]);
 put('aiguide','Review guide ↗|Руководство по ревью ↗|Review-Leitfaden ↗');el('aiguide').hidden=level===0;
 put('source','Source code ↗|Исходный код ↗|Quellcode ↗');
 put('foot','Fictional data · Simulations only · No sign-in|Учебные данные · Симуляции · Без регистрации|Fiktive Daten · Simulationen · Ohne Anmeldung');
 const [stage,name,q,options,correct,explain,sample,challenge]=lessons[pick];
 const architecture=level===4;
 const label='F'+String(pick+1).padStart(2,'0');
 el('topic').replaceChildren(...ids(level).map(i=>new Option('F'+String(i+1).padStart(2,'0')+'  ·  '+say(lessons[i][1]),i)));
 el('topic').value=String(pick);el('topic').setAttribute('aria-label',say('Select case|Выберите задачу|Fall auswählen'));
 put('meta',architecture?'A01 – A06 · Design|A01 – A06 · Архитектура|A01 – A06 · Architektur':stage+'  /  '+say(stages[level]));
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
 put('next',pick===15?(architecture?'Back to start ↺|В начало ↺|Zum Start ↺':'Architecture →|Архитектура →|Architektur →'):'Next case →|Далее →|Nächster Fall →');
 result()
}
function result(){
 const [,,,,correct,explain]=lessons[pick];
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
paint();
