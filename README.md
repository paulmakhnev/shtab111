# Штаб сдачи объектов

Система управления финальными работами и сдачей строительных объектов.

---

## Стек

- **Next.js 15** + **TypeScript**
- **MySQL** — база данных
- **Prisma** — ORM
- **NextAuth v5** — авторизация
- **Tailwind CSS** — стили

---

## Деплой на VPS/хостинг с MySQL

### Шаг 1 — Установить Node.js (если нет)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # должно быть v20+
```

### Шаг 2 — Загрузить проект на сервер

Через SFTP (FileZilla, WinSCP) или:
```bash
scp shtab-sdachi.zip user@ВАШ-IP:/var/www/
ssh user@ВАШ-IP
cd /var/www && unzip shtab-sdachi.zip
```

### Шаг 3 — Создать базу данных MySQL

```bash
mysql -u root -p
```
```sql
CREATE DATABASE shtab_sdachi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'shtab_user'@'localhost' IDENTIFIED BY 'придумайте-пароль';
GRANT ALL PRIVILEGES ON shtab_sdachi.* TO 'shtab_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

> Если MySQL на стороннем хосте (Timeweb, REG.RU и т.п.) — создайте базу через панель хостинга и возьмите реквизиты оттуда.

### Шаг 4 — Настроить .env

```bash
cd /var/www/shtab-sdachi
cp .env.example .env
nano .env
```

```env
DATABASE_URL="mysql://shtab_user:ваш-пароль@localhost:3306/shtab_sdachi"
NEXTAUTH_SECRET="сюда-вставьте-результат-openssl-rand-base64-32"
NEXTAUTH_URL="https://ваш-домен.ru"
NODE_ENV="production"
```

Сгенерировать секрет:
```bash
openssl rand -base64 32
```

### Шаг 5 — Установить зависимости и собрать

```bash
npm install
npx prisma db push      # создать таблицы в MySQL
npm run db:seed         # залить демо-данные
npm run build           # сборка продакшен
```

### Шаг 6 — Запустить через PM2

```bash
sudo npm install -g pm2
pm2 start npm --name "shtab" -- start
pm2 save
pm2 startup    # выполните команду которую он выдаст
```

Проверить:
```bash
pm2 status
pm2 logs shtab
```

Приложение работает на http://localhost:3000

### Шаг 7 — Настроить Nginx

```bash
sudo apt install -y nginx
sudo nano /etc/nginx/sites-available/shtab
```

```nginx
server {
    listen 80;
    server_name ваш-домен.ru www.ваш-домен.ru;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/shtab /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Шаг 8 — SSL бесплатно (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ваш-домен.ru -d www.ваш-домен.ru
```

---

## Демо-пользователи

| Email | Пароль | Роль |
|-------|--------|------|
| admin@shtab.ru | admin123 | Администратор |
| ivanov@shtab.ru | manager123 | Руководитель |
| petrov@shtab.ru | reviewer123 | Проверяющий |
| sidorov@shtab.ru | emp123 | Сотрудник |
| kozlov@shtab.ru | emp123 | Сотрудник |
| morozova@shtab.ru | emp123 | Сотрудник |

---

## Если MySQL на стороннем хосте

```env
DATABASE_URL="mysql://USER:PASSWORD@mysql.timeweb.ru:3306/shtab_sdachi"
```

Prisma подключится к удалённой базе. Главное — база должна быть создана и пользователь иметь права.

---

## Полезные команды

```bash
pm2 logs shtab          # логи приложения
pm2 restart shtab       # перезапуск
npx prisma db push      # обновить схему БД
npm run db:seed         # перезалить демо-данные
npm run db:studio       # визуальный редактор БД на порту 5555
```

---

## Статусы задач

| Статус | Готовность |
|--------|:---:|
| Не начата | 0% |
| В работе | 50% |
| Возвращена | 40% |
| На проверке | 90% |
| Принята | 100% |
| Просрочена (авто) | 0% |

**Ключевые правила:** задача не принята без проверки · возврат требует комментарий и новый срок · просрочка определяется автоматически.
