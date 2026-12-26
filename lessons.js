// A planned exercise can already have a separate, readable book chapter.
const lessonPath = [
 { id: 'J01', title: 'Hello, Money!|Hello, Money!|Hello, Money!', planned: true, chapter: './book/hello-money/' },
 { id: 'J02', title: 'Store an amount|Сумма в переменной|Beträge speichern', planned: true },
 { id: 'J03', title: 'Add expenses|Сложение расходов|Ausgaben addieren', planned: true },
 {
  id: 'J04',
  title: 'Compare amounts|Сравнение сумм|Beträge vergleichen',
  prerequisites: ['J03'],
  objective: 'Edit the Java comparison to decide when the app should warn you.|Измените условие в Java, чтобы приложение вовремя предупреждало о перерасходе.|Ändere den Vergleich in Java, damit die App dich rechtzeitig warnt.',
  rule: 'At the limit, no warning. One cent over the limit triggers a warning.|Если расходы равны лимиту, предупреждение не нужно. Достаточно превысить лимит на один цент, чтобы оно появилось.|Genau am Limit gibt es keine Warnung. Ein Cent darüber löst die Warnung aus.',
  file: 'BudgetAlert.java',
  starter: `public final class BudgetAlert {
    public static boolean exceeds(int spentCents, int budgetCents) {
        return spentCents >= budgetCents;
    }
}`,
  method: 'BudgetAlert.exceeds',
  inputs: [
   { id: 'spent', label: 'Spent (cents)|Расходы (центы)|Ausgaben (Cent)', min: 0, max: 1200, value: 1000 },
   { id: 'budget', label: 'Budget (cents)|Лимит (центы)|Budget (Cent)', min: 0, max: 1200, value: 1000 },
  ],
  checks: [
   { inputs: [999, 1000], expected: false },
   { inputs: [1000, 1000], expected: false },
   { inputs: [1001, 1000], expected: true },
  ],
  steps: [
   { code: '750 + 250 = 1000', text: 'Two purchases use up the budget of 1000 cents.|Две покупки исчерпали лимит в 1000 центов.|Zwei Einkäufe schöpfen das Budget von 1000 Cent aus.' },
   { code: '1000 >= 1000', text: 'The starter compares the total with the limit. Both are equal.|Исходный код сравнивает сумму расходов с лимитом. Они равны.|Der Startcode vergleicht die Summe mit dem Limit. Beide Werte sind gleich.' },
   { code: 'return true;', text: 'The starter returns true. The rule calls for false at the limit.|Исходный код возвращает true. По правилу при равенстве нужно вернуть false.|Der Startcode gibt true zurück. Am Limit verlangt die Regel false.' },
  ],
  hints: ['Which comparison includes equality?|Какой оператор учитывает равенство?|Welcher Vergleich schließt Gleichheit ein?'],
  explanation: 'The operator >= includes equality. Use spentCents > budgetCents so that only overspending returns true.|Оператор >= учитывает равенство. Условие spentCents > budgetCents вернёт true только при перерасходе.|Der Operator >= schließt Gleichheit ein. Mit spentCents > budgetCents erhältst du nur bei einer Überschreitung true.',
  terms: ['comparison', 'boolean', 'returnValue'],
  caseId: 'F01',
  project: './bank.html',
 },
 { id: 'J05', title: 'Group expenses|Массив расходов|Ausgaben gruppieren', planned: true },
 { id: 'J06', title: 'Repeat with a loop|Повторение в цикле|Schleifen', planned: true },
 { id: 'J07', title: 'Extract a method|Выделение метода|Methode auslagern', planned: true },
 { id: 'J08', title: 'Build the alert|Сборка программы|Warnung einbauen', planned: true },
];

const glossary = {
 comparison: {
  term: 'Comparison|Сравнение|Vergleich',
  definition: 'An expression that tests how two values relate to each other.|Выражение, которое проверяет соотношение двух значений.|Ein Ausdruck, der prüft, wie zwei Werte zueinander stehen.',
 },
 boolean: {
  term: 'Boolean|Логический тип|Wahrheitswert',
  definition: 'In Java, a boolean has one of two values, true or false.|В Java у типа boolean два значения, true (истина) и false (ложь).|Der Java-Typ boolean hat zwei mögliche Werte, true (wahr) und false (falsch).',
 },
 returnValue: {
  term: 'Return value|Возвращаемое значение|Rückgabewert',
  definition: 'The result a method sends back to the code that called it.|Результат, который метод передаёт вызвавшему его коду.|Das Ergebnis, das eine Methode an den aufrufenden Code zurückgibt.',
 },
};

