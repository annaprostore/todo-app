const tasksRouter = require("./routes/tasks"); // подключаем маршруты задач из отдельного файла (группируем все маршруты в одном месте)

const express = require("express"); // подключаем библиотеку Express для работы с сервером

const db = require("./db"); // подключаем базу данных SQLite

const app = express(); // создаём экземпляр приложения Express (сам сервер)
const PORT = 3000; // задаём порт, на котором будет работать сервер

// --- Настройка middleware для обработки JSON и данных форм ---
app.use(express.json({ limit: "10kb" })); // включаем парсинг JSON из тела запроса, ограничиваем размер 10kb (защита от больших данных)
app.use(express.urlencoded({ extended: true })); // включаем парсинг form-urlencoded (например, из HTML-форм)

// --- Собственный middleware для логирования и CORS ---
app.use((req, res, next) => { // middleware – функция, которая выполняется при каждом запросе
    console.log("Запрос:", req.method, req.url, req.body); // выводим метод, URL и тело запроса в консоль

    res.setHeader("Access-Control-Allow-Origin", "*"); // разрешаем запросы с любого домена (CORS)
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS"); // разрешаем определённые методы
    res.setHeader("Access-Control-Allow-Headers", "Content-Type"); // разрешаем заголовок Content-Type

    // --- Обработка preflight-запросов браузера (OPTIONS) ---
    if (req.method === "OPTIONS") { // если браузер спрашивает разрешения перед фактическим запросом
        return res.sendStatus(200); // отвечаем "ОК", ничего больше не делаем
    }

    next(); // если это не OPTIONS, передаём управление следующему middleware/маршруту
});

// --- Подключаем маршруты задач ---
app.use(tasksRouter); // все маршруты из tasksRouter будут работать через этот сервер

// --- Запуск сервера ---
app.listen(PORT, () => { // запускаем сервер на указанном порту
    console.log("Сервер запущен на http://localhost:" + PORT); // выводим сообщение, что сервер работает
});