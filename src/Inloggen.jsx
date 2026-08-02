import React, { useState } from "react";
import { supabase } from "./supabase";

const C = {
  ink: "#0E1F2E", paper: "#E9ECF0", line: "#D3D9E0",
  muted: "#6B7A89", pine: "#2F6F5E", carmine: "#A8323E",
};

export default function Inloggen() {
  const [modus, setModus] = useState("inloggen");
  const [email, setEmail] = useState("");
  const [wachtwoord, setWachtwoord] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(null);
  const [melding, setMelding] = useState(null);

  const verstuur = async () => {
    setFout(null);
    setMelding(null);
    if (!email.trim() || wachtwoord.length < 8) {
      setFout("Vul je e-mailadres in en een wachtwoord van minstens 8 tekens.");
      return;
    }
    setBezig(true);
    try {
      if (modus === "inloggen") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: wachtwoord });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: wachtwoord });
        if (error) throw error;
        if (data.user && !data.session) {
          setMelding("Bevestig je e-mailadres via de link die we net gestuurd hebben, en log daarna in.");
        }
      }
    } catch (e) {
      const t = String(e.message || "");
      setFout(
        t.includes("Invalid login") ? "E-mailadres of wachtwoord klopt niet."
        : t.includes("already registered") ? "Er bestaat al een account met dit e-mailadres. Log in."
        : t.includes("Email not confirmed") ? "Bevestig eerst je e-mailadres via de link in je mailbox."
        : "Er ging iets mis: " + t
      );
    } finally {
      setBezig(false);
    }
  };

  const invoer = {
    background: "#fff", border: `1px solid ${C.line}`, color: C.ink,
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ background: C.paper, color: C.ink }}>
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <div className="mono text-xs uppercase tracking-widest" style={{ color: C.muted }}>Kasboek</div>
          <h1 className="mt-1 text-3xl font-bold leading-tight tracking-tight">Waar gaat elke euro heen?</h1>
          <p className="mt-2 text-sm" style={{ color: C.muted }}>
            Log in om je kasboek op al je apparaten te zien.
          </p>
        </div>

        <div className="rounded-md p-5" style={{ background: "#fff", border: `1px solid ${C.line}` }}>
          <div className="mb-4 flex gap-1">
            {[["inloggen", "Inloggen"], ["registreren", "Account maken"]].map(([k, l]) => (
              <button key={k} onClick={() => { setModus(k); setFout(null); setMelding(null); }}
                      className="k-btn flex-1 rounded px-3 py-2 text-sm font-medium"
                      style={modus === k
                        ? { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` }
                        : { background: "#fff", color: C.muted, border: `1px solid ${C.line}` }}>
                {l}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="mono text-xs uppercase tracking-wider" style={{ color: C.muted }}>E-mailadres</span>
              <input type="email" value={email} autoComplete="email" inputMode="email"
                     onChange={(e) => setEmail(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && verstuur()}
                     className="rounded px-3 py-2 text-sm" style={invoer} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="mono text-xs uppercase tracking-wider" style={{ color: C.muted }}>Wachtwoord</span>
              <input type="password" value={wachtwoord}
                     autoComplete={modus === "inloggen" ? "current-password" : "new-password"}
                     onChange={(e) => setWachtwoord(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && verstuur()}
                     className="rounded px-3 py-2 text-sm" style={invoer} />
            </label>

            <button onClick={verstuur} disabled={bezig}
                    className="k-btn mt-1 rounded px-3 py-2.5 text-sm font-medium"
                    style={{ background: C.ink, color: "#fff", border: `1px solid ${C.ink}`, opacity: bezig ? 0.6 : 1 }}>
              {bezig ? "Momentje…" : modus === "inloggen" ? "Inloggen" : "Account maken"}
            </button>

            {fout && <div className="mono text-xs" style={{ color: C.carmine }}>{fout}</div>}
            {melding && <div className="mono text-xs" style={{ color: C.pine }}>{melding}</div>}
          </div>
        </div>

        <p className="mono mt-4 text-xs" style={{ color: C.muted }}>
          Je cijfers staan achter je eigen login. Niemand anders kan ze opvragen.
        </p>
      </div>
    </div>
  );
}
