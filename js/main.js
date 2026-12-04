// --- НАСТРОЙКИ ---
const START_MONTH = 10; // Ноябрь 2026
const START_YEAR = 2026;
const END_MONTH = 11;   // Декабрь 2027
const END_YEAR = 2027;

const monthNamesGenitive = [
    'Января', 'Февраля', 'Марта', 'Апреля', 'Мая', 'Июня',
    'Июля', 'Августа', 'Сентября', 'Октября', 'Ноября', 'Декабря'
];

// --- СМЕНЫ АРСЕНА ---
// Паттерн: 2 дня работы / 2 дня отдыха, начиная с 28 ноября 2026
const ARSEN_BASE_DATE = new Date(2026, 10, 28);
const CYCLE_LENGTH = 4;
const WORK_DAYS = 2;

function isArsenShift(year, month, day) {
    const targetDate = new Date(year, month, day);
    const diffTime = targetDate.getTime() - ARSEN_BASE_DATE.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const cyclePos = ((diffDays % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH;
    return cyclePos < WORK_DAYS;
}

// --- СМЕНЫ АДЕКВАТНОГО ---
// Паттерн: 2 дня работы / 2 дня отдыха, начиная с 30 ноября 2026
const ADEQUATE_BASE_DATE = new Date(2026, 10, 30);

function isAdequateShift(year, month, day) {
    const targetDate = new Date(year, month, day);
    const diffTime = targetDate.getTime() - ADEQUATE_BASE_DATE.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const cyclePos = ((diffDays % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH;
    return cyclePos < WORK_DAYS;
}

// --- СОСТОЯНИЕ ---
let currentMonth = START_MONTH;
let currentYear = START_YEAR;

// ПРЕФИКС tatsiana_ для изоляции данных от других репозиториев
let selectedDates = JSON.parse(localStorage.getItem('tatsiana_selectedCalendarDates')) || [];
let earningsData = JSON.parse(localStorage.getItem('tatsiana_earningsData')) || {};

let showArsen = JSON.parse(localStorage.getItem('tatsiana_showArsen')) || false;
let showAdequate = JSON.parse(localStorage.getItem('tatsiana_showAdequate')) || false;

// --- DOM ---
const monthYearEl = document.getElementById('monthYear');
const calendarDaysEl = document.getElementById('calendarDays');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const entriesListEl = document.getElementById('entriesList');
const totalAmountEl = document.getElementById('totalAmount');
const legendArsen = document.getElementById('legendArsen');
const legendAdequate = document.getElementById('legendAdequate');

// --- ФУНКЦИИ ---

function saveData() {
    localStorage.setItem('tatsiana_selectedCalendarDates', JSON.stringify(selectedDates));
    localStorage.setItem('tatsiana_earningsData', JSON.stringify(earningsData));
    localStorage.setItem('tatsiana_showArsen', JSON.stringify(showArsen));
    localStorage.setItem('tatsiana_showAdequate', JSON.stringify(showAdequate));
}

function formatDateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatShortDate(dateKey) {
    const [year, month, day] = dateKey.split('-');
    return `${day}.${month}.${year}`;
}

function renderCalendar() {
    monthYearEl.textContent = `${monthNamesGenitive[currentMonth]} ${currentYear} г.`;
    calendarDaysEl.innerHTML = '';

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    let firstDay = new Date(currentYear, currentMonth, 1).getDay();
    if (firstDay === 0) firstDay = 6;
    else firstDay -= 1;

    // Пустые ячейки до начала месяца
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('day-cell', 'empty');
        calendarDaysEl.appendChild(emptyCell);
    }

    // Дни текущего месяца
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        dayCell.classList.add('day-cell');
        dayCell.textContent = day;

        const dateKey = formatDateKey(currentYear, currentMonth, day);

        if (showArsen && isArsenShift(currentYear, currentMonth, day)) {
            dayCell.classList.add('arsen-shift');
        }

        if (showAdequate && isAdequateShift(currentYear, currentMonth, day)) {
            dayCell.classList.add('adequate-shift');
        }

        if (selectedDates.includes(dateKey)) {
            dayCell.classList.add('selected');
        }

        dayCell.addEventListener('click', () => {
            if (selectedDates.includes(dateKey)) {
                selectedDates = selectedDates.filter(d => d !== dateKey);
                delete earningsData[dateKey];
                dayCell.classList.remove('selected');
            } else {
                selectedDates.push(dateKey);
                if (earningsData[dateKey] === undefined) {
                    earningsData[dateKey] = 0;
                }
                dayCell.classList.add('selected');
            }
            saveData();
            renderEntries();
        });

        calendarDaysEl.appendChild(dayCell);
    }

    // Дни следующего месяца — заполняем до 42 ячеек
    const totalCells = firstDay + daysInMonth;
    const remainingCells = 42 - totalCells;

    for (let i = 1; i <= remainingCells; i++) {
        const dayCell = document.createElement('div');
        dayCell.classList.add('day-cell', 'other-month');
        dayCell.textContent = i;
        calendarDaysEl.appendChild(dayCell);
    }

    prevBtn.disabled = (currentYear === START_YEAR && currentMonth === START_MONTH);
    nextBtn.disabled = (currentYear === END_YEAR && currentMonth === END_MONTH);
}

function renderEntries() {
    entriesListEl.innerHTML = '';

    const currentMonthDates = selectedDates.filter(dateKey => {
        const [year, month] = dateKey.split('-').map(Number);
        return year === currentYear && month - 1 === currentMonth;
    }).sort();

    if (currentMonthDates.length === 0) {
        entriesListEl.innerHTML = '<div class="empty-state">Выберите дату, чтобы добавить запись</div>';
        totalAmountEl.textContent = '0 Br';
        return;
    }

    let total = 0;

    currentMonthDates.forEach(dateKey => {
        const entry = document.createElement('div');
        entry.classList.add('entry-item');

        const dateLabel = document.createElement('div');
        dateLabel.classList.add('entry-date');
        dateLabel.textContent = formatShortDate(dateKey);

        const input = document.createElement('input');
        input.type = 'number';
        input.classList.add('entry-input');
        input.placeholder = 'Сумма';
        input.value = earningsData[dateKey] || '';

        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value) || 0;
            earningsData[dateKey] = value;
            saveData();
            updateTotal();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('delete-btn');
        deleteBtn.innerHTML = '✕';
        deleteBtn.title = 'Удалить';
        deleteBtn.addEventListener('click', () => {
            selectedDates = selectedDates.filter(d => d !== dateKey);
            delete earningsData[dateKey];
            saveData();
            renderCalendar();
            renderEntries();
        });

        entry.appendChild(dateLabel);
        entry.appendChild(input);
        entry.appendChild(deleteBtn);
        entriesListEl.appendChild(entry);

        total += earningsData[dateKey] || 0;
    });

    totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} Br`;
}

function updateTotal() {
    const currentMonthDates = selectedDates.filter(dateKey => {
        const [year, month] = dateKey.split('-').map(Number);
        return year === currentYear && month - 1 === currentMonth;
    });

    let total = 0;
    currentMonthDates.forEach(dateKey => {
        total += earningsData[dateKey] || 0;
    });

    totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} Br`;
}

function updateLegends() {
    if (showArsen) {
        legendArsen.classList.remove('disabled');
    } else {
        legendArsen.classList.add('disabled');
    }

    if (showAdequate) {
        legendAdequate.classList.remove('disabled');
    } else {
        legendAdequate.classList.add('disabled');
    }
}

// --- СОБЫТИЯ ---
prevBtn.addEventListener('click', () => {
    if (currentMonth === 0) {
        currentMonth = 11;
        currentYear--;
    } else {
        currentMonth--;
    }
    renderCalendar();
    renderEntries();
});

nextBtn.addEventListener('click', () => {
    if (currentMonth === 11) {
        currentMonth = 0;
        currentYear++;
    } else {
        currentMonth++;
    }
    renderCalendar();
    renderEntries();
});

legendArsen.addEventListener('click', () => {
    showArsen = !showArsen;
    saveData();
    updateLegends();
    renderCalendar();
});

legendAdequate.addEventListener('click', () => {
    showAdequate = !showAdequate;
    saveData();
    updateLegends();
    renderCalendar();
});

// --- СТАРТ ---
renderCalendar();
renderEntries();
updateLegends();