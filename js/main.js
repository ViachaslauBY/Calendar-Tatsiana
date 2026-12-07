// --- НАСТРОЙКИ ---
const START_YEAR = 2026;
const START_MONTH = 10; // ноябрь
const END_MONTH = 11;
const END_YEAR = 2040;

const MONTHLY_GOAL = 4000;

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
// ДВА независимых месяца — для календаря и для графиков
const NOW = new Date();
let calendarMonth = NOW.getMonth();
let calendarYear = NOW.getFullYear();
let chartsMonth = NOW.getMonth();
let chartsYear = NOW.getFullYear();

// Если текущий месяц раньше ноября 2026 — начинаем с ноября
if (calendarYear < START_YEAR || (calendarYear === START_YEAR && calendarMonth < START_MONTH)) {
  calendarMonth = START_MONTH;
  calendarYear = START_YEAR;
}
if (chartsYear < START_YEAR || (chartsYear === START_YEAR && chartsMonth < START_MONTH)) {
  chartsMonth = START_MONTH;
  chartsYear = START_YEAR;
}

let currentMode = 'earnings';
let currentTheme = localStorage.getItem('tanya_theme') || 'cream';

let earningsDates = JSON.parse(localStorage.getItem('tanya__earningsDates')) || [];
let earningsData = JSON.parse(localStorage.getItem('tanya__earningsData')) || {};
let penaltyDates = JSON.parse(localStorage.getItem('tanya_penaltyDates')) || [];
let penaltyData = JSON.parse(localStorage.getItem('tanya_penaltyData')) || {};
let vacationDates = JSON.parse(localStorage.getItem('tanya_vacationDates')) || [];
let showArsen = JSON.parse(localStorage.getItem('tanya_showArsen')) || false;
let showAdequate = JSON.parse(localStorage.getItem('tanya_showAdequate')) || false;

// --- DOM ---
const monthYearEl = document.getElementById('monthYear');
const monthYearChartsEl = document.getElementById('monthYearCharts');
const calendarDaysEl = document.getElementById('calendarDays');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const prevBtnCharts = document.getElementById('prevMonthCharts');
const nextBtnCharts = document.getElementById('nextMonthCharts');
const themeToggleBtn = document.getElementById('themeToggle');
const themeToggleChartsBtn = document.getElementById('themeToggleCharts');
const themeIcon = document.querySelector('#themeToggle .theme-icon');
const themeIconCharts = document.querySelector('#themeToggleCharts .theme-icon');

const earningsListEl = document.getElementById('earningsList');
const penaltiesListEl = document.getElementById('penaltiesList');
const totalEarningsEl = document.getElementById('totalEarnings');
const totalPenaltiesEl = document.getElementById('totalPenalties');
const totalAmountEl = document.getElementById('totalAmount');

const legendArsen = document.getElementById('legendArsen');
const legendAdequate = document.getElementById('legendAdequate');
const modeBtns = document.querySelectorAll('.mode-btn');

const statEarningsEl = document.getElementById('statEarnings');
const statPenaltiesEl = document.getElementById('statPenalties');
const statWorkDaysEl = document.getElementById('statWorkDays');
const statVacationDaysEl = document.getElementById('statVacationDays');
const statAvgPerDayEl = document.getElementById('statAvgPerDay');
const goalAmountEl = document.getElementById('goalAmount');
const progressFillEl = document.getElementById('progressFill');
const progressTextEl = document.getElementById('progressText');
const progressRemainingEl = document.getElementById('progressRemaining');

// --- ФУНКЦИИ ---
function saveData() {
  localStorage.setItem('tanya_earningsDates', JSON.stringify(earningsDates));
  localStorage.setItem('tanya_earningsData', JSON.stringify(earningsData));
  localStorage.setItem('tanya_penaltyDates', JSON.stringify(penaltyDates));
  localStorage.setItem('tanya_penaltyData', JSON.stringify(penaltyData));
  localStorage.setItem('tanya_vacationDates', JSON.stringify(vacationDates));
  localStorage.setItem('tanya_showArsen', JSON.stringify(showArsen));
  localStorage.setItem('tanya_showAdequate', JSON.stringify(showAdequate));
  localStorage.setItem('tanya_theme', currentTheme);
}

