(() => {
  const form = document.querySelector('#bath-conditions');
  const day = form.elements.date;
  day.value = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
  day.min = day.value;

  function update() {
    const valid = form.checkValidity();
    const date = day.value;
    const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
    const weekend = [0,6].includes(weekday) || form.elements.holiday.checked;
    const buffer = date >= '2026-12-26' && date <= '2027-01-03';
    const time = form.elements.arrival.value;
    const group = form.elements.group.value;
    for (const row of document.querySelectorAll('#bath-results li')) {
      const kind = row.dataset.bath;
      const yuryo = kind === 'yuryo';
      const ikkyu = kind === 'ikkyu';
      const maintenance = yuryo
        ? date >= '2026-12-01' && date <= '2026-12-03'
        : date >= '2026-12-07' && date <= '2026-12-11';
      const open = yuryo ? '10:00' : ikkyu ? '11:00' : '09:00';
      const last = yuryo || ikkyu ? (weekend ? '20:00' : '19:00') : '22:00';
      let result;
      if (!valid) result = row.dataset.invalid;
      else if (maintenance || (ikkyu && weekday === 4)) result = row.dataset.closed;
      else if (yuryo && group === 'preschool') result = row.dataset.age;
      else if (time < open || time > last) result = row.dataset.hours + ' ' + open + '–' + last;
      else {
        const child = group !== 'adults';
        const highRate = weekend || buffer;
        const extra = child ? (yuryo ? 1000 : 700) : 0;
        const low = yuryo ? (highRate ? 2000 : 1700) : ikkyu ? 1200 : 1450;
        const high = yuryo ? (highRate ? 2200 : 1800) : low;
        const yen = rate => '¥' + (2 * rate + extra).toLocaleString('en-US');
        result = yen(low) + (high !== low ? '–' + yen(high) : '') + ' · ' + row.dataset.last + ' ' + last;
      }
      row.querySelector('span').textContent = result;
    }
  }
  form.hidden = false;
  form.addEventListener('input', update);
  update();
})();
