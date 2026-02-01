
// Japanese Holiday Logic
// Based on laws as of 2024/2025.
// Equinoxes are calculated roughly or tabulated. For 2026 they are:
// Vernal: March 20
// Autumnal: September 23

class JapaneseHolidays {
    static getHolidays(year) {
        const holidays = [];

        // Fixed Holidays
        // 1.1 New Year
        holidays.push({ date: `${year}-01-01`, name: '元日' });
        // 2.11 Foundation Day
        holidays.push({ date: `${year}-02-11`, name: '建国記念の日' });
        // 2.23 Emperor's Birthday
        holidays.push({ date: `${year}-02-23`, name: '天皇誕生日' });
        // 4.29 Showa Day
        holidays.push({ date: `${year}-04-29`, name: '昭和の日' });
        // 5.3 Constitution Memorial
        holidays.push({ date: `${year}-05-03`, name: '憲法記念日' });
        // 5.4 Greenery Day
        holidays.push({ date: `${year}-05-04`, name: 'みどりの日' });
        // 5.5 Children's Day
        holidays.push({ date: `${year}-05-05`, name: 'こどもの日' });
        // 8.11 Mountain Day
        holidays.push({ date: `${year}-08-11`, name: '山の日' });
        // 11.3 Culture Day
        holidays.push({ date: `${year}-11-03`, name: '文化の日' });
        // 11.23 Labor Thanksgiving
        holidays.push({ date: `${year}-11-23`, name: '勤労感謝の日' });

        // Happy Mondays
        // Coming of Age: 2nd Mon Jan
        holidays.push(this.getNthMonday(year, 0, 2, '成人の日'));
        // Marine Day: 3rd Mon July
        holidays.push(this.getNthMonday(year, 6, 3, '海の日'));
        // Respect for Aged: 3rd Mon Sep
        holidays.push(this.getNthMonday(year, 8, 3, '敬老の日'));
        // Sports Day: 2nd Mon Oct
        holidays.push(this.getNthMonday(year, 9, 2, 'スポーツの日'));

        // Equinoxes (Approximate logic for recent years, or specific for 2026)
        // Vernal Equinox
        const vernalDay = this.getVernalEquinoxDay(year);
        holidays.push({ date: `${year}-03-${String(vernalDay).padStart(2, '0')}`, name: '春分の日' });

        // Autumnal Equinox
        const autumnalDay = this.getAutumnalEquinoxDay(year);
        holidays.push({ date: `${year}-09-${String(autumnalDay).padStart(2, '0')}`, name: '秋分の日' });

        // Substitute Holidays (Furikae Kyujitsu)
        // If a holiday is on Sunday, the next weekday is a holiday.
        // Complex strings like Golden Week need careful handling. 
        // We sort first.
        holidays.sort((a, b) => a.date.localeCompare(b.date));

        const substitutes = [];
        // Map for quick lookup
        const holidayMap = new Set(holidays.map(h => h.date));

        holidays.forEach(h => {
            const d = new Date(h.date);
            if (d.getDay() === 0) { // Sunday
                let nextDate = new Date(d);
                nextDate.setDate(d.getDate() + 1);
                while (holidayMap.has(this.formatDate(nextDate))) {
                    nextDate.setDate(nextDate.getDate() + 1);
                }
                const subDateStr = this.formatDate(nextDate);
                substitutes.push({ date: subDateStr, name: '振替休日' });
                holidayMap.add(subDateStr);
            }
        });

        // Citizens' Holiday (Kokumin no Kyujitsu)
        // If a weekday is sandwiched between two holidays, it becomes a holiday.
        // Check predominantly for September or May.
        // Note: May 4 is now Greenery Day (Holiday), so it bridges May 3 and 5 anyway.
        // Mainly checking September (Respect for Aged and Autumnal).
        const allHolidays = [...holidays, ...substitutes].sort((a, b) => a.date.localeCompare(b.date));

        // Check for sandwich
        const citizensHolidays = [];
        for (let i = 0; i < allHolidays.length - 1; i++) {
            const h1 = new Date(allHolidays[i].date);
            const h2 = new Date(allHolidays[i + 1].date);
            const diffDays = (h2 - h1) / (1000 * 60 * 60 * 24);

            if (diffDays === 2) {
                // There is exactly one day in between
                const middleDate = new Date(h1);
                middleDate.setDate(h1.getDate() + 1);
                if (middleDate.getDay() !== 0) { // Not Sunday (though practically unlikely to be Sunday if sandwiched by holidays usually)
                    const midStr = this.formatDate(middleDate);
                    if (!holidayMap.has(midStr)) {
                        citizensHolidays.push({ date: midStr, name: '国民の休日' });
                        holidayMap.add(midStr);
                    }
                }
            }
        }

        return [...allHolidays, ...citizensHolidays].sort((a, b) => a.date.localeCompare(b.date));
    }