function applyTheme() {
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    themeIcon.textContent = '☀️';
    themeIconCharts.textContent = '☀️';
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#0a0a0a');
  } else {
    document.body.classList.remove('dark-theme');
    themeIcon.textContent = '🌙';
    themeIconCharts.textContent = '🌙';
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

// Параметрический фильтр — принимает год и месяц
function filterByMonth(arr, year, month) {
  return arr.filter(dk => {
    const [y, m] = dk.split('-').map(Number);
    return y === year && m - 1 === month;
  });
}

function handleDayClick(dateKey) {
  const isEarning = earningsDates.includes(dateKey);
  const isPenalty = penaltyDates.includes(dateKey);
  const isVacation = vacationDates.includes(dateKey);

  if (currentMode === 'earnings') {
    if (isVacation) return;
    if (isEarning) {
      earningsDates = earningsDates.filter(d => d !== dateKey);
      delete earningsData[dateKey];
    } else {
      earningsDates.push(dateKey);
      if (earningsData[dateKey] === undefined) earningsData[dateKey] = 0;
    }
  } else if (currentMode === 'penalties') {
    if (isPenalty) {
      penaltyDates = penaltyDates.filter(d => d !== dateKey);
      delete penaltyData[dateKey];
    } else {
      penaltyDates.push(dateKey);
      if (penaltyData[dateKey] === undefined) penaltyData[dateKey] = 0;
    }
  } else if (currentMode === 'vacation') {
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
  monthYearEl.textContent = `${monthNamesGenitive[calendarMonth]} ${calendarYear} г.`;
  calendarDaysEl.innerHTML = '';

  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  let firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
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

    const dateKey = formatDateKey(calendarYear, calendarMonth, day);

    if (showArsen && isArsenShift(calendarYear, calendarMonth, day)) cell.classList.add('arsen-shift');
    if (showAdequate && isAdequateShift(calendarYear, calendarMonth, day)) cell.classList.add('adequate-shift');
    if (earningsDates.includes(dateKey)) cell.classList.add('selected');
    if (vacationDates.includes(dateKey)) cell.classList.add('vacation');

    cell.addEventListener('click', () => handleDayClick(dateKey));
    calendarDaysEl.appendChild(cell);
  }

  // ВСЕГДА создаём ровно 42 ячейки (6 строк × 7 дней)
  const totalCells = firstDay + daysInMonth;
  const remaining = 42 - totalCells;
  
  for (let i = 1; i <= remaining; i++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell', 'other-month');
    cell.textContent = i;
    calendarDaysEl.appendChild(cell);
  }
  
  // Если осталось меньше 42 — добавляем пустые ячейки
  const currentTotal = calendarDaysEl.children.length;
  if (currentTotal < 42) {
    for (let i = currentTotal; i < 42; i++) {
      const cell = document.createElement('div');
      cell.classList.add('day-cell', 'empty');
      calendarDaysEl.appendChild(cell);
    }
  }
  prevBtn.disabled = (calendarYear === START_YEAR && calendarMonth === START_MONTH);
  nextBtn.disabled = (calendarYear === END_YEAR && calendarMonth === END_MONTH);
}

function renderEntries() {
  const currentEarnings = filterByMonth(earningsDates, calendarYear, calendarMonth).sort();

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

  const currentPenalties = filterByMonth(penaltyDates, calendarYear, calendarMonth).sort();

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

function updateTotal() {
  const monthEarnings = filterByMonth(earningsDates, calendarYear, calendarMonth);
  const monthPenalties = filterByMonth(penaltyDates, calendarYear, calendarMonth);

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

// --- ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ ---
function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
  
  document.querySelectorAll('.switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.screen === screenId);
  });

  if (screenId === 'screenCharts') {
    renderCharts();
  }
}

document.querySelectorAll('.switch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('active')) {
      switchScreen(btn.dataset.screen);
    }
  });
});

