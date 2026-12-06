
/* =========================================
   GS CALCULATOR V5.0
   MAIN JAVASCRIPT
========================================= */

const display = document.getElementById("display");
const previousExpression = document.getElementById("previousExpression");
const statusMessage = document.getElementById("statusMessage");

const degBtn = document.getElementById("degBtn");
const radBtn = document.getElementById("radBtn");

const themeBtn = document.getElementById("themeBtn");
const historyBtn = document.getElementById("historyBtn");
const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let angleMode = "DEG";
let memory = Number(localStorage.getItem("gs_memory")) || 0;
let calculationHistory = loadHistory();
let justCalculated = false;


/* =========================================
   STORAGE
========================================= */

function loadHistory() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("gs_history") || "[]"
        );

        return Array.isArray(saved) ? saved.slice(0, 50) : [];
    } catch {
        return [];
    }
}

function saveHistory() {
    localStorage.setItem(
        "gs_history",
        JSON.stringify(calculationHistory)
    );
}


/* =========================================
   DISPLAY
========================================= */

function updateDisplay(value) {
    display.value = value || "0";
}

function setStatus(message) {
    statusMessage.textContent = message;
}

function insertValue(value) {
    if (justCalculated && /[0-9.πa-z]/i.test(value)) {
        updateDisplay("");
        previousExpression.textContent = "";
    }

    justCalculated = false;

    if (display.value === "0" && /[0-9.πa-z]/i.test(value)) {
        updateDisplay(value);
    } else {
        updateDisplay(display.value + value);
    }

    setStatus("Ready");
}

function clearDisplay() {
    updateDisplay("0");
    previousExpression.textContent = "";
    setStatus("Ready");
    justCalculated = false;
}

function deleteLast() {
    if (justCalculated) {
        clearDisplay();
        return;
    }

    updateDisplay(display.value.slice(0, -1) || "0");
}


/* =========================================
   SAFE EXPRESSION CHECK
========================================= */

function calculateExpression(expression) {
    if (typeof math === "undefined") {
        throw new Error("Math library is not loaded");
    }

    let exp = expression
        .replace(/π/g, "pi")
        .replace(/×/g, "*")
        .replace(/÷/g, "/");

    // Allow only calculator characters.
    if (!/^[0-9+\-*/^().,!%\sA-Za-z]*$/.test(exp)) {
        throw new Error("Invalid characters");
    }

    // Allow only known mathematical names.
    const names = exp.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
    const allowedNames = [
        "sin", "cos", "tan",
        "sqrt", "log", "ln",
        "pi", "e"
    ];

    for (const name of names) {
        if (!allowedNames.includes(name)) {
            throw new Error("Unknown function");
        }
    }

    // Convert number percentages into decimal values.
    exp = exp.replace(
        /(\d+(?:\.\d+)?)%/g,
        "($1/100)"
    );

    // Scientific functions.
    const scope = {
        sin: value => angleMode === "DEG"
            ? Math.sin(value * Math.PI / 180)
            : Math.sin(value),

        cos: value => angleMode === "DEG"
            ? Math.cos(value * Math.PI / 180)
            : Math.cos(value),

        tan: value => angleMode === "DEG"
            ? Math.tan(value * Math.PI / 180)
            : Math.tan(value),

        sqrt: Math.sqrt,
        log: Math.log10,
        ln: Math.log
    };

    const result = math.evaluate(exp, scope);

    if (typeof result !== "number" || !Number.isFinite(result)) {
        throw new Error("Invalid calculation");
    }

    return Number(result.toPrecision(12));
}


/* =========================================
   CALCULATE
========================================= */

function calculate() {
    const expression = display.value.trim();

    if (!expression || expression === "0") {
        return;
    }

    try {
        const result = calculateExpression(expression);

        previousExpression.textContent = expression + " =";
        updateDisplay(String(result));

        calculationHistory.unshift({
            expression: expression,
            result: String(result),
            date: new Date().toLocaleString()
        });

        calculationHistory = calculationHistory.slice(0, 50);

        saveHistory();
        renderHistory();

        setStatus("Calculation successful");
        justCalculated = true;

    } catch (error) {
        setStatus("Invalid expression");
        console.warn("Calculator error:", error.message);
    }
}


