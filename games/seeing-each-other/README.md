# Seeing Each Other Clearly

A reflection quiz for couples about narcissistic traits. Each partner rates 30 statements about themself, then the same statements about the other. The results compare each person's own view with their partner's view of them. Styled as two daffodils leaning over a pond, whose reflections fill in as each partner answers.

It's a conversation starter, not a diagnosis. The results page says so, and includes a domestic violence hotline note.

## How it works

- **Two ways to play**: one phone, taking turns (answers are hidden at the handoff), or two phones, where each partner finishes alone and they swap a short code. Either partner can see a one-sided report before the other finishes. Names are typed freely on each phone, so if they don't match when a code is pasted ("Kim" vs "Kimberly"), a short step asks which spelling to use, defaulting to each person's own spelling of their own name.
- **What it measures**: six traits (grandiosity, admiration seeking, entitlement, exploitativeness, an empathy gap, fragile self-worth) plus healthy self-esteem. Two "never jealous / never exaggerated" statements act as honesty checks and are only asked about yourself.
- **Scoring**: each statement counts 0–4, some reversed, and traits are averaged to 0–100. Grandiose = grandiosity and admiration; vulnerable = fragile self-worth; the overall index weights entitlement, exploitativeness and empathy gap most.
- **Results**: agreement score, a couple pattern (Steady pair, Spotlight and shadow, Two suns, Uneven balance, Ordinary friction), a grandiose-vs-vulnerable "mirror map", per-trait dumbbell charts, blind spots (gaps of 15+ points) and the statements you disagreed on most. "Preview a sample result" shows a made-up couple.
- **Controls**: tap an answer, or keys 1–5 to answer and arrows to move.

## Tech

- One self-contained `index.html`, no libraries
- Progress is saved in `localStorage`; the swap code is the names and answers, base64-encoded. Nothing is sent anywhere.
- Fonts: Young Serif and Manrope from Google Fonts