// --- РЕНДЕР ГРАФИКОВ (использует chartsMonth/chartsYear) ---
function renderCharts() {
  monthYearChartsEl.textContent = `${monthNamesGenitive[chartsMonth]} ${chartsYear} г.`;

  const monthEarnings = filterByMonth(earningsDates, chartsYear, chartsMonth);
  const monthPenalties = filterByMonth(penaltyDates, chartsYear, chartsMonth);
  const monthVacation = filterByMonth(vacationDates, chartsYear, chartsMonth);

  let totalEarnings = 0;
  monthEarnings.forEach(dk => { totalEarnings += earningsData[dk] || 0; });

  let totalPenalties = 0;
  monthPenalties.forEach(dk => { totalPenalties += penaltyData[dk] || 0; });

  const workDays = monthEarnings.length;
  const vacationDays = monthVacation.length;
  const avgPerDay = workDays > 0 ? Math.round(totalEarnings / workDays) : 0;

  statEarningsEl.textContent = `${totalEarnings.toLocaleString('ru-RU')} Br`;
  statPenaltiesEl.textContent = `${totalPenalties.toLocaleString('ru-RU')} Br`;
  statWorkDaysEl.textContent = `${workDays} ${getShiftsWord(workDays)}`;  // ← смены
  statVacationDaysEl.textContent = `${vacationDays} ${getDaysWord(vacationDays)}`;  // ← дни (без изменений)
  statAvgPerDayEl.textContent = `Средний: ${avgPerDay.toLocaleString('ru-RU')} Br/в смену`;

  // Прогресс-бар (с учётом штрафов)
  const netEarnings = totalEarnings - totalPenalties;
  const progress = Math.min((netEarnings / MONTHLY_GOAL) * 100, 100);
  const remaining = Math.max(MONTHLY_GOAL - netEarnings, 0);

  progressFillEl.style.width = `${progress}%`;
  progressFillEl.classList.remove('low', 'mid', 'high', 'done');

  if (netEarnings >= MONTHLY_GOAL) {
    progressFillEl.classList.add('done');
  } else if (progress >= 80) {
    progressFillEl.classList.add('high');
  } else if (progress >= 50) {
    progressFillEl.classList.add('mid');
  } else {
    progressFillEl.classList.add('low');
  }

  progressTextEl.textContent = `${netEarnings.toLocaleString('ru-RU')} / ${MONTHLY_GOAL.toLocaleString('ru-RU')} Br (${Math.round(progress)}%)`;
  progressRemainingEl.textContent = netEarnings >= MONTHLY_GOAL 
    ? '🏆 Цель достигнута!' 
    : `Осталось: ${remaining.toLocaleString('ru-RU')} Br`;

    // Рендерим недельную разбивку и рекорд
  renderWeeklyBreakdown();
  renderMonthRecord();
}

function getDaysWord(n) {
  const lastTwo = n % 100;
  const lastOne = n % 10;
  if (lastTwo >= 11 && lastTwo <= 19) return 'дней';
  if (lastOne === 1) return 'день';
  if (lastOne >= 2 && lastOne <= 4) return 'дня';
  return 'дней';
}

function getShiftsWord(n) {
  const lastTwo = n % 100;
  const lastOne = n % 10;
  if (lastTwo >= 11 && lastTwo <= 19) return 'смен';
  if (lastOne === 1) return 'смена';
  if (lastOne >= 2 && lastOne <= 4) return 'смены';
  return 'смен';
}

// --- ДВЕ НЕЗАВИСИМЫЕ ФУНКЦИИ ЛИСТАНИЯ ---
function changeCalendarMonth(delta) {
  calendarMonth += delta;
  if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
  else if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
  renderCalendar();
  renderEntries();
}

function changeChartsMonth(delta) {
  chartsMonth += delta;
  if (chartsMonth > 11) { chartsMonth = 0; chartsYear++; }
  else if (chartsMonth < 0) { chartsMonth = 11; chartsYear--; }
  renderCharts();
}

// --- СОБЫТИЯ ---
prevBtn.addEventListener('click', () => changeCalendarMonth(-1));
nextBtn.addEventListener('click', () => changeCalendarMonth(1));
prevBtnCharts.addEventListener('click', () => changeChartsMonth(-1));
nextBtnCharts.addEventListener('click', () => changeChartsMonth(1));

themeToggleBtn.addEventListener('click', () => {
  currentTheme = currentTheme === 'cream' ? 'dark' : 'cream';
  applyTheme();
  saveData();
});

