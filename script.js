const calendar = document.getElementById("calendar");
const tooltip = document.getElementById("tooltip");
const monthlyDiv = document.getElementById("monthly");

let chart;
const year = 2026;

/* DATA */
function getData() {
  return JSON.parse(localStorage.getItem("plData")) || {};
}

function saveData(data) {
  localStorage.setItem("plData", JSON.stringify(data));
}

/* SAVE */
function savePL() {
  const date = dateInput.value;
  const value = Number(plInput.value);

  if (!date) return alert("Enter date");

  let data = getData();
  data[date] = value;

  saveData(data);
  renderAll();
}

/* COLOR */
function getColor(val) {
  if (val === 0) return "";

  if (val > 0) {
    if (val < 500) return "g1";
    if (val < 2000) return "g2";
    return "g3";
  }

  if (val < 0) {
    if (val > -500) return "r1";
    if (val > -2000) return "r2";
    return "r3";
  }
}

/* HEATMAP */
function renderHeatmap(data) {
  calendar.innerHTML = "";

  const wrapper = document.createElement("div");
  wrapper.className = "heatmap-wrapper";

  /* WEEKDAY LABELS */
  const weekdays = document.createElement("div");
  weekdays.className = "weekdays";

  ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].forEach(d => {
    const div = document.createElement("div");
    div.innerText = d;
    weekdays.appendChild(div);
  });

  wrapper.appendChild(weekdays);

  const container = document.createElement("div");
  container.className = "heatmap";

  const monthsRow = document.createElement("div");
  monthsRow.className = "months";

  const grid = document.createElement("div");
  grid.className = "grid";

  /* START FROM MONDAY */
  let start = new Date(year, 0, 1);
  let day = start.getDay();
  let diff = (day === 0 ? -6 : 1 - day);
  start.setDate(start.getDate() + diff);

  let end = new Date(year, 11, 31);
  let current = new Date(start);

  let prevMonth = -1;

  while (current <= end) {
    const week = document.createElement("div");
    week.className = "week";

    const label = document.createElement("div");
    label.className = "month-label";

    for (let i = 0; i < 7; i++) {
      const d = new Date(current);
      const dateStr = d.toISOString().split("T")[0];
      const val = data[dateStr] ?? 0;

      const dayBox = document.createElement("div");

      if (d.getFullYear() !== year) {
        dayBox.className = "day fade";
      } else {
        dayBox.className = "day " + getColor(val);
      }

      if (d.getDate() === 1) {
        const m = d.getMonth();

        label.innerText = new Date(year, m)
          .toLocaleString("default", { month: "short" });

        if (prevMonth !== -1) {
          week.classList.add("month-gap");
          label.classList.add("month-gap");
        }

        prevMonth = m;
      }

      dayBox.onmousemove = (e) => {
        tooltip.style.display = "block";
        tooltip.style.left = e.pageX + "px";
        tooltip.style.top = e.pageY + "px";
        tooltip.innerText = `${dateStr} ₹${val}`;
      };

      dayBox.onmouseleave = () => tooltip.style.display = "none";

      dayBox.onclick = () => {
        dateInput.value = dateStr;
        plInput.value = val;
      };

      week.appendChild(dayBox);
      current.setDate(current.getDate() + 1);
    }

    monthsRow.appendChild(label);
    grid.appendChild(week);
  }

  container.appendChild(monthsRow);
  container.appendChild(grid);

  wrapper.appendChild(container);
  calendar.appendChild(wrapper);
}

/* MONTHLY */
function renderMonthly(data) {
  monthlyDiv.innerHTML = "";

  let months = Array(12).fill(0);

  Object.keys(data).forEach(date => {
    let m = new Date(date).getMonth();
    months[m] += data[date];
  });

  months.forEach((val, i) => {
    const box = document.createElement("div");
    box.className = "month-box";

    box.innerText =
      new Date(year, i).toLocaleString("default", { month: "short" }) +
      " : ₹" + val;

    monthlyDiv.appendChild(box);
  });
}

/* STATS */
function renderStats(data) {
  let total = 0, win = 0, loss = 0;

  Object.values(data).forEach(v => {
    total += v;
    if (v > 0) win++;
    if (v < 0) loss++;
  });

  totalPL.innerText = "Total: ₹" + total;

  let rate = win + loss === 0 ? 0 : ((win / (win + loss)) * 100).toFixed(1);
  winRate.innerText = "Win Rate: " + rate + "%";
}

/* CHART */
function renderChart(data) {
  let dates = Object.keys(data).sort();
  let balance = 0;

  let values = dates.map(d => {
    balance += data[d];
    return balance;
  });

  if (chart) chart.destroy();

  chart = new Chart(document.getElementById("chart"), {
    type: "line",
    data: {
      labels: dates,
      datasets: [{
        label: "Equity Curve",
        data: values
      }]
    }
  });
}

/* MAIN */
function renderAll() {
  const data = getData();

  renderHeatmap(data);
  renderMonthly(data);
  renderStats(data);
  renderChart(data);
  updateBalanceUI();

}

renderAll();
/* ================= BALANCE SYSTEM (FIXED) ================= */

// Get base balance (initial capital)
function getBalance() {
  const val = localStorage.getItem("baseBalance");
  return val !== null ? Number(val) : 0;
}

// Set base balance
function setBalance(val) {
  localStorage.setItem("baseBalance", Number(val));
}

// Edit balance (manual input)
function editBalance() {
  let current = getBalance();

  let newVal = prompt("Enter Account Balance:", current);

  if (newVal !== null && newVal !== "") {
    setBalance(Number(newVal));
    updateBalanceUI();
  }
}

// Update UI (base + P&L)
function updateBalanceUI() {
  const balanceEl = document.getElementById("balanceAmount");
  const box = document.querySelector(".balance-box");

  const base = getBalance();
  const data = getData();

  const totalPL = Object.values(data).reduce((sum, v) => sum + Number(v), 0);

  const finalBalance = base + totalPL;

  // Show value
  balanceEl.innerText = finalBalance;

  // Color logic
  box.classList.remove("balance-profit", "balance-loss");

  if (finalBalance > base) {
    box.classList.add("balance-profit");
  } else if (finalBalance < base) {
    box.classList.add("balance-loss");
  }
}

/* UPDATE UI */
function updateBalanceUI() {
  const balanceEl = document.getElementById("balanceAmount");
  const data = getData();

  let totalPL = Object.values(data).reduce((a, b) => a + b, 0);
  let base = getBalance();
  let finalBalance = base + totalPL;

  balanceEl.innerText = finalBalance;

  const box = document.querySelector(".balance-box");

  box.classList.remove("balance-profit", "balance-loss");

  if (finalBalance > base) {
    box.classList.add("balance-profit");
  } else if (finalBalance < base) {
    box.classList.add("balance-loss");
  }
}