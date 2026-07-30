import React, { useEffect, useState, useCallback } from "react";
import { supabase, configOk } from "./supabase";
import Inloggen from "./Inloggen";
import Kasboek from "./Kasboek";

const TABEL = "kasboeken";
const cacheSleutel = (id) => `kasboek:cache:${id}`;

export default function App() {
  const [sessie, setSessie] = useState(undefined);

  useEffect(() => {
    if (!configOk) return;
    supabase.auth.getSession().then(({ data }) => setSessie(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSessie(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const gebruiker = sessie && sessie.user;

  /* Ophalen: eerst je account, bij geen verbinding de kopie op dit apparaat. */
  const laden = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from(TABEL)
        .select("inhoud, bijgewerkt_op")
        .eq("gebruiker_id", gebruiker.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      try { localStorage.setItem(cacheSleutel(gebruiker.id), JSON.stringify(data.inhoud)); } catch {}
      return { data: data.inhoud, stempel: data.bijgewerkt_op };
    } catch (e) {
      const kopie = localStorage.getItem(cacheSleutel(gebruiker.id));
      if (kopie) return { data: JSON.parse(kopie), stempel: null };
      throw e;
    }
  }, [gebruiker]);

  /* Opslaan: altijd eerst lokaal, daarna naar je account. */
  const bewaren = useCallback(async (inhoud) => {
    try { localStorage.setItem(cacheSleutel(gebruiker.id), JSON.stringify(inhoud)); } catch {}
    const { data, error } = await supabase
      .from(TABEL)
      .upsert({ gebruiker_id: gebruiker.id, inhoud }, { onConflict: "gebruiker_id" })
      .select("bijgewerkt_op")
      .single();
    if (error) throw error;
    return data.bijgewerkt_op;
  }, [gebruiker]);

  if (!configOk) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6" style={{ background: "#E9ECF0" }}>
        <div className="max-w-md">
          <h1 className="text-xl font-bold" style={{ color: "#0E1F2E" }}>Instellingen ontbreken</h1>
          <p className="mono mt-2 text-sm" style={{ color: "#6B7A89" }}>
            Zet <b>VITE_SUPABASE_URL</b> en <b>VITE_SUPABASE_ANON_KEY</b> klaar in je omgevingsvariabelen
            (lokaal in <b>.env.local</b>, op Vercel onder Settings → Environment Variables) en deploy opnieuw.
          </p>
        </div>
      </div>
    );
  }

  if (sessie === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "#E9ECF0" }}>
        <div className="mono text-sm" style={{ color: "#6B7A89" }}>Kasboek openen…</div>
      </div>
    );
  }

  if (!sessie) return <Inloggen />;

  return (
    <Kasboek
      key={gebruiker.id}
      laden={laden}
      bewaren={bewaren}
      gebruiker={gebruiker}
      onUitloggen={() => supabase.auth.signOut()}
    />
  );
}
