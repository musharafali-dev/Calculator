let currentInput = '';
let shouldResetDisplay = false;
let angleMode = 'DEG';
let memoryValue = 0;
let lastAnswer = 0;
let scientificPanelOpen = false;

const display = document.getElementById('display');
const expressionDisplay = document.getElementById('expression');
const angleModeDisplay = document.getElementById('angleMode');
const memoryIndicator = document.getElementById('memoryIndicator');
const scientificPanel = document.getElementById('scientificPanel');
const scienceToggle = document.getElementById('scienceToggle');

function appendToDisplay(value) {
    if (shouldResetDisplay) {
        currentInput = '';
        shouldResetDisplay = false;
    }

    if (value === '.' && currentInput.includes('.')) return;

    if (value === 'ANS') {
        currentInput = currentInput === '0' ? '' : currentInput;
        currentInput += normalizeResult(lastAnswer);
        updateDisplay();
        return;
    }

    if (value === 'PI' || value === 'E') {
        currentInput = currentInput === '0' ? '' : currentInput;
        currentInput += value;
        updateDisplay();
        return;
    }

    if (value === '0' && currentInput === '0') {
        updateDisplay();
        return;
    }

    if (currentInput === '0' && value !== '.') {
        currentInput = value;
        updateDisplay();
        return;
    }

    if (isOperator(value) && isOperator(currentInput.slice(-1))) {
        currentInput = currentInput.slice(0, -1) + value;
        updateDisplay();
        return;
    }

    if (value === '%') {
        currentInput += '%';
        updateDisplay();
        return;
    }

    currentInput += value;
    updateDisplay();
}

function appendFunction(name) {
    if (shouldResetDisplay) {
        currentInput = '';
        shouldResetDisplay = false;
    }

    const wrappers = {
        sin: 'sin(',
        cos: 'cos(',
        tan: 'tan(',
        asin: 'asin(',
        acos: 'acos(',
        atan: 'atan(',
        log: 'log(',
        ln: 'ln(',
        exp: 'exp(',
        sqrt: 'sqrt(',
        cbrt: 'cbrt(',
        pow2: '^2',
        pow3: '^3',
        inv: '^-1',
        fact: '!'
    };

    currentInput += wrappers[name] || '';
    updateDisplay();
}

function clearAll() {
    currentInput = '';
    shouldResetDisplay = false;
    updateDisplay();
}

function toggleScientificPanel() {
    scientificPanelOpen = !scientificPanelOpen;
    scientificPanel.hidden = !scientificPanelOpen;
    scienceToggle.textContent = scientificPanelOpen ? 'Hide advanced' : 'Advanced';
    scienceToggle.classList.toggle('scientific-toggle-active', scientificPanelOpen);
}

function clearEntry() {
    if (shouldResetDisplay) {
        clearAll();
        return;
    }

    const lastBoundary = Math.max(
        currentInput.lastIndexOf('+'),
        currentInput.lastIndexOf('−'),
        currentInput.lastIndexOf('×'),
        currentInput.lastIndexOf('÷'),
        currentInput.lastIndexOf('*'),
        currentInput.lastIndexOf('/'),
        currentInput.lastIndexOf('^'),
        currentInput.lastIndexOf('(')
    );

    currentInput = lastBoundary === -1 ? '' : currentInput.slice(0, lastBoundary + 1);
    updateDisplay();
}

function isOperator(value) {
    return ['+', '−', '×', '÷', '*', '/', '^'].includes(value);
}

function calculate() {
    const expression = currentInput.trim();
    if (!expression) return;

    const result = evaluateExpression(expression);
    if (result === null || Number.isNaN(result)) {
        currentInput = 'Error';
        shouldResetDisplay = true;
        updateDisplay();
        return;
    }

    lastAnswer = result;
    currentInput = normalizeResult(result);
    shouldResetDisplay = true;
    updateDisplay();
}

function evaluateExpression(expression) {
    try {
        const prepared = prepareExpression(expression);
        const trigInput = (value) => angleMode === 'DEG' ? value * Math.PI / 180 : value;
        const trigOutput = (value) => angleMode === 'DEG' ? value * 180 / Math.PI : value;
        const factorial = (value) => {
            if (!Number.isFinite(value) || value < 0 || Math.floor(value) !== value) return NaN;
            let output = 1;
            for (let index = 2; index <= value; index += 1) {
                output *= index;
            }
            return output;
        };

        const fn = new Function(
            'sin',
            'cos',
            'tan',
            'asin',
            'acos',
            'atan',
            'log',
            'ln',
            'exp',
            'sqrt',
            'cbrt',
            'abs',
            'pow10',
            'factorial',
            'PI',
            'E',
            'ANS',
            `return (${prepared});`
        );

        return fn(
            (value) => Math.sin(trigInput(value)),
            (value) => Math.cos(trigInput(value)),
            (value) => Math.tan(trigInput(value)),
            (value) => trigOutput(Math.asin(value)),
            (value) => trigOutput(Math.acos(value)),
            (value) => trigOutput(Math.atan(value)),
            (value) => Math.log10(value),
            (value) => Math.log(value),
            (value) => Math.exp(value),
            Math.sqrt,
            Math.cbrt || ((value) => Math.sign(value) * Math.pow(Math.abs(value), 1 / 3)),
            Math.abs,
            (value) => Math.pow(10, value),
            factorial,
            Math.PI,
            Math.E,
            Number.parseFloat(String(lastAnswer)) || 0
        );
    } catch (error) {
        return null;
    }
}

