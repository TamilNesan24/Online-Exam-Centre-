import React, { useState } from 'react';
import { Calculator, Eraser, StickyNote, X } from 'lucide-react';

interface ExamCalculatorProps {
  onClose: () => void;
}

function evaluateSafeExpression(expr: string): string {
  const tokens = expr.replace(/\s+/g, '').match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) {
    return 'Error';
  }

  let pos = 0;

  const parseExpression = (): number => {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === '/' && right === 0) throw new Error('DIV_ZERO');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parseFactor = (): number => {
    if (tokens[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (tokens[pos] === '(') {
      pos++;
      const val = parseExpression();
      if (tokens[pos] !== ')') throw new Error('PAREN');
      pos++;
      return val;
    }
    const num = Number(tokens[pos++]);
    if (Number.isNaN(num)) throw new Error('NAN');
    return num;
  };

  try {
    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) return 'Error';
    return Number(result.toFixed(8)).toString();
  } catch {
    return 'Error';
  }
}

export const ExamCalculator: React.FC<ExamCalculatorProps> = ({ onClose }) => {
  const [display, setDisplay] = useState('0');

  const append = (val: string) => {
    setDisplay((prev) => (prev === '0' || prev === 'Error' ? val : prev + val));
  };

  const calculate = () => {
    setDisplay((prev) => evaluateSafeExpression(prev));
  };

  const keys = [
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['0', '.', '(', '+'],
  ];

  return (
    <div className="bg-white border border-slate-300 rounded-xl shadow-lg w-72 overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#0F294A] text-white flex items-center justify-between text-xs font-semibold">
        <span className="flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5" />
          Approved Exam Calculator
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-200 hover:text-white cursor-pointer"
          aria-label="Close calculator"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="px-3 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-right font-mono text-lg font-semibold text-slate-900 tabular-nums overflow-x-auto">
          {display}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {keys.flat().map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => append(k)}
              className="py-2 text-sm font-mono font-medium bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 text-slate-900 cursor-pointer"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setDisplay('0')}
            className="py-2 text-xs font-semibold bg-red-50 border border-red-200 rounded-md hover:bg-red-100 text-red-800 cursor-pointer"
          >
            CLR
          </button>
          <button
            type="button"
            onClick={() => append(')')}
            className="py-2 text-sm font-mono font-medium bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 text-slate-900 cursor-pointer"
          >
            )
          </button>
          <button
            type="button"
            onClick={() =>
              setDisplay((prev) => (prev.length > 1 && prev !== 'Error' ? prev.slice(0, -1) : '0'))
            }
            className="py-2 text-xs font-semibold bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            DEL
          </button>
          <button
            type="button"
            onClick={calculate}
            className="py-2 text-sm font-mono font-bold bg-[#0F294A] text-white rounded-md hover:bg-[#163864] cursor-pointer"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExamScratchpadProps {
  value: string;
  onChange: (next: string) => void;
  onClose: () => void;
}

export const ExamScratchpad: React.FC<ExamScratchpadProps> = ({
  value,
  onChange,
  onClose,
}) => {
  return (
    <div className="bg-white border border-slate-300 rounded-xl shadow-lg w-80 overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#0F294A] text-white flex items-center justify-between text-xs font-semibold">
        <span className="flex items-center gap-1.5">
          <StickyNote className="w-3.5 h-3.5" />
          Rough Work Scratchpad
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-slate-200 hover:text-white cursor-pointer"
            title="Clear scratchpad"
            aria-label="Clear scratchpad"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-200 hover:text-white cursor-pointer"
            aria-label="Close scratchpad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-3">
        <textarea
          rows={7}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type intermediate calculations or reasoning notes (cleared upon submission)..."
          className="w-full p-2.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] resize-none"
        />
      </div>
    </div>
  );
};
