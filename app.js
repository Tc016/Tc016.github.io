const form = document.querySelector('#dinnerForm');
const dateInput = document.querySelector('#date');
const spicyInput = document.querySelector('#spicy');
const spicyOutput = document.querySelector('#spicyOutput');
const notesInput = document.querySelector('#notes');
const noteCount = document.querySelector('#noteCount');
const responseCount = document.querySelector('#responseCount');
const successDialog = document.querySelector('#successDialog');
const successSummary = document.querySelector('#successSummary');
const closeDialog = document.querySelector('#closeDialog');
const formView = document.querySelector('#formView');
const statsView = document.querySelector('#statsView');
const statTotal = document.querySelector('#statTotal');
const statTopCuisine = document.querySelector('#statTopCuisine');
const statTopBudget = document.querySelector('#statTopBudget');
const cuisineChart = document.querySelector('#cuisineChart');
const recentCount = document.querySelector('#recentCount');
const recentList = document.querySelector('#recentList');

const storageKey = 'dinner-opinions';
const spicyLabels = ['不辣', '微辣', '中辣', '很辣', '越辣越好'];

function todayString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function getResponses() {
  try {
    const responses = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(responses) ? responses : [];
  } catch {
    return [];
  }
}

function updateResponseCount() {
  responseCount.textContent = String(getResponses().length);
}

function countsFor(responses, field) {
  return responses.reduce((counts, response) => {
    const value = response[field];
    if (value) counts[value] = (counts[value] || 0) + 1;
    return counts;
  }, {});
}

function topChoice(counts) {
  const entries = Object.entries(counts);
  return entries.length ? entries.sort((a, b) => b[1] - a[1])[0][0] : '暂无';
}

function renderStats() {
  const responses = getResponses();
  const cuisineCounts = countsFor(responses, 'cuisine');
  const budgetCounts = countsFor(responses, 'budget');
  const cuisines = ['中餐', '火锅', '烧烤', '西餐', '轻食', '都可以'];
  const maxCount = Math.max(1, ...Object.values(cuisineCounts));

  statTotal.textContent = String(responses.length);
  statTopCuisine.textContent = topChoice(cuisineCounts);
  statTopBudget.textContent = topChoice(budgetCounts);
  recentCount.textContent = `${responses.length} 条`;
  cuisineChart.replaceChildren();

  cuisines.forEach((cuisine) => {
    const count = cuisineCounts[cuisine] || 0;
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `<span class="bar-label"></span><span class="bar-track"><span class="bar-fill"></span></span><span class="bar-value"></span>`;
    row.querySelector('.bar-label').textContent = cuisine;
    row.querySelector('.bar-fill').style.width = `${(count / maxCount) * 100}%`;
    row.querySelector('.bar-value').textContent = String(count);
    cuisineChart.append(row);
  });

  recentList.replaceChildren();
  if (!responses.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = '还没有收到意见';
    recentList.append(empty);
    return;
  }

  responses.slice(-8).reverse().forEach((response) => {
    const row = document.createElement('article');
    row.className = 'response-row';
    [response.name, response.cuisine, response.budget, response.spicy].forEach((value, index) => {
      const item = document.createElement(index === 0 ? 'strong' : 'span');
      item.textContent = value || '未填写';
      row.append(item);
    });
    recentList.append(row);
  });
}

function updateView() {
  const showStats = location.hash === '#stats';
  formView.hidden = showStats;
  statsView.hidden = !showStats;
  if (showStats) renderStats();
  window.scrollTo(0, 0);
}

function setInitialDate() {
  const today = todayString();
  dateInput.min = today;
  dateInput.value = today;
}

function setError(fieldName, message) {
  const error = document.querySelector(`[data-error-for="${fieldName}"]`);
  const inputs = form.querySelectorAll(`[name="${fieldName}"]`);
  error.textContent = message;
  inputs.forEach((input) => {
    input.classList.toggle('is-invalid', Boolean(message));
    input.setAttribute('aria-invalid', String(Boolean(message)));
  });
}

function validateForm() {
  const data = new FormData(form);
  const fields = [
    ['name', data.get('name')?.trim() ? '' : '请告诉我们怎么称呼你'],
    ['date', data.get('date') ? '' : '请选择晚餐日期'],
    ['cuisine', data.get('cuisine') ? '' : '请选择一种餐食类型'],
    ['budget', data.get('budget') ? '' : '请选择人均预算']
  ];

  fields.forEach(([name, message]) => setError(name, message));
  return fields.every(([, message]) => !message);
}

form.addEventListener('input', (event) => {
  if (event.target.name && event.target.classList.contains('is-invalid')) {
    setError(event.target.name, '');
  }
});

spicyInput.addEventListener('input', () => {
  spicyOutput.textContent = spicyLabels[Number(spicyInput.value)];
});

notesInput.addEventListener('input', () => {
  noteCount.textContent = String(notesInput.value.length);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!validateForm()) {
    form.querySelector('.is-invalid')?.focus();
    return;
  }

  const data = new FormData(form);
  const response = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: data.get('name').trim(),
    date: data.get('date'),
    cuisine: data.get('cuisine'),
    budget: data.get('budget'),
    spicy: spicyLabels[Number(data.get('spicy'))],
    preferences: data.getAll('preferences'),
    notes: data.get('notes').trim(),
    submittedAt: new Date().toISOString()
  };

  const responses = getResponses();
  responses.push(response);
  localStorage.setItem(storageKey, JSON.stringify(responses));
  updateResponseCount();

  successSummary.textContent = `${response.name}，你选择了${response.cuisine}，人均预算${response.budget}。`;
  successDialog.showModal();
  form.reset();
  setInitialDate();
  spicyOutput.textContent = spicyLabels[1];
  noteCount.textContent = '0';
});

closeDialog.addEventListener('click', () => successDialog.close());
successDialog.addEventListener('click', (event) => {
  if (event.target === successDialog) successDialog.close();
});

setInitialDate();
updateResponseCount();
updateView();
window.addEventListener('hashchange', updateView);