function prepareExpression(expression) {
    let normalized = expression
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/−/g, '-')
        .replace(/π/g, 'PI')
        .replace(/\bAns\b/g, 'ANS')
        .replace(/\be\b/g, 'E')
        .replace(/(?<!\*)\^(?!\*)/g, '**')
        .replace(/%/g, '/100');

    normalized = insertImplicitMultiplication(normalized);
    normalized = expandFactorials(normalized);

    return normalized;
}

function insertImplicitMultiplication(expression) {
    return expression
        .replace(/(\d|\)|PI|E|ANS)(?=(\(|PI|E|ANS|sin|cos|tan|asin|acos|atan|log|ln|exp|sqrt|cbrt|abs))/g, '$1*')
        .replace(/(\))(?=(\d|PI|E|ANS|\(|sin|cos|tan|asin|acos|atan|log|ln|exp|sqrt|cbrt|abs))/g, '$1*');
}

function expandFactorials(expression) {
    const factorialPattern = /(\d+(?:\.\d+)?|PI|E|ANS|\([^()]*\))!/;
    let output = expression;

    while (factorialPattern.test(output)) {
        output = output.replace(factorialPattern, 'factorial($1)');
    }

    return output;
}

function normalizeResult(value) {
    if (!Number.isFinite(value)) return 'Error';
    const rounded = Number.parseFloat(value.toFixed(10));
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function toggleAngleMode() {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleModeDisplay.textContent = angleMode;
    updateDisplay();
}

function getCurrentValue() {
    const source = currentInput.trim();
    if (!source) {
        return lastAnswer;
    }

    const result = evaluateExpression(source);
    return Number.isFinite(result) ? result : null;
}

function memoryClear() {
    memoryValue = 0;
    updateDisplay();
}

function memoryRecall() {
    if (shouldResetDisplay || currentInput === '' || currentInput === '0') {
        currentInput = '';
        shouldResetDisplay = false;
    }

    currentInput = currentInput ? `${currentInput}${normalizeResult(memoryValue)}` : normalizeResult(memoryValue);
    updateDisplay();
}

function memoryAdd() {
    const value = getCurrentValue();
    if (value === null) return;

    memoryValue += value;
    updateDisplay();
}

function memorySubtract() {
    const value = getCurrentValue();
    if (value === null) return;

    memoryValue -= value;
    updateDisplay();
}

function deleteLast() {
    if (shouldResetDisplay) {
        currentInput = '';
        shouldResetDisplay = false;
    }

    currentInput = currentInput.slice(0, -1);
    updateDisplay();
}

function updateDisplay() {
    const shown = currentInput || '0';
    display.textContent = shown;
    expressionDisplay.textContent = currentInput && currentInput !== 'Error' ? currentInput : '';
    memoryIndicator.textContent = `M:${normalizeResult(memoryValue)}`;
}

window.appendToDisplay = appendToDisplay;
window.appendFunction = appendFunction;
window.calculate = calculate;
window.clearAll = clearAll;
window.clearEntry = clearEntry;
window.deleteLast = deleteLast;
window.toggleAngleMode = toggleAngleMode;
window.toggleScientificPanel = toggleScientificPanel;
window.memoryClear = memoryClear;
window.memoryRecall = memoryRecall;
window.memoryAdd = memoryAdd;
window.memorySubtract = memorySubtract;

document.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') appendToDisplay(e.key);
    if (e.key === '.') appendToDisplay('.');
    if (e.key === 'Enter' || e.key === '=') calculate();
    if (e.key === 'Backspace') deleteLast();
    if (e.key === 'Escape') clearAll();
    if (e.key === '+') appendToDisplay('+');
    if (e.key === '-') appendToDisplay('−');
    if (e.key === '*') appendToDisplay('*');
    if (e.key === '/') appendToDisplay('/');
    if (e.key === '%') appendToDisplay('%');
    if (e.key === '(') appendToDisplay('(');
    if (e.key === ')') appendToDisplay(')');
});

updateDisplay();