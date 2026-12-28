# Convo v0.7: the mansion in the palace, and family saving (2026-12-28)

## What Jimmy said
- Yes to saving palaces to the family database with a login.
- No buttons linking to the Math Mansion: "the math mansion should be coming out from my mind palace... note that different users will have their own."

## What was built (version 0.5.0)
- **Math Mansion.** A world in each palace, over a bridge, with a mansion building, six rooms (the maths strands) and 25 topics as objects. Six open their site; the others say they are not built yet. A palace already on a device is offered it once, and Undo takes it away. Rooms are strands, not the mansion map's districts, because the map has one district per topic.
- **Family saving.** Sign in with the family login, say who you are, get your own palace; walk through the others without changing them. The device copy is always saved first. If the two copies differ you choose, and the other is kept.
- **Tables added.** `supabase/001_palaces.sql` was applied to the family database on 2026-12-28 and its rules were tested with rows that were undone. No real sign-in from the page has been tried yet.
- **Honest limit.** One shared login means the database cannot keep family members apart. Only the page does.

## Questions for Jimmy
1. **One login or one each?** Now: one shared login. *Recommendation: keep it for now; move to separate logins only if someone's palace is ever changed by mistake. The database keeps the last 20 versions.*
2. **Practising in someone else's palace.** Now: visiting is look only, so nothing is recorded. *Recommendation: add each visitor's own practice later, once saving has been used for a while; the table already has room for it.*
3. **The old map page's links.** In `mansion/`, the buttons to Coins, Primes and the rest give "page not found" on the web since it moved into this repo. The palace's own links work. *Recommendation: fix it in a small separate change.*
4. **Close-up picture.** On a phone the splat view is a blur when little-me stands right by a memory (it was already so before this change, in test graphics). *Recommendation: tell me whether your iPad shows it too; if so, fix it next.*
