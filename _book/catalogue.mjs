// Labels in English, Russian and German. Order the chapters here, independently
// of their addresses and of the exercises in lessons.js.
export const languages = ['en', 'ru', 'de'];
export const levels = [
  {
    slug: 'zero',
    title: ['From zero', 'С нуля', 'Einstieg'],
    summary: [
      'Print a receipt in Java and find out how much you have left for lunch.',
      'Напечатайте чек на Java и узнайте, сколько денег осталось на обед.',
      'Gib mit Java einen Kassenbon aus und finde heraus, wie viel Geld fürs Mittagessen übrig ist.',
    ],
  },
  {
    title: ['Junior', 'Junior', 'Junior'],
    summary: [
      'Open an account and show each purchase on a bank statement.',
      'Откройте счёт и покажите каждую покупку в выписке.',
      'Eröffne ein Konto und zeige jeden Einkauf auf dem Kontoauszug.',
    ],
  },
  {
    title: ['Middle', 'Middle', 'Middle'],
    summary: [
      'Retry a transfer after a timeout without charging the sender twice.',
      'Повторите перевод после сбоя так, чтобы деньги списались только один раз.',
      'Wiederhole eine Überweisung nach einer Zeitüberschreitung ohne doppelte Abbuchung.',
    ],
  },
  {
    title: ['Senior', 'Senior', 'Senior'],
    summary: [
      'Keep transfers running when notifications and reports fall behind.',
      'Сохраните работу переводов при задержках уведомлений и отчётов.',
      'Halte Überweisungen am Laufen, auch wenn Benachrichtigungen und Berichte sich verspäten.',
    ],
  },
  {
    title: ['Software Architect', 'Архитектор ПО', 'Softwarearchitektur'],
    summary: [
      'Decide which parts of the bank own the data behind a payment.',
      'Определите, какие части банковской системы отвечают за данные платежа.',
      'Entscheide, welche Teile der Bank für die Daten einer Zahlung verantwortlich sind.',
    ],
  },
];

export const chapters = [
  {
    slug: 'hello-money', published: true,
    title: ['Hello, Money!', 'Hello, Money!', 'Hello, Money!'],
    summary: [
      'Turn a greeting into a line on a receipt.',
      'Превратите приветствие в строку на чеке.',
      'Mach aus einer Begrüßung eine Zeile auf dem Kassenbon.',
    ],
  },
  {
    slug: 'lunch-budget',
    title: ['How much money do I have?', 'Сколько у меня денег?', 'Wie viel Geld habe ich?'],
    summary: ['Variables and units', 'Переменные и единицы измерения', 'Variablen und Einheiten'],
  },
  {
    slug: 'money-left',
    title: ['Where did my money go?', 'Куда ушли мои деньги?', 'Wo ist mein Geld geblieben?'],
    summary: ['Addition and subtraction', 'Сложение и вычитание', 'Addition und Subtraktion'],
  },
  {
    slug: 'budget-limit',
    title: ['Have I exceeded my budget?', 'Я вышел за рамки бюджета?', 'Habe ich mein Budget überschritten?'],
    summary: ['Comparisons and conditions', 'Сравнения и условия', 'Vergleiche und Bedingungen'],
  },
  {
    slug: 'shopping-list',
    title: ['My first shopping list', 'Мой первый список покупок', 'Meine erste Einkaufsliste'],
    summary: ['Arrays', 'Массивы', 'Arrays'],
  },
  {
    slug: 'monthly-total',
    title: ['How much did I spend this month?', 'Сколько я потратил за месяц?', 'Wie viel habe ich diesen Monat ausgegeben?'],
    summary: ['Loops', 'Циклы', 'Schleifen'],
  },
  {
    slug: 'budget-rule',
    title: ['Let’s teach the bank a new trick', 'Научим банк новому трюку', 'Wir bringen der Bank einen neuen Trick bei'],
    summary: ['Methods', 'Методы', 'Methoden'],
  },
  {
    slug: 'budget-assistant',
    title: ['My first budget assistant', 'Мой первый помощник по бюджету', 'Mein erster Budgethelfer'],
    summary: ['Putting it all together', 'Собираем программу целиком', 'Alles zusammenfügen'],
  },
];

export const profession = {
  slug: 'java-backend',
  title: ['Java backend developer', 'Бэкенд-разработчик на Java', 'Java-Backend-Entwicklung'],
  summary: [
    'Write the code that records a purchase and checks it against your budget.',
    'Напишите код, который учитывает покупки и следит за бюджетом.',
    'Schreibe den Code, der Einkäufe erfasst und die Ausgaben mit deinem Budget vergleicht.',
  ],
};

// These perspectives can be read now. They have no stand-alone courses yet.
export const perspectives = [
  [
    ['Product manager', 'Менеджер продукта', 'Produktmanagement'],
    ['When would a budget alert be useful?', 'Когда предупреждение о расходах будет полезно?', 'Wann hilft eine Budgetwarnung?'],
  ],
  [
    ['Business analyst', 'Бизнес-аналитик', 'Business-Analyse'],
    ['Do refunds reduce the monthly total?', 'Нужно ли вычитать возвраты из расходов за месяц?', 'Senken Rückerstattungen die Monatsausgaben?'],
  ],
  [
    ['Systems analyst', 'Системный аналитик', 'Systemanalyse'],
    ['What should the app receive when you spend exactly the limit?', 'Какой ответ получит приложение, если потратить ровно весь бюджет?', 'Welche Antwort erhält die App, wenn das Budget genau aufgebraucht ist?'],
  ],
  [
    ['Product designer', 'Продуктовый дизайнер', 'Produktdesign'],
    ['How can the message make it clear that the payment went through?', 'Как показать, что платёж прошёл, даже если бюджет превышен?', 'Wie zeigt die Meldung, dass die Zahlung erfolgreich war?'],
  ],
  [
    ['Frontend developer', 'Фронтенд-разработчик', 'Frontend-Entwicklung'],
    ['How does the receipt fit on a small screen?', 'Как уместить чек на маленьком экране?', 'Wie passt der Bon auf einen kleinen Bildschirm?'],
  ],
  [
    ['Database engineer', 'Разработчик баз данных', 'Datenbankentwicklung'],
    ['How do we find all of this month’s purchases?', 'Как найти все покупки за этот месяц?', 'Wie finden wir alle Einkäufe dieses Monats?'],
  ],
  [
    ['QA engineer', 'Тестировщик', 'Qualitätssicherung'],
    ['Does the alert appear one cent over budget?', 'Появится ли предупреждение при перерасходе на одну копейку?', 'Erscheint die Warnung einen Cent über dem Budget?'],
  ],
];