const lessonText = {
 idle: 'The first run downloads about 3.7 MB from jsDelivr. Your code runs in this tab.|При первом запуске с jsDelivr загрузится около 3,7 МБ. Код выполняется в этой вкладке.|Beim ersten Start werden etwa 3,7 MB von jsDelivr geladen. Dein Code läuft in diesem Tab.',
 loading: 'Loading Java…|Загружаем Java…|Java wird geladen…',
 compiling: 'Compiling…|Компиляция…|Kompilierung läuft…',
 running: 'Running…|Выполнение…|Programm läuft…',
 done: 'Output|Вывод|Ausgabe',
 stopped: 'Stopped|Выполнение остановлено|Angehalten',
 timeout: 'Time limit reached. Check your loops.|Время вышло. Проверьте циклы.|Zeitlimit erreicht. Prüfe deine Schleifen.',
 limit: 'Output stopped at 4096 characters.|Вывод остановлен на 4096 символах.|Ausgabe bei 4096 Zeichen gestoppt.',
 compileError: 'Compilation failed. Check the indicated line.|Ошибка компиляции. Проверьте указанную строку.|Kompilierung fehlgeschlagen. Prüfe die angegebene Zeile.',
 runtimeError: 'Runtime error|Ошибка выполнения|Laufzeitfehler',
 unavailable: 'Could not load Java. Check your connection and WebAssembly support.|Не удалось загрузить Java. Проверьте соединение и поддержку WebAssembly.|Java konnte nicht geladen werden. Prüfe die Verbindung und die WebAssembly-Unterstützung.',
 stop: 'Stop|Стоп|Stopp',
 reset: 'Reset|Сбросить|Zurücksetzen',
 traceTitle: 'Guided trace · original example only|Разбор по шагам · только исходный пример|Schritt für Schritt · nur das Startbeispiel',
 retry: 'Retry|Повторить|Erneut versuchen',
 learn: 'Java lessons|Уроки Java|Java-Lektionen',
 resume: 'Resume|Продолжить|Fortsetzen',
 cases: 'Finance cases|Финансовые задачи|Finanzfälle',
 catalogue: 'Cases|Задачи|Fälle',
 path: 'First program|Первая программа|Erstes Programm',
 planned: 'In preparation|В разработке|In Vorbereitung',
 level: 'Your level|Ваш уровень|Dein Niveau',
 prerequisite: 'Prerequisite|Подготовка|Vorkenntnisse',
 rule: 'Finance rule|Финансовое правило|Finanzregel',
 run: 'Run Java|Запустить Java|Java starten',
 instructions: 'Run Java compiles your code and prints the return value.|Кнопка «Запустить Java» компилирует код и выводит результат метода.|„Java starten“ kompiliert deinen Code und gibt den Rückgabewert aus.',
 step: 'Step through|Разбор по шагам|Schritt für Schritt',
 replay: 'Replay the starter with its original inputs.|Разбор исходного кода с начальными данными.|Ablauf des Startcodes mit den ursprünglichen Eingaben.',
 changed: 'Reset the code and inputs to replay the starter.|Для разбора верните исходный код и данные кнопкой «Сбросить».|Setze Code und Eingaben zurück, um den Startcode nachzuvollziehen.',
 back: 'Back|Назад|Zurück',
 next: 'Next|Далее|Weiter',
 simulate: 'Simulate|Симуляция|Simulieren',
 model: 'Explore a financial scenario in Practice Bank.|Смоделируйте финансовую ситуацию в Practice Bank.|Erkunde ein Finanzszenario in der Practice Bank.',
 checks: 'Expected results|Ожидаемые результаты|Erwartete Ergebnisse',
 hints: 'Hint|Подсказка|Hinweis',
 explanation: 'Explanation|Объяснение|Erklärung',
 glossary: 'Glossary|Словарь|Glossar',
 saved: 'Saved in this browser|Сохранено в браузере|Im Browser gespeichert',
 session: 'This tab only|Только в этой вкладке|Nur in diesem Tab',
};
