// --- НАСТРОЙКИ ---
const START_MONTH = 10;
const START_YEAR = 2026;
const END_MONTH = 11;
const END_YEAR = 2040;

const monthNamesGenitive = [
  'Января', 'Февраля', 'Марта', 'Апреля', 'Мая', 'Июня',
  'Июля', 'Августа', 'Сентября', 'Октября', 'Ноября', 'Декабря'
];

// --- СМЕНЫ ---
const ARSEN_BASE_DATE = new Date(2026, 10, 28);
const ADEQUATE_BASE_DATE = new Date(2026, 10, 30);
const CYCLE_LENGTH = 4;
const WORK_DAYS = 2;

function isArsenShift(year, month, day) {
  const diff = Math.floor((new Date(year, month, day).getTime() - ARSEN_BASE_DATE.getTime()) / 86400000);
  return (((diff % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH) < WORK_DAYS;
}

function isAdequateShift(year, month, day) {
  const diff = Math.floor((new Date(year, month, day).getTime() - ADEQUATE_BASE_DATE.getTime()) / 86400000);
  return (((diff % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH) < WORK_DAYS;
}

// --- СОСТОЯНИЕ ---
let currentMonth = START_MONTH;
let currentYear = START_YEAR;
let currentMode = 'earnings';
let currentTheme = localStorage.getItem('tatsiana_theme') || 'cream';

let earningsDates = JSON.parse(localStorage.getItem('tatsiana_earningsDates')) || [];
let earningsData = JSON.parse(localStorage.getItem('tatsiana_earningsData')) || {};

let penaltyDates = JSON.parse(localStorage.getItem('tatsiana_penaltyDates')) || [];
let penaltyData = JSON.parse(localStorage.getItem('tatsiana_penaltyData')) || {};

let vacationDates = JSON.parse(localStorage.getItem('tatsiana_vacationDates')) || [];

let showArsen = JSON.parse(localStorage.getItem('tatsiana_showArsen')) || false;
let showAdequate = JSON.parse(localStorage.getItem('tatsiana_showAdequate')) || false;

// --- DOM ---
const monthYearEl = document.getElementById('monthYear');
const calendarDaysEl = document.getElementById('calendarDays');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const themeToggleBtn = document.getElementById('themeToggle');
const themeIcon = document.querySelector('.theme-icon');

const earningsListEl = document.getElementById('earningsList');
const penaltiesListEl = document.getElementById('penaltiesList');
const totalEarningsEl = document.getElementById('totalEarnings');
const totalPenaltiesEl = document.getElementById('totalPenalties');
const totalAmountEl = document.getElementById('totalAmount');

const legendArsen = document.getElementById('legendArsen');
const legendAdequate = document.getElementById('legendAdequate');
const modeBtns = document.querySelectorAll('.mode-btn');

// --- ФУНКЦИИ ---
function saveData() {
  localStorage.setItem('tatsiana_earningsDates', JSON.stringify(earningsDates));
  localStorage.setItem('tatsiana_earningsData', JSON.stringify(earningsData));
  localStorage.setItem('tatsiana_penaltyDates', JSON.stringify(penaltyDates));
  localStorage.setItem('tatsiana_penaltyData', JSON.stringify(penaltyData));
  localStorage.setItem('tatsiana_vacationDates', JSON.stringify(vacationDates));
  localStorage.setItem('tatsiana_showArsen', JSON.stringify(showArsen));
  localStorage.setItem('tatsiana_showAdequate', JSON.stringify(showAdequate));
  localStorage.setItem('tatsiana_theme', currentTheme);
}

function applyTheme() {
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    themeIcon.textContent = '☀️';
    // Чёрная полоса сверху для тёмной темы
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#0a0a0a');
  } else {
    document.body.classList.remove('dark-theme');
    themeIcon.textContent = '🌙';
    // Кремовая полоса сверху для светлой темы
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#F5F0E8');
  }
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatShortDate(dateKey) {
  const [year, month, day] = dateKey.split('-');
  return `${day}.${month}.${year}`;
}

// Фильтр дат по текущему месяцу
function filterByCurrentMonth(arr) {
  return arr.filter(dk => {
    const [y, m] = dk.split('-').map(Number);
    return y === currentYear && m - 1 === currentMonth;
  });
}

// НОВАЯ ЛОГИКА:
// - Заработок и Штраф могут быть на одной дате (независимо)
// - Отпуск — только на полностью свободных днях
// - Штраф НЕ выделяет дату визуально
function handleDayClick(dateKey) {
  const isEarning = earningsDates.includes(dateKey);
  const isPenalty = penaltyDates.includes(dateKey);
  const isVacation = vacationDates.includes(dateKey);

  if (currentMode === 'earnings') {
    // Заработок НЕЛЬЗЯ ставить на отпуск
    if (isVacation) return;
    
    if (isEarning) {
      earningsDates = earningsDates.filter(d => d !== dateKey);
      delete earningsData[dateKey];
    } else {
      earningsDates.push(dateKey);
      if (earningsData[dateKey] === undefined) earningsData[dateKey] = 0;
    }
  } 
  else if (currentMode === 'penalties') {
    // Штраф можно ставить ВЕЗДЕ — никаких проверок!
    if (isPenalty) {
      penaltyDates = penaltyDates.filter(d => d !== dateKey);
      delete penaltyData[dateKey];
    } else {
      penaltyDates.push(dateKey);
      if (penaltyData[dateKey] === undefined) penaltyData[dateKey] = 0;
    }
  } 
  else if (currentMode === 'vacation') {
    // Отпуск НЕЛЬЗЯ ставить только на заработок (на штраф МОЖНО)
    if (isEarning) return;
    
    if (isVacation) {
      vacationDates = vacationDates.filter(d => d !== dateKey);
    } else {
      vacationDates.push(dateKey);
    }
  }

  saveData();
  renderCalendar();
  renderEntries();
}

function renderCalendar() {
  monthYearEl.textContent = `${monthNamesGenitive[currentMonth]} ${currentYear} г.`;
  calendarDaysEl.innerHTML = '';

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  let firstDay = new Date(currentYear, currentMonth, 1).getDay();
  if (firstDay === 0) firstDay = 6;
  else firstDay -= 1;

  for (let i = 0; i < firstDay; i++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell', 'empty');
    calendarDaysEl.appendChild(cell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell');
    cell.textContent = day;

    const dateKey = formatDateKey(currentYear, currentMonth, day);

    // Смены
    if (showArsen && isArsenShift(currentYear, currentMonth, day)) cell.classList.add('arsen-shift');
    if (showAdequate && isAdequateShift(currentYear, currentMonth, day)) cell.classList.add('adequate-shift');

    // Заработок — золото
    if (earningsDates.includes(dateKey)) cell.classList.add('selected');

    // Отпуск — только точка (класс vacation), БЕЗ изменения border/фона
    if (vacationDates.includes(dateKey)) cell.classList.add('vacation');

    // Штраф — НЕ добавляем класс на ячейку! Только в списке.

    cell.addEventListener('click', () => handleDayClick(dateKey));
    calendarDaysEl.appendChild(cell);
  }

  const totalCells = firstDay + daysInMonth;
  const remaining = 42 - totalCells;
  for (let i = 1; i <= remaining; i++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell', 'other-month');
    cell.textContent = i;
    calendarDaysEl.appendChild(cell);
  }

  prevBtn.disabled = (currentYear === START_YEAR && currentMonth === START_MONTH);
  nextBtn.disabled = (currentYear === END_YEAR && currentMonth === END_MONTH);
}

function renderEntries() {
  // Заработок — только текущий месяц
  const currentEarnings = filterByCurrentMonth(earningsDates).sort();

  if (currentEarnings.length === 0) {
    earningsListEl.innerHTML = '<div class="empty-state">Пусто</div>';
  } else {
    earningsListEl.innerHTML = '';
    currentEarnings.forEach(dateKey => {
      const item = document.createElement('div');
      item.className = 'entry-item';
      item.innerHTML = `
        <div class="entry-header">
          <span class="entry-date">${formatShortDate(dateKey)}</span>
          <button class="entry-delete" data-key="${dateKey}" data-type="earning">✕</button>
        </div>
        <input type="number" class="entry-input" placeholder="Сумма" value="${earningsData[dateKey] || ''}">
      `;
      earningsListEl.appendChild(item);
    });
  }

  // Штрафы — только текущий месяц
  const currentPenalties = filterByCurrentMonth(penaltyDates).sort();

  if (currentPenalties.length === 0) {
    penaltiesListEl.innerHTML = '<div class="empty-state">Пусто</div>';
  } else {
    penaltiesListEl.innerHTML = '';
    currentPenalties.forEach(dateKey => {
      const item = document.createElement('div');
      item.className = 'entry-item';
      item.innerHTML = `
        <div class="entry-header">
          <span class="entry-date">${formatShortDate(dateKey)}</span>
          <button class="entry-delete" data-key="${dateKey}" data-type="penalty">✕</button>
        </div>
        <input type="number" class="entry-input" placeholder="Сумма" value="${penaltyData[dateKey] || ''}">
      `;
      penaltiesListEl.appendChild(item);
    });
  }

  // Обработчики ввода
  earningsListEl.querySelectorAll('.entry-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const key = e.target.closest('.entry-item').querySelector('.entry-delete').dataset.key;
      earningsData[key] = parseFloat(e.target.value) || 0;
      saveData();
      updateTotal();
    });
  });

  penaltiesListEl.querySelectorAll('.entry-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const key = e.target.closest('.entry-item').querySelector('.entry-delete').dataset.key;
      penaltyData[key] = parseFloat(e.target.value) || 0;
      saveData();
      updateTotal();
    });
  });

  // Обработчики удаления
  document.querySelectorAll('.entry-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const key = e.target.dataset.key;
      const type = e.target.dataset.type;
      if (type === 'earning') {
        earningsDates = earningsDates.filter(d => d !== key);
        delete earningsData[key];
      } else {
        penaltyDates = penaltyDates.filter(d => d !== key);
        delete penaltyData[key];
      }
      saveData();
      renderCalendar();
      renderEntries();
    });
  });

  updateTotal();
}

