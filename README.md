# Kasboek

Je persoonlijke overzicht per salarisperiode (24e t/m 23e), met budgetten per categorie en een vergelijking met de vorige periode. Draait als website op Vercel, met je gegevens achter je eigen login zodat telefoon en laptop hetzelfde beeld tonen.

**Stack:** Vite + React (frontend, Vercel) · Supabase (account + database)
**Tijd om op te zetten:** ongeveer 20 minuten, eenmalig.

---

## 1. Supabase klaarzetten

1. Maak op [supabase.com](https://supabase.com) een gratis project aan. Kies als regio **West EU (Ireland)** of **Central EU (Frankfurt)**, dan blijven je gegevens binnen de EU.
2. Ga naar **SQL Editor**, plak de volledige inhoud van `supabase.sql` en klik **Run**. Dat maakt de tabel aan en zet de beveiliging goed: iedere gebruiker kan uitsluitend zijn eigen rij lezen en schrijven.
3. Ga naar **Project Settings → API** en noteer twee waarden:
   - `Project URL`
   - `anon public` key

De `anon public` key mag in de frontend staan. De beveiliging zit niet in die sleutel maar in de policies uit stap 2 — zonder geldige login komt er geen enkele rij mee.

## 2. Lokaal proberen (optioneel)

```bash
npm install
cp .env.example .env.local     # vul je twee waarden in
npm run dev
```

Open `http://localhost:5173`, maak een account en voer een boeking in. Zie je die terug in Supabase onder **Table Editor → kasboeken**, dan werkt de keten.

## 3. Naar Vercel

1. Zet deze map in een Git-repository en push hem naar GitHub.
2. In Vercel: **Add New → Project**, kies de repo. Vercel herkent Vite zelf; framework preset **Vite**, build command `npm run build`, output `dist`.
3. Voeg onder **Settings → Environment Variables** toe, voor Production én Preview:

   | Naam | Waarde |
   |---|---|
   | `VITE_SUPABASE_URL` | je Project URL |
   | `VITE_SUPABASE_ANON_KEY` | je anon public key |

4. Deploy. Wijzig je later een variabele, deploy dan opnieuw — Vite bakt ze in tijdens de build.

**Zonder Vercel CLI kan het ook:** sleep de map naar `vercel.com/new` en vul dezelfde variabelen in.

## 4. Toegang dichtzetten

Zodra je eigen account bestaat, zet je in Supabase onder **Authentication → Sign In / Providers** de optie **Allow new users to sign up** uit. Daarna kan niemand anders zich meer aanmelden op jouw adres. Wil je later je partner toegang geven, zet het even aan, laat hem een account maken en zet het weer uit. Ieder account heeft zijn eigen kasboek; ze zien elkaars cijfers niet.

Wil je liever niet elke keer een bevestigingsmail: onder **Authentication → Sign In / Providers → Email** kun je **Confirm email** uitzetten voordat je je account maakt.

## 5. Op je beginscherm

- **iPhone (Safari):** open je Vercel-URL → deelknop → *Zet op beginscherm*.
- **Android (Chrome):** open de URL → menu → *App installeren*.

Je krijgt een eigen icoon en de app opent zonder browserbalk. Je blijft ingelogd, dus je opent hem gewoon en je cijfers staan er.

---

## Hoe de synchronisatie werkt

Je hele kasboek staat als één JSON-document in de rij die bij jouw account hoort.

- **Opslaan** gebeurt automatisch, 0,6 seconde nadat je iets wijzigt. Linksboven zie je de status.
- **Ophalen** gebeurt bij het openen van de app en telkens wanneer je hem weer naar voren haalt of terugkomt online. Heeft je telefoon iets opgeslagen, dan ziet je laptop dat zodra je erin klikt.
- **Offline** blijft de app werken op een kopie in de browser. Zodra er weer verbinding is, gaat je wijziging alsnog naar je account.

Eén ding om te weten: bewerk je *tegelijk* op twee apparaten, dan wint de laatste opslag. Voor één persoon met een telefoon en een laptop levert dat in de praktijk geen problemen op, maar houd het in je achterhoofd.

## Onderhoud

- **Back-up:** onder *Budget & categorieën → Je gegevens* haal je een JSON-back-up of een CSV van al je boekingen op.
- **Kosten:** het gratis niveau van Supabase en Vercel is ruim voldoende. Supabase pauzeert gratis projecten na een week zonder activiteit; open je de app dagelijks, dan gebeurt dat niet.
- **Aanpassen:** de hele app zit in `src/Kasboek.jsx`. Categorieën, kleuren en standaardbudgetten staan bovenin in `STD_CATS`.

## Bestanden

```
index.html            pagina-omhulsel, fonts, PWA-verwijzingen
supabase.sql          tabel + beveiligingsregels, één keer uitvoeren
src/main.jsx          startpunt
src/App.jsx           sessie, ophalen en opslaan, offline-kopie
src/Inloggen.jsx      inlogscherm
src/Kasboek.jsx       de app zelf
src/index.css         Tailwind + basisopmaak
public/               icoon en manifest voor je beginscherm
```
