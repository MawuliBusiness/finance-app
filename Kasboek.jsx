import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  Plus, Trash2, Pencil, ChevronLeft, ChevronRight, Download, RotateCcw,
  Copy, Check, X, ArrowUp, ArrowDown, PiggyBank, AlertTriangle, Wallet,
  Cloud, CloudOff, LogOut,
} from "lucide-react";

/* ---------------------------------------------------------------- tokens */
const C = {
  ink: "#0E1F2E",
  ink2: "#1B3247",
  paper: "#E9ECF0",
  card: "#FFFFFF",
  line: "#D3D9E0",
  line2: "#E7EBEF",
  muted: "#6B7A89",
  pine: "#2F6F5E",
  carmine: "#A8323E",
  amber: "#C08A1E",
};

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli",
  "augustus", "september", "oktober", "november", "december"];
const KORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

const fmt = (n, dec = 2) =>
  new Intl.NumberFormat("nl-NL", {
    style: "currency", currency: "EUR",
    minimumFractionDigits: dec, maximumFractionDigits: dec,
  }).format(isFinite(n) ? n : 0);

const fmt0 = (n) => fmt(n, 0);

const maandKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const schuif = (key, n) => {
  const [j, m] = key.split("-").map(Number);
  return maandKey(new Date(j, m - 1 + n, 1));
};
const alsDatum = (s) => new Date(s + "T00:00:00");
const isoDatum = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const vandaag = () => isoDatum(new Date());
const dagenInMaand = (j, m) => new Date(j, m, 0).getDate();
const dagenTussen = (a, b) => Math.round((b - a) / 86400000);

/* Een periode loopt van de betaaldag t/m de dag vóór de volgende betaaldag.
   De sleutel is de kalendermaand waarin de periode begint. */
const startVan = (key, dag) => {
  const [j, m] = key.split("-").map(Number);
  return new Date(j, m - 1, Math.min(dag, dagenInMaand(j, m)));
};
const eindVan = (key, dag) => {
  const d = startVan(schuif(key, 1), dag);
  d.setDate(d.getDate() - 1);
  return d;
};
const periodeVan = (datumStr, dag) => {
  const d = alsDatum(datumStr);
  const k = maandKey(d);
  return d >= startVan(k, dag) ? k : schuif(k, -1);
};
const periodeLabel = (key, dag) => {
  const s = startVan(key, dag), e = eindVan(key, dag);
  return `${s.getDate()} ${KORT[s.getMonth()]} – ${e.getDate()} ${KORT[e.getMonth()]} ${e.getFullYear()}`;
};
const periodeKort = (key, dag) => {
  const s = startVan(key, dag);
  return `${s.getDate()} ${KORT[s.getMonth()]}`;
};