// ИТОГО — только за текущий месяц!
function updateTotal() {
  const monthEarnings = filterByCurrentMonth(earningsDates);
  const monthPenalties = filterByCurrentMonth(penaltyDates);

  let totalEarnings = 0;
  monthEarnings.forEach(dk => { totalEarnings += earningsData[dk] || 0; });

  let totalPenalties = 0;
  monthPenalties.forEach(dk => { totalPenalties += penaltyData[dk] || 0; });

  const total = totalEarnings - totalPenalties;

  totalEarningsEl.textContent = `${totalEarnings.toLocaleString('ru-RU')} Br`;
  totalPenaltiesEl.textContent = `−${totalPenalties.toLocaleString('ru-RU')} Br`;
  totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} Br`;
}

function updateLegends() {
  legendArsen.classList.toggle('disabled', !showArsen);
  legendAdequate.classList.toggle('disabled', !showAdequate);
}

function setMode(mode) {
  currentMode = mode;
  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

// --- СОБЫТИЯ ---
prevBtn.addEventListener('click', () => {
  if (currentMonth === 0) { currentMonth = 11; currentYear--; }
  else currentMonth--;
  renderCalendar();
  renderEntries();
});

nextBtn.addEventListener('click', () => {
  if (currentMonth === 11) { currentMonth = 0; currentYear++; }
  else currentMonth++;
  renderCalendar();
  renderEntries();
});

themeToggleBtn.addEventListener('click', () => {
  currentTheme = currentTheme === 'cream' ? 'dark' : 'cream';
  applyTheme();
  saveData();
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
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
applyTheme();
setMode('earnings');
renderCalendar();
renderEntries();
updateLegends();