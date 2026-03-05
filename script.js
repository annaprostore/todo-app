// --- Элементы со страницы ---
const taskInput = document.getElementById("taskInput"); // берём поле ввода задачи по id
const addButton = document.getElementById("addButton"); // берём кнопку добавления задачи
const taskList = document.getElementById("taskList"); // берём список задач
const selectAllCheckbox = document.getElementById("selectAllCheckbox"); // берём чекбокс "Отметить все"
const deleteCompletedButton = document.getElementById("deleteCompletedButton"); // берём кнопку удаления выполненных задач

const tabs = document.querySelectorAll(".tab"); // находим все вкладки фильтров задач
let currentFilter = "all"; // текущий фильтр задач, по умолчанию "все"

const API_URL = "http://localhost:3000"; // адрес сервера

// --- Обработчик клика по вкладкам ---
tabs.forEach(tab => { // для каждой вкладки
    tab.addEventListener("click", () => { // добавляем событие "клик"
        tabs.forEach(t => t.classList.remove("active")); // снимаем подсветку со всех вкладок
        tab.classList.add("active"); // подсвечиваем текущую вкладку
        currentFilter = tab.dataset.filter; // сохраняем выбранный фильтр из data-filter
        renderTasks(); // перерисовываем задачи с учётом фильтра
    });
});

// --- Получение задач с сервера ---
async function fetchTasks() {
    const res = await fetch(`${API_URL}/tasks?page=1&limit=100`); // отправляем GET-запрос на сервер
    return await res.json(); // преобразуем ответ сервера в массив объектов JS
}

// --- Функция отрисовки задач ---
async function renderTasks() {
    const allTasks = await fetchTasks(); // получаем все задачи
    taskList.innerHTML = ""; // очищаем список задач на странице

    let countAll = allTasks.length; // считаем общее количество задач
    let countActive = 0; // счётчик активных задач
    let countCompleted = 0; // счётчик завершённых задач

    allTasks.forEach(task => { // проходим по каждой задаче
        if (task.completed) countCompleted++; // если задача завершена, увеличиваем счетчик завершённых
        else countActive++; // иначе увеличиваем счетчик активных
    });

    document.getElementById("countAll").innerHTML = countAll; // показываем общее количество задач
    document.getElementById("countActive").innerHTML = countActive; // показываем количество активных
    document.getElementById("countCompleted").innerHTML = countCompleted; // показываем количество завершённых

    // --- Фильтрация задач для отображения ---
    let tasksToRender = allTasks; // копируем массив задач

    if (currentFilter === "active") { // если выбран фильтр "активные"
        tasksToRender = allTasks.filter(task => task.completed === 0); // оставляем только активные задачи
    }

    if (currentFilter === "completed") { // если выбран фильтр "завершённые"
        tasksToRender = allTasks.filter(task => task.completed === 1); // оставляем только завершённые задачи
    }

    tasksToRender.slice(0, 5).forEach(task => { // берём первые 5 задач (пагинация) и проходим по ним
        const li = document.createElement("li"); // создаём элемент списка для задачи

        // --- Создаём чекбокс ---
        const checkbox = document.createElement("input"); // создаём input
        checkbox.type = "checkbox"; // тип "чекбокс"
        checkbox.className = "taskCheckbox"; // добавляем класс для стилей
        checkbox.checked = task.completed ? true : false; // если задача завершена, отмечаем чекбокс

        // --- Создаём текст задачи ---
        const span = document.createElement("span"); // создаём span
        span.className = "taskText"; // добавляем класс для стилей
        span.textContent = task.text; // записываем текст задачи (безопасно)

        // --- Создаём кнопку "Удалить" ---
        const button = document.createElement("button"); // создаём кнопку
        button.className = "deleteButton"; // добавляем класс
        button.textContent = "Удалить"; // надпись на кнопке

        // --- Вставляем элементы в li ---
        li.appendChild(checkbox); // добавляем чекбокс
        li.appendChild(span); // добавляем текст задачи
        li.appendChild(button); // добавляем кнопку

        // --- Редактирование задачи ---
        const taskTextSpan = li.querySelector(".taskText"); // берём span текста задачи

        taskTextSpan.addEventListener("click", () => { // при клике на текст
            const input = document.createElement("input"); // создаём поле для редактирования
            input.type = "text"; // тип "текст"
            input.value = task.text; // вставляем старый текст задачи
            input.className = "editInput"; // класс для стилей

            li.replaceChild(input, taskTextSpan); // заменяем span на input
            input.focus(); // ставим курсор в input

            input.addEventListener("keydown", async (e) => { // при нажатии клавиш
                if (e.key === "Enter") { // если Enter
                    await fetch(`${API_URL}/tasks/${task.id}`, { // отправляем PATCH-запрос на сервер
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" }, // отправляем JSON
                        body: JSON.stringify({ // тело запроса
                            text: input.value, // новый текст
                            completed: task.completed ? 1 : 0 // оставляем статус завершения
                        })
                    });
                    renderTasks(); // перерисовываем задачи
                }

                if (e.key === "Escape") { // если Escape
                    renderTasks(); // отменяем редактирование, перерисовываем старый текст
                }
            });
        });

        // --- Изменение статуса задачи (чекбокс) ---
        li.querySelector(".taskCheckbox").addEventListener("change", async (e) => { // при изменении чекбокса
            await fetch(`${API_URL}/tasks/${task.id}`, { // PATCH-запрос на сервер
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: task.text, // текст задачи остаётся прежним
                    completed: e.target.checked ? 1 : 0 // меняем статус завершения
                })
            });
            renderTasks(); // обновляем список задач
        });

        // --- Удаление одной задачи ---
        li.querySelector(".deleteButton").addEventListener("click", async () => { // при клике на кнопку "Удалить"
            await fetch(`${API_URL}/tasks/${task.id}`, { method: "DELETE" }); // DELETE-запрос на сервер
            renderTasks(); // обновляем список
        });

        taskList.appendChild(li); // вставляем li с задачей в список
    });
}

