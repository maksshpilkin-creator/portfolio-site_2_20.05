// Illustrative assumptions, shared by both languages.
export function calculateImpact(growth) {
  const averageOrder = 7183;
  const visits = 1247;
  const afterVisits = visits + Math.round(visits * growth / 100);
  const stages = [visits, 586, 67, 29].map((before) => {
    const gain = Math.round(before * growth / 100);
    const after = before + gain;
    return { rate: after / afterVisits, before, after, gain };
  });
  const orders = stages.at(-1).gain;
  return { stages, orders, averageOrder, revenue: orders * averageOrder };
}

export function renderImpact(locale) {
  const section = document.getElementById('impact');
  const slider = section?.querySelector('input');
  if (!slider) return;

  const rows = section.querySelectorAll('tbody tr');
  const numbers = new Intl.NumberFormat(locale, { useGrouping: true });
  const share = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const change = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero', useGrouping: true });
  const currency = new Intl.NumberFormat(locale, {
    style: 'currency', currency: 'RUB', currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0, signDisplay: 'exceptZero',
  });

  function update() {
    const growth = slider.valueAsNumber;
    const { stages, orders, averageOrder, revenue } = calculateImpact(growth);
    const percent = change.format(growth) + '%';
    slider.setAttribute('aria-valuetext', percent);
    slider.style.setProperty('--growth', growth + '%');
    section.querySelector('[data-growth]').textContent = percent;
    section.querySelector('[data-extra-orders]').textContent = change.format(orders);
    section.querySelector('[data-extra-revenue]').textContent = currency.format(revenue);
    section.querySelector('[data-average-order]').textContent = numbers.format(averageOrder) + ' ₽';
    section.querySelector('[data-paid-share]').textContent = share.format(100 * stages[3].after / stages[2].after) + '%';

    rows.forEach((row, index) => {
      const { rate, before, after, gain } = stages[index];
      row.querySelector('small').textContent = share.format(rate * 100) + '%';
      const [start, end, delta] = Array.from(row.querySelectorAll('td'));
      start.textContent = numbers.format(before);
      end.textContent = numbers.format(after);
      delta.textContent = change.format(gain);
    });
  }

  slider.oninput = update;
  update();
  section.querySelector('.impact__control').removeAttribute('hidden');
}