    // Helper: nth Monday of month (month is 0-indexed)
    static getNthMonday(year, month, n, name) {
        const d = new Date(year, month, 1);
        let count = 0;
        while (d.getMonth() === month) {
            if (d.getDay() === 1) {
                count++;
                if (count === n) {
                    return { date: this.formatDate(d), name: name };
                }
            }
            d.setDate(d.getDate() + 1);
        }
        return null; // Should not happen
    }

    // ASTronomical approximation often used for these calculations
    static getVernalEquinoxDay(year) {
        // Valid for 1980-2099
        return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
    }

    static getAutumnalEquinoxDay(year) {
        // Valid for 1980-2099
        return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
    }

    static formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
}

// Calendar Rendering
const state = {
    startYear: new Date().getFullYear(),
    startMonth: new Date().getMonth(), // 0-indexed
    holidays: {}, // Map 'YYYY-MM-DD' -> Holiday Name (Public)
    customHolidays: new Set() // Set 'YYYY-MM-DD'
};

function init() {
    loadCustomHolidays();
    render();
    document.getElementById('prev-year').addEventListener('click', () => changeYear(-1));
    document.getElementById('next-year').addEventListener('click', () => changeYear(1));
}

function loadCustomHolidays() {
    try {
        const stored = localStorage.getItem('customHolidays');
        if (stored) {
            state.customHolidays = new Set(JSON.parse(stored));
        }
    } catch (e) {
        console.error('Failed to load custom holidays', e);
    }
}

function saveCustomHolidays() {
    try {
        localStorage.setItem('customHolidays', JSON.stringify([...state.customHolidays]));
    } catch (e) {
        console.error('Failed to save custom holidays', e);
    }
}

function changeYear(delta) {
    state.startYear += delta;
    render();
}

function toggleCustomHoliday(dateStr, cell) {
    if (state.customHolidays.has(dateStr)) {
        state.customHolidays.delete(dateStr);
        cell.classList.remove('custom-holiday');
    } else {
        state.customHolidays.add(dateStr);
        cell.classList.add('custom-holiday');
    }
    saveCustomHolidays();
}

function render() {
    // Generate Holidays for the period (needs to cover both current and next year if spanned)
    state.holidays = {};
    const yearsToFetch = [state.startYear, state.startYear + 1];
    yearsToFetch.forEach(y => {
        const holidayList = JapaneseHolidays.getHolidays(y);
        holidayList.forEach(h => {
            state.holidays[h.date] = h.name;
        });
    });

    // Update Year Title (Show range if spanning years)
    const endMonthDate = new Date(state.startYear, state.startMonth + 11, 1);
    const endYear = endMonthDate.getFullYear();

    let yearText = `${state.startYear}年${state.startMonth + 1}月 ～ ${endYear}年${endMonthDate.getMonth() + 1}月`;
    document.getElementById('year-title').textContent = yearText;

    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';

    for (let i = 0; i < 12; i++) {
        // Calculate year and month for each card
        const currentMonthData = new Date(state.startYear, state.startMonth + i, 1);
        grid.appendChild(createMonthCard(currentMonthData.getFullYear(), currentMonthData.getMonth()));
    }
}

