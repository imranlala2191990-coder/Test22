class Calculator {
    constructor(previousOperandTextElement, currentOperandTextElement) {
        this.previousOperandTextElement = previousOperandTextElement;
        this.currentOperandTextElement = currentOperandTextElement;
        this.history = [];
        this.clear();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.currentChain = [];
    }

    delete() {
        if (this.currentOperand === '0') return;
        if (this.currentOperand === 'Error') {
            this.clear();
            return;
        }
        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') this.currentOperand = '0';
    }

    applyPercentage() {
        if (this.currentOperand === '' || this.currentOperand === 'Error') return;
        const current = parseFloat(this.currentOperand);
        if (isNaN(current)) return;

        if (this.previousOperand !== '') {
            const prev = parseFloat(this.previousOperand);
            if (!isNaN(prev)) {
                if (this.operation === '+' || this.operation === '−' || this.operation === '-') {
                    this.currentOperand = ((prev * current) / 100).toString();
                } else {
                    this.currentOperand = (current / 100).toString();
                }
                this.compute(true); // Automatically calculate the final result
                return;
            }
        }
        this.currentOperand = (current / 100).toString();
    }

    appendNumber(number) {
        if (this.currentOperand === 'Error') this.clear();
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
            return;
        }
        if (number === '.' && this.currentOperand.includes('.')) return;
        this.currentOperand = this.currentOperand.toString() + number.toString();
    }

    chooseOperation(operation) {
        if (this.currentOperand === 'Error') this.clear();

        if (this.currentOperand === '') {
            if (this.currentChain && this.currentChain.length > 0) {
                this.currentChain[this.currentChain.length - 1] = operation;
                this.operation = operation;
            }
            return;
        }

        if (!this.currentChain) this.currentChain = [];
        this.currentChain.push(this.getDisplayNumber(this.currentOperand));
        this.currentChain.push(operation);

        if (this.previousOperand !== '') {
            this.compute(false);
        }

        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '';
    }

    compute(isFinal = true) {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);
        if (isNaN(prev) || isNaN(current)) return;

        switch (this.operation) {
            case '+':
                computation = prev + current;
                break;
            case '−':
            case '-':
                computation = prev - current;
                break;
            case '×':
            case '*':
                computation = prev * current;
                break;
            case '÷':
            case '/':
                if (current === 0) {
                    this.currentOperand = 'Error';
                    this.operation = undefined;
                    this.previousOperand = '';
                    this.currentChain = [];
                    this.updateDisplay();
                    return;
                }
                computation = prev / current;
                break;
            default:
                return;
        }

        // Fix floating point precision
        computation = Math.round(computation * 10000000000) / 10000000000;

        if (isFinal) {
            if (!this.currentChain) this.currentChain = [];
            this.currentChain.push(this.getDisplayNumber(this.currentOperand));
            let expression = this.currentChain.join(' ');
            this.addToHistory(expression, computation);
            this.currentChain = [];
        }

        this.currentOperand = computation.toString();
        this.operation = undefined;
        this.previousOperand = '';
    }

    getDisplayNumber(number) {
        if (number === 'Error') return number;
        if (number === '') return '';
        const stringNumber = number.toString();
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;

        if (isNaN(integerDigits)) {
            integerDisplay = '0';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }

        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        this.currentOperandTextElement.innerText = this.getDisplayNumber(this.currentOperand);
        if (this.operation != null) {
            this.previousOperandTextElement.innerText = `${this.getDisplayNumber(this.previousOperand)} ${this.operation}`;
        } else {
            this.previousOperandTextElement.innerText = '';
        }
        this.renderHistory();
    }

    addToHistory(expression, result) {
        this.history.unshift({ expression, result });
        this.renderHistory();
    }

    renderHistory() {
        const historyBody = document.getElementById('history-body');
        if (!historyBody) return;

        historyBody.innerHTML = '';
        let hasContent = false;

        // Display current long calculation (live check)
        let pendingChain = this.currentChain ? [...this.currentChain] : [];
        if (this.currentOperand !== '' && this.currentOperand !== 'Error') {
            pendingChain.push(this.getDisplayNumber(this.currentOperand));
        }

        if (pendingChain.length > 0) {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.style.border = '1px dashed rgba(56, 189, 248, 0.5)';
            div.innerHTML = `
                <div class="hist-expr" style="color: #38bdf8;">Abhi ki calculation:</div>
                <div class="hist-res" style="font-size: 1.1rem; word-break: break-word; color: white;">${pendingChain.join(' ')}</div>
            `;
            historyBody.appendChild(div);
            hasContent = true;
        }

        // Display past completed calculations
        this.history.forEach(item => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerHTML = `
                <div class="hist-expr">${item.expression} =</div>
                <div class="hist-res">${this.getDisplayNumber(item.result)}</div>
            `;
            // Click to reuse value
            div.addEventListener('click', () => {
                this.currentOperand = item.result.toString();
                this.currentChain = []; // Restart chain if picking history
                this.operation = undefined;
                this.previousOperand = '';
                this.updateDisplay();
                // Close history on mobile when picking a value
                if (window.innerWidth <= 850) {
                    document.getElementById('history-panel').classList.remove('active');
                }
            });
            historyBody.appendChild(div);
            hasContent = true;
        });

        if (!hasContent) {
            historyBody.innerHTML = '<div class="empty-history">No history yet</div>';
        }
    }

    clearHistory() {
        this.history = [];
        this.renderHistory();
    }
}

const previousOperandTextElement = document.getElementById('previous-operand');
const currentOperandTextElement = document.getElementById('current-operand');
const calculator = new Calculator(previousOperandTextElement, currentOperandTextElement);

// Expose functions globally for HTML onclick handles
function clearAll() {
    calculator.clear();
    calculator.updateDisplay();
}

function deleteNumber() {
    calculator.delete();
    calculator.updateDisplay();
}

function applyPercentage() {
    calculator.applyPercentage();
    calculator.updateDisplay();
}

function appendNumber(number) {
    calculator.appendNumber(number);
    calculator.updateDisplay();
}

function chooseOperation(operation) {
    calculator.chooseOperation(operation);
    calculator.updateDisplay();
}

function compute() {
    calculator.compute();
    calculator.updateDisplay();
}

function toggleHistory() {
    document.getElementById('history-panel').classList.toggle('active');
}

function clearHistory() {
    calculator.clearHistory();
}

// Keyboard Support
document.addEventListener('keydown', e => {
    if (/[0-9.]/.test(e.key)) {
        appendNumber(e.key);
    }
    if (e.key === '%') {
        applyPercentage();
    }
    if (['+', '-', '*', '/'].includes(e.key)) {
        let op = e.key;
        if (op === '/') op = '÷';
        if (op === '*') op = '×';
        if (op === '-') op = '−';
        chooseOperation(op);
    }
    if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault(); // Prevents default behavior like form submission
        compute();
    }
    if (e.key === 'Backspace') {
        deleteNumber();
    }
    if (e.key === 'Escape') {
        clearAll();
    }
});
