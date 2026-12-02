const STORAGE_KEY = 'calendario-2x2-config';
const monthTitle = document.querySelector('#month-title');
const daysContainer = document.querySelector('#calendar-days');
const searchForm = document.querySelector('#search-form');
const searchDateInput = document.querySelector('#search-date');

const today = new Date();
let visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);

function dateToInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function loadConfig() {
  try {
    const savedConfig = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (savedConfig?.anchorDate && ['libre', 'turno'].includes(savedConfig.anchorType)) {
      return savedConfig;
    }
  } catch (error) {
    // Si el almacenamiento no está disponible, se usan los valores iniciales.
  }

  return { anchorDate: dateToInputValue(today), anchorType: 'libre' };
}

let config = loadConfig();
let selectedDateValue = null;
searchDateInput.value = dateToInputValue(today);

function parseLocalDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dayDifference(firstDate, secondDate) {
  const firstUtc = Date.UTC(firstDate.getFullYear(), firstDate.getMonth(), firstDate.getDate());
  const secondUtc = Date.UTC(secondDate.getFullYear(), secondDate.getMonth(), secondDate.getDate());
  return Math.round((firstUtc - secondUtc) / 86_400_000);
}

function getDayType(date) {
  const daysFromAnchor = dayDifference(date, parseLocalDate(config.anchorDate));
  const cyclePosition = ((daysFromAnchor % 4) + 4) % 4;
  const anchorIsWork = config.anchorType === 'turno';
  const isWorkDay = anchorIsWork ? cyclePosition < 2 : cyclePosition >= 2;
  return isWorkDay ? 'turno' : 'libre';
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const numberOfDays = new Date(year, month + 1, 0).getDate();

  monthTitle.textContent = new Intl.DateTimeFormat('es', {
    month: 'long',
    year: 'numeric',
  }).format(visibleMonth);

  daysContainer.replaceChildren();

  for (let blank = 0; blank < firstWeekday; blank += 1) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'day-cell empty';
    emptyCell.setAttribute('aria-hidden', 'true');
    daysContainer.append(emptyCell);
  }

  for (let day = 1; day <= numberOfDays; day += 1) {
    const date = new Date(year, month, day);
    const dayType = getDayType(date);
    const isToday = dateToInputValue(date) === dateToInputValue(today);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `day-cell ${dayType}${isToday ? ' is-today' : ''}`;
    cell.dataset.date = dateToInputValue(date);
    const isSelected = cell.dataset.date === selectedDateValue;
    if (isSelected) {
      cell.classList.add('is-selected');
    }
    cell.setAttribute('aria-pressed', String(isSelected));
    cell.setAttribute('aria-label', `${day} de ${monthTitle.textContent}: ${dayType}${isToday ? ', hoy' : ''}${isSelected ? ', seleccionado' : ''}`);
    cell.addEventListener('click', () => selectDate(cell.dataset.date));

    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = day;

    const status = document.createElement('span');
    status.className = 'day-status';
    status.textContent = dayType === 'turno' ? 'Turno' : 'Libre';

    cell.append(number, status);
    daysContainer.append(cell);
  }
}

document.querySelector('#previous-month').addEventListener('click', () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});

document.querySelector('#next-month').addEventListener('click', () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});

document.querySelector('#go-to-today').addEventListener('click', () => {
  searchDateInput.value = dateToInputValue(today);
  showSearchDate();
});

function selectDate(value, scrollToDate = false) {
  if (!value) return;
  selectedDateValue = value;
  const selectedDate = parseLocalDate(selectedDateValue);
  visibleMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  searchDateInput.value = selectedDateValue;
  renderCalendar();

  const selectedCell = daysContainer.querySelector(`[data-date="${selectedDateValue}"]`);
  if (selectedCell) {
    selectedCell.focus({ preventScroll: true });
    if (scrollToDate) selectedCell.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function showSearchDate() {
  selectDate(searchDateInput.value, true);
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  showSearchDate();
});

searchDateInput.addEventListener('change', showSearchDate);

renderCalendar();