themeToggleChartsBtn.addEventListener('click', () => {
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

// --- НОВОЕ: Недельная разбивка ---
function getWeeksInMonth(year, month) {
  const weeks = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  // Находим понедельник недели, в которую попадает первый день месяца
  let currentDay = new Date(firstDay);
  const dayOfWeek = currentDay.getDay(); // 0=вс, 1=пн, ..., 6=сб
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  currentDay.setDate(currentDay.getDate() + mondayOffset);
  
  // Генерируем недели
  while (currentDay <= lastDay) {
    const weekStart = new Date(currentDay);
    const weekEnd = new Date(currentDay);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    // Определяем реальные границы недели в текущем месяце
    const effectiveStart = weekStart < firstDay ? firstDay : weekStart;
    const effectiveEnd = weekEnd > lastDay ? lastDay : weekEnd;
    
    weeks.push({
      start: new Date(effectiveStart),
      end: new Date(effectiveEnd),
      earnings: 0,
      days: 0
    });
    
    currentDay.setDate(currentDay.getDate() + 7);
  }
  
  return weeks;
}

function renderWeeklyBreakdown() {
  const weeks = getWeeksInMonth(chartsYear, chartsMonth);
  const weeklyListEl = document.getElementById('weeklyList');
  
  // Считаем заработок по неделям
  earningsDates.forEach(dateKey => {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (y === chartsYear && m - 1 === chartsMonth) {
      const date = new Date(y, m - 1, d);
      const amount = earningsData[dateKey] || 0;
      
      weeks.forEach(week => {
        if (date >= week.start && date <= week.end) {
          week.earnings += amount;
          week.days++;
        }
      });
    }
  });
  
  // Вычитаем штрафы по неделям
  penaltyDates.forEach(dateKey => {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (y === chartsYear && m - 1 === chartsMonth) {
      const date = new Date(y, m - 1, d);
      const amount = penaltyData[dateKey] || 0;
      
      weeks.forEach(week => {
        if (date >= week.start && date <= week.end) {
          week.earnings -= amount;  // ← просто вычитаем из заработка
        }
      });
    }
  });
  
  // Рендерим список
  weeklyListEl.innerHTML = '';
  weeks.forEach((week, index) => {
    const item = document.createElement('div');
    item.className = 'weekly-item';
    
    const startStr = `${String(week.start.getDate()).padStart(2, '0')}.${String(week.start.getMonth() + 1).padStart(2, '0')}`;
    const endStr = `${String(week.end.getDate()).padStart(2, '0')}.${String(week.end.getMonth() + 1).padStart(2, '0')}`;
    
    item.innerHTML = `
      <span class="weekly-label">Неделя ${index + 1} (${startStr} - ${endStr})</span>
      <span class="weekly-value ${week.earnings === 0 ? 'zero' : ''}">${week.earnings.toLocaleString('ru-RU')} Br</span>
    `;
    
    weeklyListEl.appendChild(item);
  });
}

// --- НОВОЕ: Рекорд месяца ---
function renderMonthRecord() {
  const monthEarnings = filterByMonth(earningsDates, chartsYear, chartsMonth);
  
  const bestShiftEl = document.getElementById('bestShift');
  const worstShiftEl = document.getElementById('worstShift');
  
  if (monthEarnings.length === 0) {
    bestShiftEl.textContent = '—';
    worstShiftEl.textContent = '—';
    return;
  }
  
  let bestDate = null;
  let bestAmount = 0;
  let worstDate = null;
  let worstAmount = Infinity;
  
  monthEarnings.forEach(dateKey => {
    const amount = earningsData[dateKey] || 0;
    
    if (amount > bestAmount) {
      bestAmount = amount;
      bestDate = dateKey;
    }
    
    if (amount < worstAmount) {
      worstAmount = amount;
      worstDate = dateKey;
    }
  });
  
  bestShiftEl.textContent = bestDate ? `${formatShortDate(bestDate)} — ${bestAmount.toLocaleString('ru-RU')} Br` : '—';
  worstShiftEl.textContent = worstDate && worstAmount !== Infinity ? `${formatShortDate(worstDate)} — ${worstAmount.toLocaleString('ru-RU')} Br` : '—';
}

// --- СТАРТ ---
applyTheme();
setMode('earnings');
renderCalendar();
renderEntries();
updateLegends();