// Solar Terms Logic (24 Sekki)
class SolarTerms {
    static getTerm(year, month, day) {
        // Approximate constants for 21st century (1900-2099 valid enough logic structure, constants tuned for recent)
        // Month is 1-12 loop here for lookup
        // Terms are pairs per month roughly.
        // Formula: int(C + 0.242194 * (y - 1900) - int((y - 1900) / 4))

        // Constants array for the 24 terms (Starting from Feb Risshun? Or just mapped by month)
        // Let's use a simpler map: Month -> [ {termName, constant1}, {termName, constant2} ] 
        // Note: The specific day varies by year.

        const terms = [
            null, // 0 index dummy
            [{ name: '小寒', C: 5.4055 }, { name: '大寒', C: 20.12 }], // Jan
            [{ name: '立春', C: 3.87 }, { name: '雨水', C: 18.73 }],   // Feb
            [{ name: '啓蟄', C: 5.63 }, { name: '春分', C: 20.646 }],  // Mar (Equinox logic in Holiday class is similar)
            [{ name: '清明', C: 4.81 }, { name: '穀雨', C: 20.1 }],    // Apr
            [{ name: '立夏', C: 5.52 }, { name: '小満', C: 21.04 }],   // May
            [{ name: '芒種', C: 5.67 }, { name: '夏至', C: 21.37 }],   // Jun
            [{ name: '小暑', C: 7.10 }, { name: '大暑', C: 22.83 }],   // Jul
            [{ name: '立秋', C: 7.5 }, { name: '処暑', C: 23.13 }],    // Aug
            [{ name: '白露', C: 7.646 }, { name: '秋分', C: 23.09 }],  // Sep
            [{ name: '寒露', C: 8.31 }, { name: '霜降', C: 23.48 }],   // Oct
            [{ name: '立冬', C: 7.438 }, { name: '小雪', C: 22.36 }],  // Nov
            [{ name: '大雪', C: 7.18 }, { name: '冬至', C: 21.94 }]    // Dec
        ];

        const mTerms = terms[month];
        if (!mTerms) return null;

        for (const t of mTerms) {
            const calculatedDay = Math.floor(t.C + 0.242194 * (year - 1900) - Math.floor((year - 1900) / 4));
            if (calculatedDay === day) {
                return t.name;
            }
        }
        return null;
    }
}

function createMonthCard(year, monthIndex) {
    const jpMonthNames = [
        '1月', '2月', '3月', '4月', '5月', '6月',
        '7月', '8月', '9月', '10月', '11月', '12月'
    ];

    const card = document.createElement('div');
    card.className = 'month-card';

    const title = document.createElement('div');
    title.className = 'month-title';
    let titleText = jpMonthNames[monthIndex];
    if (monthIndex === 0 && year !== state.startYear) {
        titleText += ` (${year}年)`;
    }
    title.textContent = titleText;
    card.appendChild(title);

    const daysGrid = document.createElement('div');
    daysGrid.className = 'days-grid';

    // Headers
    const weekDays = ['日', '月', '火', '水', '木', '金', '土'];
    weekDays.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.textContent = day;
        daysGrid.appendChild(header);
    });

    // Days
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    // Actual days
    for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        cell.className = 'day-cell';

        // Structure: container logic for flex-col allowed in CSS
        const dateNum = document.createElement('span');
        dateNum.className = 'date-number';
        dateNum.textContent = d;
        cell.appendChild(dateNum);

        // Term Check
        // monthIndex is 0-11, getTerm expects 1-12
        const solarTerm = SolarTerms.getTerm(year, monthIndex + 1, d);
        if (solarTerm) {
            const termSpan = document.createElement('span');
            termSpan.className = 'solar-term';
            termSpan.textContent = solarTerm;
            cell.appendChild(termSpan);
            cell.classList.add('has-term'); // helper for styling
            // Add to tooltip (popup)
            cell.title = solarTerm;
        }

        // Apply Grid Column Start for the first day to ensure perfect alignment
        if (d === 1) {
            cell.style.gridColumnStart = startDayOfWeek + 1; // 1-indexed (1=Sun, 7=Sat)
        }

        const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const currentDate = new Date(year, monthIndex, d);
        const dayOfWeek = currentDate.getDay();

        // 1. Check Public Holiday
        if (state.holidays[dateStr]) {
            cell.classList.add('public-holiday'); // renamed class in CSS to distinguish
            // Append to tooltip if it already has one (e.g. from Solar Term)
            cell.title = cell.title ? `${cell.title} / ${state.holidays[dateStr]}` : state.holidays[dateStr];
        }
        // 2. Check Custom Holiday
        if (state.customHolidays.has(dateStr)) {
            cell.classList.add('custom-holiday');
        }

        // 3. Weekends
        if (dayOfWeek === 0) {
            cell.classList.add('sunday');
        } else if (dayOfWeek === 6) {
            cell.classList.add('saturday');
        }

        // 4. Today
        const today = new Date();
        if (year === today.getFullYear() && monthIndex === today.getMonth() && d === today.getDate()) {
            cell.classList.add('today');
            const todayBadge = document.createElement('span');
            todayBadge.className = 'today-badge';
            todayBadge.textContent = '今日';
            cell.appendChild(todayBadge);
        }

        // Interaction
        cell.addEventListener('click', () => {
            toggleCustomHoliday(dateStr, cell);
        });

        daysGrid.appendChild(cell);
    }

    card.appendChild(daysGrid);
    return card;
}

init();