// --- Добавление задачи ---
async function addTask() { 
    const text = taskInput.value.trim(); // берём текст из input и убираем пробелы
    if (text === "" || text.length > 250) return; // если пустой или длиннее 250 символов — ничего не делаем

    await fetch(`${API_URL}/tasks`, { // POST-запрос на сервер для добавления задачи
        method: "POST",
        headers: { "Content-Type": "application/json" }, // JSON
        body: JSON.stringify({ text, completed: 0 }) // тело запроса: текст и статус "не выполнено"
    });

    taskInput.value = ""; // очищаем поле ввода
    renderTasks(); // перерисовываем задачи
    taskInput.focus(); // возвращаем курсор в input
}

// --- События кнопки добавления ---
addButton.addEventListener("click", addTask); // при клике на кнопку добавления

taskInput.addEventListener("keydown", (e) => { // при нажатии клавиш в input
    if (e.key === "Enter") { // если Enter
        e.preventDefault(); // отменяем стандартное действие
        addTask(); // вызываем функцию добавления
    }
    if (e.key === "Escape") { // если Escape
        taskInput.value = ""; // очищаем поле ввода
    }
});

// --- Отметить все задачи ---
selectAllCheckbox.addEventListener("change", async (e) => { // при изменении чекбокса "Отметить все"
    const tasks = await fetchTasks(); // получаем все задачи
    const isChecked = e.target.checked; // берём состояние чекбокса

    for (let task of tasks) { // проходим по каждой задаче
        await fetch(`${API_URL}/tasks/${task.id}`, { // PATCH-запрос
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: task.text, completed: isChecked ? 1 : 0 }) // обновляем статус
        });
    }

    renderTasks(); // перерисовываем задачи
});

// --- Удалить все выполненные ---
deleteCompletedButton.addEventListener("click", async () => { // при клике на кнопку удаления всех завершённых
    await fetch(`${API_URL}/tasks/completed`, { method: "DELETE" }); // DELETE-запрос
    renderTasks(); // обновляем список задач
});

// --- Старт: рендерим задачи при загрузке страницы ---
renderTasks(); // вызываем функцию, чтобы показать задачи сразу