/* =========================================
   ANGLE MODE
========================================= */

function setAngleMode(mode) {
    angleMode = mode;

    degBtn.classList.toggle("active", mode === "DEG");
    radBtn.classList.toggle("active", mode === "RAD");

    setStatus("Angle mode: " + mode);
}

degBtn.addEventListener("click", () => setAngleMode("DEG"));
radBtn.addEventListener("click", () => setAngleMode("RAD"));


/* =========================================
   MEMORY FUNCTIONS
========================================= */

function getCurrentValue() {
    try {
        return calculateExpression(display.value);
    } catch {
        return 0;
    }
}

function memoryAction(action) {
    const value = getCurrentValue();

    switch (action) {
        case "memory-clear":
            memory = 0;
            break;

        case "memory-recall":
            updateDisplay(String(memory));
            justCalculated = false;
            break;

        case "memory-add":
            memory += value;
            break;

        case "memory-subtract":
            memory -= value;
            break;

        case "memory-save":
            memory = value;
            break;
    }

    localStorage.setItem("gs_memory", String(memory));

    if (action !== "memory-recall") {
        setStatus("Memory updated");
    }
}


/* =========================================
   HISTORY
========================================= */

function renderHistory() {
    historyList.replaceChildren();

    if (calculationHistory.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-history";
        empty.textContent = "No calculations yet.";
        historyList.appendChild(empty);
        return;
    }

    calculationHistory.forEach(item => {
        const row = document.createElement("div");
        row.className = "history-item";

        const expression = document.createElement("p");
        expression.textContent = item.expression;

        const result = document.createElement("strong");
        result.textContent = "= " + item.result;

        const date = document.createElement("small");
        date.textContent = item.date || "";

        row.append(expression, result, date);

        row.addEventListener("click", () => {
            updateDisplay(item.expression);
            justCalculated = false;
            setStatus("History selected");
        });

        historyList.appendChild(row);
    });
}

historyBtn.addEventListener("click", () => {
    historyPanel.classList.toggle("hidden");
    renderHistory();
});

clearHistoryBtn.addEventListener("click", () => {
    calculationHistory = [];
    saveHistory();
    renderHistory();
    setStatus("History cleared");
});


/* =========================================
   THEME
========================================= */

function loadTheme() {
    const savedTheme = localStorage.getItem("gs_theme");

    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        themeBtn.textContent = "☾";
    }
}

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    const isLight = document.body.classList.contains("light-theme");

    localStorage.setItem(
        "gs_theme",
        isLight ? "light" : "dark"
    );

    themeBtn.textContent = isLight ? "☾" : "☀";
});


/* =========================================
   BUTTON EVENTS
========================================= */

document.querySelectorAll(".calc-btn").forEach(button => {
    button.addEventListener("click", () => {
        const action = button.dataset.action;
        const value = button.dataset.value;

        if (action === "clear") {
            clearDisplay();
        } else if (action === "delete") {
            deleteLast();
        } else if (action === "calculate") {
            calculate();
        } else if (value !== undefined) {
            insertValue(value);
        }
    });
});

document.querySelectorAll(".memory-btn").forEach(button => {
    button.addEventListener("click", () => {
        memoryAction(button.dataset.action);
    });
});


/* =========================================
   KEYBOARD SUPPORT
========================================= */

document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
    }

    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        insertValue(key);
    } else if (["+", "-", "*", "/", "^", "(", ")", "%", "!"].includes(key)) {
        insertValue(key);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
    } else if (key === "Backspace") {
        deleteLast();
    } else if (key === "Escape") {
        clearDisplay();
    }
});


/* =========================================
   START APPLICATION
========================================= */

loadTheme();
renderHistory();
setAngleMode("DEG");
updateDisplay("0");

console.log("GS CALCULATOR V5.0 Ready!");
