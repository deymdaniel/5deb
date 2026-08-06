## Context

The `RefillCalculatorWidget` and its container card in `src/pages/Expenses.tsx` previously used transparent white backdrop classes (`bg-white/10`, `text-blue-200`, `text-white`) which clashed with light parent background styling, creating washed-out unreadable text.

## Goals / Non-Goals

**Goals:**
- Redesign `RefillCalculatorWidget` and its wrapper card in `src/pages/Expenses.tsx` to use dark theme styling with crisp, opaque contrast.
- Ensure input boxes have dark backgrounds (`bg-slate-800/90`), border definition (`border-slate-700`), and bold text (`text-white font-bold`).

**Non-Goals:**
- Changing calculation logic or backend expense data schemas.

## Decisions

### Decision 1: Dark Slate & Indigo Gradient Card Palette
- Card container: `bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 text-white p-6 rounded-2xl shadow-xl`
- Widget inner container: `bg-slate-800/60 backdrop-blur-md p-4 rounded-xl border border-slate-700/80`
- Labels: `text-[11px] font-bold text-slate-300 uppercase tracking-wider`
- Inputs: `bg-slate-900/90 border border-slate-700 text-white font-black text-base px-3 py-1.5 rounded-lg focus:ring-2 focus:ring-emerald-500`

## Risks / Trade-offs

- None (pure UI polish change).
