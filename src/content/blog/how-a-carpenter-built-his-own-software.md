I'm a carpenter, not a programmer. In April 2026 I started building CabinetOS, a cut list app for fitted furniture, with Claude doing the typing and me doing the deciding. Seven months later it has nine unit types, paying customers and an extension for SketchUp. Here's how, in the order I'd do it again.

## Start with the maths, not the screens

The whole cut list is a handful of subtractions. A wardrobe 1000 wide, 2100 high and 600 deep, on 18 mm board with a 100 mm plinth:

- sides: 2100 − 100 − 18 − 18 = **1964**
- shelves: 1000 − 18 − 18 − 2 = **962** wide, 600 − 18 − 2 = **580** deep
- two doors: 2100 − 100 − 3 = **1997** high, (1000 − 8) ÷ 2 = **496** wide

I wrote those rules once, in one file, before drawing a single button. Every screen reads that file, so the drawing and the cut list can never disagree.

## One unit, done right, before the next

I started with the wardrobe I build most weeks and checked its cut list against a job I'd already cut. Only then the next unit. Then the cut list table, then the board layouts (parts packed on 2440 × 1220 sheets with the saw blade's width between them), then the PDFs and the Excel file for the cutting company.

## The tools cost almost nothing to start

- **Next.js and TypeScript** for the website and the app, in one place
- **Vercel** to put it online: every change is live in about a minute
- **Supabase** for accounts and saved projects
- **Stripe** for payments
- **three.js** for the 3D view

All of them have a free tier, so it cost next to nothing until people paid for it.

## Let the computer check the sizes

A wrong size costs a board, so I don't check by eye. CabinetOS builds thousands of made-up units and fails if the cut list, the drawings and the board layouts disagree by a single millimetre. That's the part that took the longest, and it's the part I'm proudest of.

## What I'd tell another tradesperson

You don't need to learn to code first. You need to know your trade's rules better than anyone, and be fussy about them. The software follows.

If something on your jobs keeps costing you an evening, [tell me about it](/start). Or try [CabinetOS](https://www.cabinetos.co.uk) on your next job: it has a free plan.

> A carpenter built this. It actually works.
