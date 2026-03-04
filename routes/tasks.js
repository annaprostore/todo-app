const express = require("express"); // подключаем Express, чтобы создавать маршруты
const db = require("../db"); // подключаем нашу базу данных SQLite

const router = express.Router(); // создаём "маршрутизатор" — объект, в котором группируем все маршруты задач

// --- GET /tasks --- получение списка задач
router.get("/tasks", (req, res) => {

    const filter = req.query.filter; // читаем параметр filter из URL, например ?filter=active
    const page = parseInt(req.query.page) || 1; // читаем параметр page (номер страницы), если нет — ставим 1
    const limit = parseInt(req.query.limit) || 5; // читаем limit (сколько задач на страницу), если нет — 5
    const offset = (page - 1) * limit; // вычисляем, сколько первых задач пропустить для пагинации

    let query = "SELECT * FROM tasks"; // основной SQL-запрос, выбираем все задачи
    let params = []; // сюда будут вставляться безопасные значения для SQL (чтобы избежать инъекций)

    if (filter === "active") { // если фильтр активные
        query += " WHERE completed = ?"; // добавляем условие в SQL
        params.push(0); // 0 — это активные задачи
    }

    if (filter === "completed") { // если фильтр завершённые
        query += " WHERE completed = ?";
        params.push(1); // 1 — это завершённые задачи
    }

    query += " LIMIT ? OFFSET ?"; // добавляем ограничение количества задач и смещение
    params.push(limit, offset); // подставляем limit и offset как параметры

    db.all(query, params, (error, rows) => { // выполняем SQL-запрос, передаём параметры
        if (error) return res.status(500).json({ error: error.message }); // если ошибка — отправляем 500
        res.json(rows); // иначе возвращаем найденные задачи в формате JSON
    });
});

// --- POST /tasks --- создание новой задачи
router.post("/tasks", (req, res) => {

    const text = req.body.text; // берём текст задачи из тела запроса
    const completed = req.body.completed ? 1 : 0; // если передали completed — 1, иначе 0

    const query = "INSERT INTO tasks (text, completed) VALUES (?, ?)"; // SQL для добавления задачи

    db.run(query, [text, completed], function(error) { // выполняем SQL с безопасными параметрами
        if (error) return res.status(500).json({ error: error.message }); // ошибка — 500

        res.json({ // если всё ок, возвращаем статус и id новой задачи
            status: "ok",
            id: this.lastID // lastID — это id только что добавленной строки
        });
    });
});

// --- PATCH /tasks/:id --- редактирование задачи
router.patch("/tasks/:id", (req, res) => {

    const id = parseInt(req.params.id); // берём id задачи из URL
    const newText = req.body.text; // новый текст задачи из тела запроса
    const newCompleted = req.body.completed ? 1 : 0; // новый статус завершённости

    const query = "UPDATE tasks SET text = ?, completed = ? WHERE id = ?"; // SQL для редактирования

    db.run(query, [newText, newCompleted, id], function(error) { // выполняем SQL с безопасными параметрами

        if (error) return res.status(500).json({ error: error.message }); // ошибка — 500
        if (this.changes === 0) // если не изменилось ни одной строки
            return res.status(404).json({ error: "Задача не найдена" }); // задача с таким id не найдена

        res.json({ status: "ok" }); // если всё прошло — отправляем статус "ok"
    });
});

// --- DELETE /tasks/completed --- удалить все завершённые задачи
router.delete("/tasks/completed", (req, res) => {

    db.run("DELETE FROM tasks WHERE completed = ?", [1], function(error) { // удаляем все задачи со статусом 1
        if (error) return res.status(500).json({ error: error.message }); // ошибка — 500

        res.json({ status: "ok", deleted: this.changes }); // возвращаем статус и количество удалённых задач
    });
});

// --- DELETE /tasks/:id --- удалить одну задачу по id
router.delete("/tasks/:id", (req, res) => {

    const id = parseInt(req.params.id); // берём id из URL

    db.run("DELETE FROM tasks WHERE id = ?", [id], function(error) { // удаляем задачу с этим id
        if (error) return res.status(500).json({ error: error.message }); // ошибка — 500

        if (this.changes === 0) // если не удалилось ни одной строки
            return res.status(404).json({ error: "Задача не найдена" }); // возвращаем 404

        res.json({ status: "ok" }); // если всё ок, возвращаем статус "ok"
    });
});

module.exports = router; // экспортируем маршрутизатор, чтобы подключить его в server.js