const parseBedrag = (s) => {
  if (typeof s === "number") return s;
  let t = String(s).trim().replace(/[€\s]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(t);
  return isFinite(n) ? Math.abs(n) : NaN;
};

const uid = () => Math.random().toString(36).slice(2, 10);

/* ------------------------------------------------------------ standaard */
const STD_CATS = [
  { id: "inc-salaris", naam: "Salaris", type: "inkomst", kleur: "#2F6F5E", terugkerend: true },
  { id: "inc-onderneming", naam: "Onderneming", type: "inkomst", kleur: "#4C8B72" },
  { id: "inc-overig", naam: "Overig inkomen", type: "inkomst", kleur: "#82A895" },

  { id: "vaste-lasten", naam: "Vaste lasten", type: "uitgave", kleur: "#22405C", budget: 1200, terugkerend: true },
  { id: "abonnementen", naam: "Abonnementen", type: "uitgave", kleur: "#3D6A8F", budget: 75, terugkerend: true },
  { id: "boodschappen", naam: "Boodschappen", type: "uitgave", kleur: "#6B8E4E", budget: 400 },
  { id: "eten", naam: "Eten buiten de deur", type: "uitgave", kleur: "#C97B2C", budget: 100 },
  { id: "uitgaan", naam: "Uitgaan", type: "uitgave", kleur: "#A8323E", budget: 100 },
  { id: "kleding", naam: "Kleding", type: "uitgave", kleur: "#8E5572", budget: 75 },
  { id: "benzine", naam: "Benzine", type: "uitgave", kleur: "#5C5470", budget: 150 },
  { id: "carwash", naam: "Carwash", type: "uitgave", kleur: "#7D9BB0", budget: 25 },
  { id: "familie", naam: "Familie", type: "uitgave", kleur: "#B08968", budget: 100 },
  { id: "gezondheid", naam: "Gezondheid", type: "uitgave", kleur: "#4F8A8B", budget: 50 },
  { id: "overig", naam: "Overig", type: "uitgave", kleur: "#8A96A3", budget: 50 },
  { id: "sparen", naam: "Spaarrekening", type: "uitgave", soort: "sparen", kleur: "#1F6F4A", budget: 500, terugkerend: true },
];

const LEEG = { categorieen: STD_CATS, boekingen: [], budgetten: {}, instellingen: { betaaldag: 24 } };

/* --------------------------------------------------------------- demo */
function demoData(periode, betaaldag) {
  const b = [];
  const push = (key, offset, catId, bedrag, oms) => {
    const d = startVan(key, betaaldag);
    d.setDate(d.getDate() + offset);
    b.push({ id: uid(), datum: isoDatum(d), catId, bedrag, oms });
  };
  const vast = [
    ["inc-salaris", 3150, "Loon", 0],
    ["sparen", 500, "Automatische overboeking", 1],
    ["vaste-lasten", 1180, "Huur + energie", 7],
    ["abonnementen", 68, "Streaming, telefoon, sport", 8],
  ];
  for (let i = 2; i >= 0; i--) {
    const k = schuif(periode, -i);
    vast.forEach(([c, v, o, off]) => push(k, off, c, v, o));
    const wissel = [
      ["boodschappen", [92, 78, 104, 61, 88], "Supermarkt"],
      ["eten", [24, 38, 19], "Afhalen"],
      ["benzine", [72, 68], "Tanken"],
      ["uitgaan", [45, 62], "Avondje uit"],
      ["kleding", [i === 1 ? 189 : 45], "Kleding"],
      ["carwash", [12], "Wasstraat"],
      ["familie", [i === 0 ? 140 : 35], "Cadeau"],
      ["gezondheid", [28], "Apotheek"],
    ];
    wissel.forEach(([c, arr, o]) =>
      arr.forEach((v, n) => push(k, 2 + n * 5, c, Math.round(v * (1 + (i - 1) * 0.06)), o))
    );
  }
  return { ...LEEG, boekingen: b };
}

/* ------------------------------------------------------------ widgets */
function Kaart({ children, className = "", ...rest }) {
  return (
    <div
      className={`rounded-md ${className}`}
      style={{ background: C.card, border: `1px solid ${C.line}` }}
      {...rest}
    >
      {children}
    </div>
  );
}

function Eyebrow({ children }) {
  return (
    <div className="mono text-xs uppercase tracking-widest" style={{ color: C.muted }}>
      {children}
    </div>
  );
}

function Knop({ children, onClick, variant = "stil", className = "", ...rest }) {
  const stijl =
    variant === "vol"
      ? { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` }
      : variant === "gevaar"
      ? { background: "#fff", color: C.carmine, border: `1px solid ${C.carmine}` }
      : { background: "#fff", color: C.ink, border: `1px solid ${C.line}` };
  return (
    <button
      onClick={onClick}
      className={`k-btn inline-flex items-center justify-center gap-2 rounded px-3 py-2 text-sm font-medium transition ${className}`}
      style={stijl}
      {...rest}
    >
      {children}
    </button>
  );
}

function Veld({ label, children }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="mono text-xs uppercase tracking-wider" style={{ color: C.muted }}>{label}</span>
      {children}
    </label>
  );
}

const inputStijl = {
  background: "#fff",
  border: `1px solid ${C.line}`,
  color: C.ink,
};

/* ================================================================== APP */
export default function Kasboek({ laden, bewaren, gebruiker, onUitloggen }) {
  const [data, setData] = useState(LEEG);
  const [geladen, setGeladen] = useState(false);
  const [opslagFout, setOpslagFout] = useState(null);
  const [status, setStatus] = useState("rust");
  const stempel = useRef(null);
  const eersteKeer = useRef(true);
  const [maand, setMaand] = useState(() => periodeVan(vandaag(), 24));
  const [tab, setTab] = useState("overzicht");
  const [hover, setHover] = useState(null);
  const [melding, setMelding] = useState(null);
  const formRef = useRef(null);

  /* ---- ophalen van je account */
  const haalOp = async (stil) => {
    try {
      const r = await laden();
      if (r && r.data) {
        if (stil && r.stempel && stempel.current && r.stempel === stempel.current) {
          setOpslagFout(null);
          return;
        }
        const d = r.data;
        const samen = { ...LEEG, ...d, instellingen: { ...LEEG.instellingen, ...(d.instellingen || {}) } };
        stempel.current = r.stempel;
        setData(samen);
        if (!stil) setMaand(periodeVan(vandaag(), samen.instellingen.betaaldag));
      }
      setOpslagFout(null);
    } catch (e) {
      setOpslagFout("Je kasboek kon niet worden opgehaald. Controleer je verbinding en ververs de pagina.");
    } finally {
      setGeladen(true);
    }
  };

  useEffect(() => { haalOp(false); }, []);

  /* ---- bijwerken zodra een ander apparaat iets opslaat */
  useEffect(() => {
    if (!geladen) return;
    const kijk = () => { if (document.visibilityState === "visible") haalOp(true); };
    document.addEventListener("visibilitychange", kijk);
    window.addEventListener("online", kijk);
    window.addEventListener("focus", kijk);
    return () => {
      document.removeEventListener("visibilitychange", kijk);
      window.removeEventListener("online", kijk);
      window.removeEventListener("focus", kijk);
    };
  }, [geladen]);

  /* ---- bewaren (debounced) */
  useEffect(() => {
    if (!geladen) return;
    if (eersteKeer.current) { eersteKeer.current = false; return; }
    setStatus("bezig");
    const t = setTimeout(async () => {
      try {
        stempel.current = await bewaren(data);
        setStatus("rust");
        setOpslagFout(null);
      } catch (e) {
        setStatus("fout");
        setOpslagFout("Opslaan op je account lukt nu niet. Je wijzigingen staan wel op dit apparaat en gaan mee zodra je weer verbinding hebt.");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [data, geladen]);

  const toon = (t) => { setMelding(t); setTimeout(() => setMelding(null), 2600); };

  /* ---- afgeleide waarden */
  const betaaldag = (data.instellingen && data.instellingen.betaaldag) || 24;
  const lbl = (k) => periodeLabel(k, betaaldag);
  const cats = data.categorieen;
  const catById = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c])), [cats]);
  const uitgaveCats = useMemo(() => cats.filter((c) => c.type === "uitgave"), [cats]);
  const inkomstCats = useMemo(() => cats.filter((c) => c.type === "inkomst"), [cats]);

  const budgetVoor = (catId, m) =>
    (data.budgetten[m] && data.budgetten[m][catId] != null)
      ? data.budgetten[m][catId]
      : (catById[catId] && catById[catId].budget) || 0;

  const perMaand = useMemo(() => {
    const map = {};
    data.boekingen.forEach((b) => {
      const m = periodeVan(b.datum, betaaldag);
      if (!map[m]) map[m] = {};
      map[m][b.catId] = (map[m][b.catId] || 0) + b.bedrag;
    });
    return map;
  }, [data.boekingen, betaaldag]);

  /* voortgang binnen de lopende periode */
  const pStart = startVan(maand, betaaldag);
  const pEind = eindVan(maand, betaaldag);
  const pDagen = dagenTussen(pStart, pEind) + 1;
  const pNu = alsDatum(vandaag());
  const loopt = pNu >= pStart && pNu <= pEind;
  const dagNr = loopt ? dagenTussen(pStart, pNu) + 1 : null;
  const dagenOver = loopt ? pDagen - dagNr + 1 : null;

  const vorigeMaand = schuif(maand, -1);
  const nu = perMaand[maand] || {};
  const vorig = perMaand[vorigeMaand] || {};

  const inkomsten = inkomstCats.reduce((s, c) => s + (nu[c.id] || 0), 0);
  const uitgavenAlles = uitgaveCats.reduce((s, c) => s + (nu[c.id] || 0), 0);
  const gespaard = uitgaveCats.filter((c) => c.soort === "sparen").reduce((s, c) => s + (nu[c.id] || 0), 0);
  const echteUitgaven = uitgavenAlles - gespaard;
  const over = inkomsten - uitgavenAlles;
  const spaarquote = inkomsten > 0 ? (gespaard / inkomsten) * 100 : 0;

  const totaalBudget = uitgaveCats.reduce((s, c) => s + budgetVoor(c.id, maand), 0);

  const rijen = useMemo(() => {
    return uitgaveCats
      .map((c) => {
        const besteed = nu[c.id] || 0;
        const eerder = vorig[c.id] || 0;
        const budget = budgetVoor(c.id, maand);
        return {
          cat: c, besteed, eerder, budget,
          delta: besteed - eerder,
          rest: budget - besteed,
          pct: budget > 0 ? (besteed / budget) * 100 : besteed > 0 ? 100 : 0,
          aandeel: uitgavenAlles > 0 ? (besteed / uitgavenAlles) * 100 : 0,
        };
      })
      .sort((a, b) => b.besteed - a.besteed);
  }, [uitgaveCats, nu, vorig, data.budgetten, maand, uitgavenAlles]);

  const movers = useMemo(
    () => rijen.filter((r) => Math.abs(r.delta) >= 1 && (r.besteed > 0 || r.eerder > 0))
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5),
    [rijen]
  );

  const trend = useMemo(() => {
    const arr = [];
    for (let i = 5; i >= 0; i--) {
      const m = schuif(maand, -i);
      const d = perMaand[m] || {};
      const inn = inkomstCats.reduce((s, c) => s + (d[c.id] || 0), 0);
      const uit = uitgaveCats.reduce((s, c) => s + (d[c.id] || 0), 0);
      arr.push({ maand: periodeKort(m, betaaldag), key: m, inkomsten: Math.round(inn), uitgaven: Math.round(uit) });
    }
    return arr;
  }, [maand, perMaand, inkomstCats, uitgaveCats]);

  /* ---- euro-balk segmenten */
  const basis = Math.max(inkomsten, uitgavenAlles, 1);
  const segmenten = [
    ...rijen.filter((r) => r.besteed > 0).map((r) => ({
      id: r.cat.id, naam: r.cat.naam, kleur: r.cat.kleur,
      bedrag: r.besteed, sparen: r.cat.soort === "sparen",
      breedte: (r.besteed / basis) * 100,
    })),
    ...(over > 0
      ? [{ id: "__over", naam: "Nog over", kleur: "#C7D0D8", bedrag: over, breedte: (over / basis) * 100, rest: true }]
      : []),
  ];

  /* ---- mutaties */
  const zetData = (fn) => setData((d) => fn(d));

  const voegToe = (boeking) =>
    zetData((d) => ({ ...d, boekingen: [...d.boekingen, boeking] }));
  const werkBij = (boeking) =>
    zetData((d) => ({ ...d, boekingen: d.boekingen.map((b) => (b.id === boeking.id ? boeking : b)) }));
  const verwijder = (id) =>
    zetData((d) => ({ ...d, boekingen: d.boekingen.filter((b) => b.id !== id) }));

  const zetBudget = (catId, waarde, alleenDezeMaand) => {
    if (alleenDezeMaand) {
      zetData((d) => ({
        ...d,
        budgetten: { ...d.budgetten, [maand]: { ...(d.budgetten[maand] || {}), [catId]: waarde } },
      }));
    } else {
      zetData((d) => ({
        ...d,
        categorieen: d.categorieen.map((c) => (c.id === catId ? { ...c, budget: waarde } : c)),
      }));
    }
  };

  const kopieerTerugkerend = () => {
    const bron = data.boekingen.filter(
      (b) => periodeVan(b.datum, betaaldag) === vorigeMaand && catById[b.catId] && catById[b.catId].terugkerend
    );
    if (!bron.length) { toon(`Geen terugkerende boekingen in ${lbl(vorigeMaand)}`); return; }
    const bestaand = new Set(
      data.boekingen.filter((b) => periodeVan(b.datum, betaaldag) === maand).map((b) => `${b.catId}|${b.oms}`)
    );
    const vorigStart = startVan(vorigeMaand, betaaldag);
    const nieuw = bron
      .filter((b) => !bestaand.has(`${b.catId}|${b.oms}`))
      .map((b) => {
        const offset = dagenTussen(vorigStart, alsDatum(b.datum));
        const d = new Date(pStart);
        d.setDate(d.getDate() + Math.min(offset, pDagen - 1));
        return { ...b, id: uid(), datum: isoDatum(d) };
      });
    if (!nieuw.length) { toon("Alles stond er al in"); return; }
    zetData((d) => ({ ...d, boekingen: [...d.boekingen, ...nieuw] }));
    toon(`${nieuw.length} boekingen overgenomen`);
  };

  const exporteerCSV = () => {
    const rows = [["datum", "type", "categorie", "omschrijving", "bedrag"]];
    [...data.boekingen].sort((a, b) => a.datum.localeCompare(b.datum)).forEach((b) => {
      const c = catById[b.catId];
      rows.push([b.datum, c ? c.type : "?", c ? c.naam : "?", b.oms || "", String(b.bedrag).replace(".", ",")]);
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    download("kasboek.csv", "text/csv;charset=utf-8", "\uFEFF" + csv);
  };
  const exporteerJSON = () => download("kasboek-backup.json", "application/json", JSON.stringify(data, null, 2));

  function download(naam, mime, inhoud) {
    const blob = new Blob([inhoud], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = naam;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const importeer = (bestand) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d.categorieen || !d.boekingen) throw new Error();
        setData({ budgetten: {}, ...d });
        toon("Backup ingeladen");
      } catch {
        toon("Dit bestand kon ik niet lezen");
      }
    };
    r.readAsText(bestand);
  };

  /* ------------------------------------------------------------ render */
  if (!geladen) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: C.paper }}>
        <div className="mono text-sm" style={{ color: C.muted }}>Kasboek openen…</div>
      </div>
    );
  }

  const leeg = data.boekingen.length === 0;

  return (
    <div className="fin-root min-h-screen w-full" style={{ background: C.paper, color: C.ink }}>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">

        {/* ---------------------------------------------------------- kop */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="mono flex items-center gap-1.5 text-xs" style={{ color: status === "fout" ? C.carmine : C.muted }}>
            {status === "fout" ? <CloudOff size={14} /> : <Cloud size={14} />}
            {status === "bezig" ? "opslaan…" : status === "fout" ? "nog niet opgeslagen" : "opgeslagen op je account"}
          </div>
          <div className="flex items-center gap-2">
            <span className="mono hidden text-xs sm:inline" style={{ color: C.muted }}>{gebruiker && gebruiker.email}</span>
            <button onClick={onUitloggen} className="k-btn mono inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs"
                    style={{ background: "#fff", color: C.ink, border: `1px solid ${C.line}` }}>
              <LogOut size={13} /> Uitloggen
            </button>
          </div>
        </div>

        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Salarisperiode · {lbl(maand)}</Eyebrow>
            <h1 className="mt-1 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Waar gaat elke euro heen?
            </h1>
          </div>
          <div className="flex items-center gap-1 rounded-md p-1" style={{ background: "#fff", border: `1px solid ${C.line}` }}>
            <button aria-label="Vorige periode" className="k-btn rounded p-2" onClick={() => setMaand(schuif(maand, -1))}>
              <ChevronLeft size={18} />
            </button>
            <div className="mono w-44 text-center text-sm font-medium">{lbl(maand)}</div>
            <button aria-label="Volgende periode" className="k-btn rounded p-2" onClick={() => setMaand(schuif(maand, 1))}>
              <ChevronRight size={18} />
            </button>
          </div>
        </header>

        {/* -------------------------------------------------------- tabs */}
        <div className="mb-5 flex flex-wrap gap-1">
          {[["overzicht", "Overzicht"], ["boekingen", "Boekingen"], ["budget", "Budget & categorieën"]].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className="k-btn rounded px-4 py-2 text-sm font-medium"
              style={
                tab === k
                  ? { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` }
                  : { background: "transparent", color: C.muted, border: `1px solid transparent` }
              }
            >
              {l}
            </button>
          ))}
        </div>

        {opslagFout && (
          <div className="mb-4 flex items-center gap-2 rounded-md px-4 py-3 text-sm"
               style={{ background: "#FDF3F3", border: `1px solid ${C.carmine}`, color: C.carmine }}>
            <AlertTriangle size={16} /> {opslagFout}
          </div>
        )}

        {leeg && (
          <Kaart className="mb-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold">Nog geen boekingen in deze periode</div>
                <div className="text-sm" style={{ color: C.muted }}>
                  Voeg je eerste inkomst of uitgave toe, of vul het kasboek met voorbeelddata om rond te kijken.
                </div>
              </div>
              <Knop onClick={() => setData(demoData(maand, betaaldag))}>Voorbeelddata laden</Knop>
            </div>
          </Kaart>
        )}

        {/* ==================================================== OVERZICHT */}
        {tab === "overzicht" && (
          <div className="flex flex-col gap-5">

            {/* kerncijfers */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi label="Binnengekomen" waarde={fmt0(inkomsten)} kleur={C.pine} />
              <Kpi label="Uitgegeven" waarde={fmt0(echteUitgaven)} kleur={C.ink} sub={`${uitgaveCats.length} categorieën`} />
              <Kpi label="Gespaard" waarde={fmt0(gespaard)} kleur={C.pine}
                   sub={inkomsten > 0 ? `${spaarquote.toFixed(0)}% van je inkomen` : null} icoon={<PiggyBank size={14} />} />
              <Kpi label={over >= 0 ? "Nog over" : "Tekort"} waarde={fmt0(Math.abs(over))}
                   kleur={over >= 0 ? C.pine : C.carmine}
                   sub={loopt
                     ? (over > 0
                         ? `nog ${dagenOver} ${dagenOver === 1 ? "dag" : "dagen"} · ${fmt0(over / dagenOver)} p/d`
                         : `nog ${dagenOver} ${dagenOver === 1 ? "dag" : "dagen"} te gaan`)
                     : `periode van ${pDagen} dagen`} />
            </div>

            {/* ---- de euro-balk */}
            <Kaart className="p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <Eyebrow>De periode in één balk</Eyebrow>
                <div className="mono text-xs" style={{ color: C.muted }}>
                  {loopt ? `dag ${dagNr} van ${pDagen} · ` : ""}basis {fmt0(basis)} · beweeg over een blok
                </div>
              </div>
              {loopt && (
                <div className="mb-3 h-1 w-full overflow-hidden rounded-full" style={{ background: C.line2 }}>
                  <div className="h-full rounded-full" style={{ width: `${(dagNr / pDagen) * 100}%`, background: C.muted }} />
                </div>
              )}

              {segmenten.length === 0 ? (
                <div className="mono py-6 text-center text-sm" style={{ color: C.muted }}>
                  Zodra je boekingen invoert, verschijnt hier de verdeling.
                </div>
              ) : (
                <>
                  <div className="flex h-16 w-full overflow-hidden rounded" style={{ border: `1px solid ${C.line}` }}>
                    {segmenten.map((s) => (
                      <div
                        key={s.id}
                        className="seg relative flex items-center justify-center"
                        style={{
                          width: `${s.breedte}%`,
                          background: s.kleur,
                          opacity: hover && hover !== s.id ? 0.35 : 1,
                          borderRight: `1px solid rgba(255,255,255,.5)`,
                          backgroundImage: s.sparen
                            ? "repeating-linear-gradient(45deg, rgba(255,255,255,.22) 0 6px, transparent 6px 12px)"
                            : "none",
                        }}
                        onMouseEnter={() => setHover(s.id)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => setHover(hover === s.id ? null : s.id)}
                        title={`${s.naam} — ${fmt(s.bedrag)}`}
                      >
                        {s.breedte > 7 && (
                          <span className="mono text-xs font-semibold"
                                style={{ color: s.rest ? C.ink : "#fff" }}>
                            {s.breedte.toFixed(0)}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 min-h-6">
                    {hover ? (
                      (() => {
                        const s = segmenten.find((x) => x.id === hover);
                        if (!s) return null;
                        return (
                          <div className="mono text-sm">
                            <span className="font-semibold">{s.naam}</span>
                            <span style={{ color: C.muted }}> · {fmt(s.bedrag)} · {s.breedte.toFixed(1)}% van {fmt0(basis)}</span>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {segmenten.map((s) => (
                          <div key={s.id} className="flex items-center gap-2">
                            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: s.kleur }} />
                            <span className="text-xs">{s.naam}</span>
                            <span className="mono text-xs tabular-nums" style={{ color: C.muted }}>{fmt0(s.bedrag)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </Kaart>

            {/* ---- categorietabel */}
            <Kaart className="overflow-hidden">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4"
                   style={{ borderBottom: `1px solid ${C.line2}` }}>
                <Eyebrow>Per categorie · budget &amp; verschil met vorige periode</Eyebrow>
                <div className="mono text-xs tabular-nums" style={{ color: C.muted }}>
                  {fmt0(uitgavenAlles)} van {fmt0(totaalBudget)} budget
                </div>
              </div>

              <div className="hidden px-5 py-2 sm:grid sm:grid-cols-12 sm:gap-3"
                   style={{ borderBottom: `1px solid ${C.line2}`, background: "#FAFBFC" }}>
                {[["Categorie", "col-span-4 text-left"], ["Besteed", "col-span-2 text-right"],
                  ["Budget", "col-span-2 text-right"], ["Rest", "col-span-2 text-right"],
                  ["t.o.v. vorige", "col-span-2 text-right"]].map(([l, cls]) => (
                  <div key={l} className={`mono text-xs uppercase tracking-wider ${cls}`} style={{ color: C.muted }}>{l}</div>
                ))}
              </div>

              <div>
                {rijen.map((r) => {
                  const over100 = r.budget > 0 && r.besteed > r.budget;
                  const bijna = r.budget > 0 && !over100 && r.pct >= 85;
                  return (
                    <div key={r.cat.id} className="rij px-5 py-3" style={{ borderBottom: `1px solid ${C.line2}` }}>
                      <div className="grid grid-cols-12 items-center gap-3">
                        <div className="col-span-12 flex items-center gap-2 sm:col-span-4">
                          <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: r.cat.kleur }} />
                          <span className="truncate text-sm font-medium">{r.cat.naam}</span>
                          {r.cat.soort === "sparen" && (
                            <span className="mono rounded px-1.5 py-0.5 text-xs"
                                  style={{ background: "#E8F2EC", color: C.pine }}>sparen</span>
                          )}
                        </div>
                        <div className="col-span-4 text-right sm:col-span-2">
                          <span className="mono text-sm font-semibold tabular-nums">{fmt(r.besteed)}</span>
                        </div>
                        <div className="col-span-4 text-right sm:col-span-2">
                          <span className="mono text-sm tabular-nums" style={{ color: C.muted }}>
                            {r.budget > 0 ? fmt(r.budget) : "—"}
                          </span>
                        </div>
                        <div className="col-span-4 text-right sm:col-span-2">
                          <span className="mono text-sm tabular-nums"
                                style={{ color: r.budget === 0 ? C.muted : r.rest < 0 ? C.carmine : C.pine }}>
                            {r.budget > 0 ? (r.rest < 0 ? `−${fmt(-r.rest)}` : fmt(r.rest)) : "—"}
                          </span>
                        </div>
                        <div className="col-span-12 flex justify-end sm:col-span-2">
                          <Delta waarde={r.delta} />
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: C.line2 }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, r.pct)}%`,
                            background: over100 ? C.carmine : bijna ? C.amber : r.cat.kleur,
                          }}
                        />
                      </div>
                      {over100 && (
                        <div className="mono mt-1 text-xs" style={{ color: C.carmine }}>
                          {(r.pct - 100).toFixed(0)}% over budget
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Kaart>

            {/* ---- movers + trend */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Kaart className="p-5">
                <Eyebrow>Grootste verschuivingen t.o.v. {lbl(vorigeMaand)}</Eyebrow>
                {movers.length === 0 ? (
                  <div className="mono mt-4 text-sm" style={{ color: C.muted }}>
                    Nog geen vergelijking — voer ook {lbl(vorigeMaand)} in.
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    {movers.map((r) => {
                      const pos = r.delta > 0;
                      const pctv = r.eerder > 0 ? (r.delta / r.eerder) * 100 : null;
                      return (
                        <div key={r.cat.id} className="flex items-center gap-3">
                          <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: r.cat.kleur }} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{r.cat.naam}</div>
                            <div className="mono text-xs tabular-nums" style={{ color: C.muted }}>
                              {fmt0(r.eerder)} → {fmt0(r.besteed)}
                            </div>
                          </div>
                          <div className="mono text-right text-sm font-semibold tabular-nums"
                               style={{ color: pos ? C.carmine : C.pine }}>
                            {pos ? "+" : "−"}{fmt(Math.abs(r.delta))}
                            {pctv != null && (
                              <div className="text-xs font-normal" style={{ color: C.muted }}>
                                {pos ? "+" : "−"}{Math.abs(pctv).toFixed(0)}%
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Kaart>

              <Kaart className="p-5">
                <Eyebrow>Zes periodes inkomsten vs. uitgaven</Eyebrow>
                <div className="mt-4 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trend} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke={C.line2} vertical={false} />
                      <XAxis dataKey="maand" tick={{ fontSize: 11, fill: C.muted, fontFamily: "IBM Plex Mono" }}
                             axisLine={{ stroke: C.line }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: C.muted, fontFamily: "IBM Plex Mono" }}
                             axisLine={false} tickLine={false} width={54}
                             tickFormatter={(v) => `€${v >= 1000 ? (v / 1000).toFixed(1) + "k" : v}`} />
                      <Tooltip
                        cursor={{ fill: "rgba(14,31,46,.05)" }}
                        formatter={(v, n) => [fmt0(v), n === "inkomsten" ? "Inkomsten" : "Uitgaven"]}
                        contentStyle={{ border: `1px solid ${C.line}`, borderRadius: 6, fontSize: 12, fontFamily: "IBM Plex Mono" }}
                      />
                      <Bar dataKey="inkomsten" fill={C.pine} radius={[3, 3, 0, 0]} />
                      <Bar dataKey="uitgaven" fill={C.ink2} radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex gap-4">
                  <Legenda kleur={C.pine} label="Inkomsten" />
                  <Legenda kleur={C.ink2} label="Uitgaven (incl. sparen)" />
                </div>
              </Kaart>
            </div>
          </div>
        )}

        {/* ==================================================== BOEKINGEN */}
        {tab === "boekingen" && (
          <Boekingen
            maand={maand} betaaldag={betaaldag} cats={cats} catById={catById}
            boekingen={data.boekingen.filter((b) => periodeVan(b.datum, betaaldag) === maand)}
            onToevoegen={voegToe} onBijwerken={werkBij} onVerwijderen={verwijder}
            onKopieer={kopieerTerugkerend} formRef={formRef}
          />
        )}

        {/* ======================================================= BUDGET */}
        {tab === "budget" && (
          <BudgetBeheer
            maand={maand} betaaldag={betaaldag} data={data} setData={setData} rijen={rijen}
            zetBetaaldag={(d) => {
              setData((x) => ({ ...x, instellingen: { ...x.instellingen, betaaldag: d } }));
              setMaand(periodeVan(vandaag(), d));
            }}
            budgetVoor={budgetVoor} zetBudget={zetBudget}
            inkomsten={inkomsten} totaalBudget={totaalBudget}
            onExportCSV={exporteerCSV} onExportJSON={exporteerJSON} onImport={importeer}
            onReset={() => { if (window.confirm("Alles wissen en opnieuw beginnen?")) setData(LEEG); }}
            toon={toon}
          />
        )}

        <footer className="mono mt-10 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: C.muted }}>
          <span>Opgeslagen op je eigen account — zichtbaar op elk apparaat waarop je inlogt.</span>
          <span>{data.boekingen.length} boekingen totaal</span>
        </footer>
      </div>

      {melding && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md px-4 py-2 text-sm text-white shadow-lg"
             style={{ background: C.ink }}>
          {melding}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ subviews */
function Kpi({ label, waarde, sub, kleur, icoon }) {
  return (
    <Kaart className="p-4">
      <div className="flex items-center gap-1.5">
        {icoon}
        <div className="mono text-xs uppercase tracking-wider" style={{ color: C.muted }}>{label}</div>
      </div>
      <div className="mono mt-1 text-2xl font-semibold tabular-nums" style={{ color: kleur }}>{waarde}</div>
      {sub && <div className="mono mt-0.5 text-xs" style={{ color: C.muted }}>{sub}</div>}
    </Kaart>
  );
}

function Legenda({ kleur, label }) {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-block h-3 w-3 rounded-sm" style={{ background: kleur }} />
      <span className="text-xs" style={{ color: C.muted }}>{label}</span>
    </div>
  );
}

function Delta({ waarde }) {
  if (Math.abs(waarde) < 0.5) {
    return <span className="mono text-xs" style={{ color: C.muted }}>gelijk</span>;
  }
  const pos = waarde > 0;
  return (
    <span className="mono inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium tabular-nums"
          style={{ background: pos ? "#FBF0F1" : "#EDF5F1", color: pos ? C.carmine : C.pine }}>
      {pos ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
      {fmt(Math.abs(waarde), 0)}
    </span>
  );
}

/* ---------------------------------------------------------- boekingen */
function Boekingen({ maand, betaaldag, cats, catById, boekingen, onToevoegen, onBijwerken, onVerwijderen, onKopieer, formRef }) {
  const pStart = startVan(maand, betaaldag);
  const pEind = eindVan(maand, betaaldag);
  const leegForm = { bedrag: "", catId: "", oms: "", datum: isoDatum(pStart) };
  const [form, setForm] = useState(leegForm);
  const [bewerkt, setBewerkt] = useState(null);
  const [fout, setFout] = useState(null);

  useEffect(() => {
    const n = alsDatum(vandaag());
    setForm((f) => ({ ...f, datum: isoDatum(n >= pStart && n <= pEind ? n : pStart) }));
  }, [maand, betaaldag]);

  const opslaan = () => {
    const bedrag = parseBedrag(form.bedrag);
    if (!isFinite(bedrag) || bedrag <= 0) { setFout("Vul een bedrag in, bijvoorbeeld 42,50"); return; }
    if (!form.catId) { setFout("Kies een categorie"); return; }
    setFout(null);
    const b = { id: bewerkt || uid(), bedrag: Math.round(bedrag * 100) / 100, catId: form.catId, oms: form.oms.trim(), datum: form.datum };
    bewerkt ? onBijwerken(b) : onToevoegen(b);
    setBewerkt(null);
    setForm({ ...leegForm, datum: form.datum, catId: form.catId });
  };

  const bewerk = (b) => {
    setBewerkt(b.id);
    setForm({ bedrag: String(b.bedrag).replace(".", ","), catId: b.catId, oms: b.oms || "", datum: b.datum });
    if (formRef.current) formRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const gesorteerd = [...boekingen].sort((a, b) => b.datum.localeCompare(a.datum) || b.id.localeCompare(a.id));
  const totIn = boekingen.filter((b) => catById[b.catId] && catById[b.catId].type === "inkomst").reduce((s, b) => s + b.bedrag, 0);
  const totUit = boekingen.filter((b) => catById[b.catId] && catById[b.catId].type === "uitgave").reduce((s, b) => s + b.bedrag, 0);

  return (
    <div className="flex flex-col gap-5">
      <Kaart className="p-5">
        <div ref={formRef} />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Eyebrow>{bewerkt ? "Boeking bijwerken" : "Nieuwe boeking"}</Eyebrow>
          <Knop onClick={onKopieer}><Copy size={15} /> Neem vaste lasten over uit vorige periode</Knop>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Veld label="Bedrag">
            <input value={form.bedrag} inputMode="decimal" placeholder="42,50"
                   onChange={(e) => setForm({ ...form, bedrag: e.target.value })}
                   onKeyDown={(e) => e.key === "Enter" && opslaan()}
                   className="mono rounded px-3 py-2 text-sm tabular-nums" style={inputStijl} />
          </Veld>
          <Veld label="Categorie">
            <select value={form.catId} onChange={(e) => setForm({ ...form, catId: e.target.value })}
                    className="rounded px-3 py-2 text-sm" style={inputStijl}>
              <option value="">Kies…</option>
              <optgroup label="Uitgaven">
                {cats.filter((c) => c.type === "uitgave").map((c) => <option key={c.id} value={c.id}>{c.naam}</option>)}
              </optgroup>
              <optgroup label="Inkomsten">
                {cats.filter((c) => c.type === "inkomst").map((c) => <option key={c.id} value={c.id}>{c.naam}</option>)}
              </optgroup>
            </select>
          </Veld>
          <Veld label="Omschrijving">
            <input value={form.oms} placeholder="Albert Heijn"
                   onChange={(e) => setForm({ ...form, oms: e.target.value })}
                   onKeyDown={(e) => e.key === "Enter" && opslaan()}
                   className="rounded px-3 py-2 text-sm" style={inputStijl} />
          </Veld>
          <Veld label="Datum">
            <input type="date" value={form.datum}
                   min={isoDatum(pStart)} max={isoDatum(pEind)}
                   onChange={(e) => setForm({ ...form, datum: e.target.value })}
                   className="mono rounded px-3 py-2 text-sm" style={inputStijl} />
          </Veld>
          <div className="flex items-end gap-2">
            <Knop variant="vol" onClick={opslaan} className="flex-1">
              {bewerkt ? <><Check size={16} /> Bijwerken</> : <><Plus size={16} /> Toevoegen</>}
            </Knop>
            {bewerkt && (
              <Knop onClick={() => { setBewerkt(null); setForm(leegForm); }} aria-label="Bewerken annuleren">
                <X size={16} />
              </Knop>
            )}
          </div>
        </div>
        {fout && <div className="mono mt-3 text-xs" style={{ color: C.carmine }}>{fout}</div>}
      </Kaart>

      <Kaart className="overflow-hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4" style={{ borderBottom: `1px solid ${C.line2}` }}>
          <Eyebrow>Boekingen · {periodeLabel(maand, betaaldag)} · {boekingen.length}</Eyebrow>
          <div className="mono text-xs tabular-nums" style={{ color: C.muted }}>
            <span style={{ color: C.pine }}>+{fmt0(totIn)}</span> · <span>−{fmt0(totUit)}</span>
          </div>
        </div>

        {gesorteerd.length === 0 ? (
          <div className="mono px-5 py-10 text-center text-sm" style={{ color: C.muted }}>
            Deze periode is nog leeg. Begin bovenaan met je eerste boeking.
          </div>
        ) : (
          gesorteerd.map((b) => {
            const c = catById[b.catId];
            const inkomst = c && c.type === "inkomst";
            return (
              <div key={b.id} className="rij flex items-center gap-3 px-5 py-3" style={{ borderBottom: `1px solid ${C.line2}` }}>
                <div className="mono w-12 shrink-0 text-xs tabular-nums" style={{ color: C.muted }}>
                  {b.datum.slice(8)}/{b.datum.slice(5, 7)}
                </div>
                <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: c ? c.kleur : C.muted }} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{b.oms || (c ? c.naam : "Onbekend")}</div>
                  <div className="mono text-xs" style={{ color: C.muted }}>{c ? c.naam : "categorie verwijderd"}</div>
                </div>
                <div className="mono shrink-0 text-sm font-semibold tabular-nums"
                     style={{ color: inkomst ? C.pine : C.ink }}>
                  {inkomst ? "+" : "−"}{fmt(b.bedrag)}
                </div>
                <button aria-label="Bewerken" className="k-btn rounded p-1.5" style={{ color: C.muted }} onClick={() => bewerk(b)}>
                  <Pencil size={15} />
                </button>
                <button aria-label="Verwijderen" className="k-btn rounded p-1.5" style={{ color: C.carmine }} onClick={() => onVerwijderen(b.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })
        )}
      </Kaart>
    </div>
  );
}

/* ------------------------------------------------------- budgetbeheer */
function BudgetBeheer({ maand, betaaldag, zetBetaaldag, data, setData, rijen, budgetVoor, zetBudget, inkomsten, totaalBudget, onExportCSV, onExportJSON, onImport, onReset, toon }) {
  const [nieuw, setNieuw] = useState({ naam: "", kleur: "#3D6A8F", budget: "", type: "uitgave" });
  const bestand = useRef(null);

  const voegCatToe = () => {
    if (!nieuw.naam.trim()) return;
    const cat = {
      id: uid(), naam: nieuw.naam.trim(), type: nieuw.type, kleur: nieuw.kleur,
      budget: nieuw.type === "uitgave" ? (parseBedrag(nieuw.budget) || 0) : undefined,
    };
    setData((d) => ({ ...d, categorieen: [...d.categorieen, cat] }));
    setNieuw({ naam: "", kleur: "#3D6A8F", budget: "", type: "uitgave" });
    toon(`${cat.naam} toegevoegd`);
  };

  const verwijderCat = (id) => {
    const gebruikt = data.boekingen.filter((b) => b.catId === id).length;
    const naam = data.categorieen.find((c) => c.id === id).naam;
    if (gebruikt && !window.confirm(`${naam} heeft ${gebruikt} boekingen. Die verhuizen naar Overig. Doorgaan?`)) return;
    setData((d) => ({
      ...d,
      categorieen: d.categorieen.filter((c) => c.id !== id),
      boekingen: d.boekingen.map((b) => (b.catId === id ? { ...b, catId: "overig" } : b)),
    }));
  };

  const speling = inkomsten - totaalBudget;

  return (
    <div className="flex flex-col gap-5">
      <Kaart className="p-5">
        <Eyebrow>Jouw betaaldag</Eyebrow>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm">Elke periode start op de</span>
          <select value={betaaldag} onChange={(e) => zetBetaaldag(Number(e.target.value))}
                  className="mono rounded px-2 py-1.5 text-sm" style={inputStijl}>
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>{d}e</option>
            ))}
          </select>
          <span className="text-sm">van de maand en loopt tot de dag ervoor.</span>
          <span className="mono text-xs" style={{ color: C.muted }}>nu: {periodeLabel(maand, betaaldag)}</span>
        </div>
        <p className="mt-3 text-xs" style={{ color: C.muted }}>
          Alle overzichten, budgetten en vergelijkingen lopen van betaaldag tot betaaldag. Boekingen die je al
          hebt ingevoerd schuiven automatisch mee naar de juiste periode.
        </p>
      </Kaart>

      <Kaart className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Eyebrow>Budgetruimte · {periodeLabel(maand, betaaldag)}</Eyebrow>
            <div className="mono mt-1 text-sm tabular-nums">
              {fmt0(inkomsten)} inkomsten − {fmt0(totaalBudget)} budget ={" "}
              <span className="font-semibold" style={{ color: speling >= 0 ? C.pine : C.carmine }}>
                {speling >= 0 ? fmt0(speling) : `−${fmt0(-speling)}`}
              </span>
            </div>
          </div>
          <div className="max-w-md text-xs" style={{ color: C.muted }}>
            Een standaardbudget geldt voor elke periode. Wil je één keer afwijken (vakantie, feestdagen),
            zet dan de knop om naar 'alleen deze periode'.
          </div>
        </div>
      </Kaart>

      <Kaart className="overflow-hidden">
        <div className="px-5 py-4" style={{ borderBottom: `1px solid ${C.line2}` }}>
          <Eyebrow>Budget per categorie</Eyebrow>
        </div>
        {rijen.map((r) => {
          const perMaandGezet = !!(data.budgetten[maand] && data.budgetten[maand][r.cat.id] != null);
          return (
            <div key={r.cat.id} className="rij grid grid-cols-12 items-center gap-3 px-5 py-3" style={{ borderBottom: `1px solid ${C.line2}` }}>
              <div className="col-span-12 flex items-center gap-2 sm:col-span-5">
                <input type="color" value={r.cat.kleur} aria-label={`Kleur ${r.cat.naam}`}
                       onChange={(e) => setData((d) => ({ ...d, categorieen: d.categorieen.map((c) => c.id === r.cat.id ? { ...c, kleur: e.target.value } : c) }))}
                       className="h-6 w-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" />
                <input value={r.cat.naam}
                       onChange={(e) => setData((d) => ({ ...d, categorieen: d.categorieen.map((c) => c.id === r.cat.id ? { ...c, naam: e.target.value } : c) }))}
                       className="w-full rounded px-2 py-1.5 text-sm font-medium" style={inputStijl} />
              </div>

              <div className="col-span-6 sm:col-span-3">
                <div className="flex items-center gap-2">
                  <span className="mono text-sm" style={{ color: C.muted }}>€</span>
                  <input value={budgetVoor(r.cat.id, maand) || ""} inputMode="decimal" placeholder="0"
                         onChange={(e) => zetBudget(r.cat.id, parseBedrag(e.target.value) || 0, perMaandGezet)}
                         className="mono w-full rounded px-2 py-1.5 text-sm tabular-nums" style={inputStijl} />
                </div>
              </div>

              <div className="col-span-6 sm:col-span-2">
                <button
                  onClick={() => {
                    setData((d) => {
                      const b = { ...(d.budgetten[maand] || {}) };
                      if (perMaandGezet) delete b[r.cat.id];
                      else b[r.cat.id] = r.cat.budget || 0;
                      return { ...d, budgetten: { ...d.budgetten, [maand]: b } };
                    });
                  }}
                  className="k-btn w-full rounded px-2 py-1.5 text-xs"
                  style={perMaandGezet
                    ? { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` }
                    : { background: "#fff", color: C.muted, border: `1px solid ${C.line}` }}
                >
                  {perMaandGezet ? "alleen deze periode" : "elke periode"}
                </button>
              </div>

              <div className="col-span-10 flex items-center gap-2 sm:col-span-1">
                <label className="mono flex items-center gap-1.5 text-xs" style={{ color: C.muted }}>
                  <input type="checkbox" checked={!!r.cat.terugkerend}
                         onChange={(e) => setData((d) => ({ ...d, categorieen: d.categorieen.map((c) => c.id === r.cat.id ? { ...c, terugkerend: e.target.checked } : c) }))} />
                  vast
                </label>
              </div>

              <div className="col-span-2 flex justify-end sm:col-span-1">
                {r.cat.id !== "overig" && (
                  <button aria-label={`${r.cat.naam} verwijderen`} className="k-btn rounded p-1.5"
                          style={{ color: C.carmine }} onClick={() => verwijderCat(r.cat.id)}>
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </Kaart>

      <Kaart className="p-5">
        <Eyebrow>Categorie toevoegen</Eyebrow>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Veld label="Naam">
            <input value={nieuw.naam} placeholder="Bijv. Hobby"
                   onChange={(e) => setNieuw({ ...nieuw, naam: e.target.value })}
                   className="rounded px-3 py-2 text-sm" style={inputStijl} />
          </Veld>
          <Veld label="Soort">
            <select value={nieuw.type} onChange={(e) => setNieuw({ ...nieuw, type: e.target.value })}
                    className="rounded px-3 py-2 text-sm" style={inputStijl}>
              <option value="uitgave">Uitgave</option>
              <option value="inkomst">Inkomst</option>
            </select>
          </Veld>
          <Veld label="Budget per periode">
            <input value={nieuw.budget} inputMode="decimal" placeholder="0"
                   disabled={nieuw.type === "inkomst"}
                   onChange={(e) => setNieuw({ ...nieuw, budget: e.target.value })}
                   className="mono rounded px-3 py-2 text-sm tabular-nums" style={inputStijl} />
          </Veld>
          <Veld label="Kleur">
            <input type="color" value={nieuw.kleur} onChange={(e) => setNieuw({ ...nieuw, kleur: e.target.value })}
                   className="h-10 w-full cursor-pointer rounded" style={inputStijl} />
          </Veld>
          <div className="flex items-end">
            <Knop variant="vol" onClick={voegCatToe} className="w-full"><Plus size={16} /> Toevoegen</Knop>
          </div>
        </div>
      </Kaart>

      <Kaart className="p-5">
        <Eyebrow>Je gegevens</Eyebrow>
        <div className="mt-3 flex flex-wrap gap-2">
          <Knop onClick={onExportCSV}><Download size={15} /> Boekingen als CSV</Knop>
          <Knop onClick={onExportJSON}><Download size={15} /> Back-up (JSON)</Knop>
          <Knop onClick={() => bestand.current && bestand.current.click()}><Wallet size={15} /> Back-up inladen</Knop>
          <input ref={bestand} type="file" accept="application/json" className="hidden"
                 onChange={(e) => e.target.files[0] && onImport(e.target.files[0])} />
          <Knop variant="gevaar" onClick={onReset}><RotateCcw size={15} /> Alles wissen</Knop>
        </div>
        <p className="mt-3 text-xs" style={{ color: C.muted }}>
          Alles wordt automatisch bewaard zodra je iets wijzigt. Maak af en toe een back-up als je je cijfers
          ook buiten deze app wilt houden.
        </p>
      </Kaart>
    </div>
  );
}
