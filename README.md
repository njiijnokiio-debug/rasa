# Раса — центр семейного образования

Одностраничный сайт на HTML, CSS и JavaScript. GitHub Pages получает только папку `site/`. Обработчик заявок находится в `backend/` и разворачивается отдельно. Фото, логотип и шрифты хранятся локально.

## Просмотр

Из корня проекта запустите `python3 -m http.server 8765 --directory site` и откройте `http://localhost:8765/`.

## Закрытый репозиторий и приватный GitHub Pages

1. Создайте репозиторий с видимостью **Private**. Загрузите содержимое папки `rasa` в корень репозитория вместе с `.github/workflows/pages.yml`.
2. Приватный сайт GitHub Pages доступен в организациях **GitHub Enterprise Cloud**. В настройках Pages такого репозитория выберите видимость **Private** и источник **GitHub Actions**. Проверьте согласия на размещение материалов для предполагаемой аудитории.
3. В **Actions → Deploy Rasa to GitHub Pages** нажмите **Run workflow**. Workflow проверяет через API, что и репозиторий, и сайт закрыты, и подставляет адрес для картинки Open Graph автоматически. Внутренние ссылки поддерживают размещение в подпапке.
4. Если закрытый GitHub Pages недоступен, храните проект в приватном репозитории и просматривайте его локально. Workflow завершится до развертывания сайта.

[Видимость сайта GitHub Pages](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)

## Подключение заявок

1. Замените проект политики в `site/privacy.html` и текст согласия в `site/index.html` согласованными документами. Согласуйте размещение обработчика и передачу обращений в Telegram.
2. В `backend/wrangler.toml` задайте `SITE_ORIGIN` равным HTTPS origin сайта без пути и завершающего слеша. Для `https://account.github.io/rasa/` это `https://account.github.io`.
3. Из папки `backend` выполните `npx wrangler secret put TELEGRAM_BOT_TOKEN` и `npx wrangler secret put TELEGRAM_CHAT_ID`, затем `npx wrangler deploy`. Бот должен иметь доступ к нужному чату администратора.
4. В `site/config.js` задайте `formEndpoint` как HTTPS-адрес Worker с путём `/application`. После этого кнопка отправки станет доступна. Для кнопки переписки задайте публичный `telegramUrl` формата `https://t.me/имя`. Повторно запустите workflow.
5. Проверьте согласованную тестовую заявку в целевом чате. Обработчик отправляет текст без HTML-разметки, проверяет размер тела запроса, источник, поля и согласие, ограничивает частоту по IP и подтверждает доставку по ответу Telegram.

[Секреты Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/) · [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage)

## Обновление материалов

- **Педагоги.** Добавьте фотографии в `site/assets/`, затем объекты в массив `teachers` файла `site/content.js`. Например, объект с полями `name`, `subjects`, `education`, `experience`, `approach` и `photo` со значением `assets/teacher.webp` создаёт карточку. Когда массив заполнен, заглушки скрываются автоматически.
- **Галерея.** Положите в `site/assets/photos/` пары файлов `65.webp` и `65-small.webp`, затем допишите в `photos` строку вида `[65, 'teachers', 'Описание снимка']`.
- **Отзывы.** Добавьте карточку внутри блока `.review-grid` в `site/index.html`. В карточках сначала показывается отрывок, полный текст открывается по нажатию.
- **Адрес.** Заполните блок `#map` после получения адреса и координат, затем добавьте одобренную интерактивную карту.
- **Оставшиеся данные.** Нужны фото и сведения о педагогах, публичный адрес Telegram, данные бота и чата, адрес и координаты, сведения о школе-партнёре и аттестации, согласованные формулировки о поддержке, реквизиты оператора и окончательный текст политики и согласия.
