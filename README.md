---
published: false
---

# Fintech from Zero

Интерактивная книга о том, как работают платежи. Jekyll собирает страницы из шаблонов Liquid и переводов в `_data/locales`. Для запуска сайта JDK не нужен.

## Локальный запуск в IntelliJ IDEA

Инструкция для macOS с Apple Silicon и [Homebrew](https://brew.sh/).

### 1. Установите Ruby

Откройте в IDEA корень репозитория, в котором находится папка `pages/`. Во встроенном терминале выполните команду один раз.

```sh
brew install ruby@3.3
```

### 2. Создайте конфигурацию запуска

Откройте **Run → Edit Configurations… → + → Shell Script**. Если **Shell Script** нет в списке, включите **Settings → Plugins → Installed → Shell scripts**.

| Поле | Значение |
| --- | --- |
| Name | `Fintech from Zero` |
| Execute | `Script text` |
| Working directory | `$PROJECT_DIR$` |
| Execute in the terminal | Выключено |

Вставьте в **Script text** команду целиком в одну строку.

```sh
PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH" gem exec --conservative jekyll serve --baseurl /fintech-from-zero --livereload --open-url
```

Нажмите **Apply → OK**. Если в консоли появляется `zsh:export:1: not valid in this context: --baseurl`, замените всё содержимое **Script text** строкой выше. Она начинается с `PATH=` без `export`.

### 3. Запустите сайт

Выберите **Fintech from Zero** и нажмите **▶ Run**. При первом запуске `gem exec` скачает Jekyll и его зависимости, если они ещё не установлены. Для этого нужен интернет.

Когда в консоли появится `Server running`, в браузере откроется главная страница. На русском доступны [главная](http://127.0.0.1:4000/fintech-from-zero/#ru) и [первый урок](http://127.0.0.1:4000/fintech-from-zero/book/hello-money/#ru).

После сохранения изменений Jekyll пересобирает сайт, а LiveReload обновляет страницу в браузере. Чтобы остановить сервер, нажмите **■ Stop** в IDEA.
