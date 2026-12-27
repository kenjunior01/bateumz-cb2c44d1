import { useEffect, useState } from "react";
import { getActiveLiveCount, subscribeActiveLiveCount } from "@/lib/liveCount";
import { listLeiloes, subscribeLeiloes } from "@/lib/leiloes";

const leiloesAtivos = () => listLeiloes().filter((l) => l.status === "ao_vivo" || l.status === "terminando").length;

/** Números vivos que os menus mostram junto aos destinos (lives em directo e leilões a decorrer). */
export function useContagensMenu(opts?: { realtime?: boolean }) {
  const [aoVivo, setAoVivo] = useState(0);
  const [leiloes, setLeiloes] = useState(leiloesAtivos);
  const realtime = opts?.realtime ?? false;

  useEffect(() => {
    let vivo = true;
    getActiveLiveCount().then((n) => { if (vivo) setAoVivo(n ?? 0); });
    const sair = subscribeActiveLiveCount((n) => { if (vivo) setAoVivo(n ?? 0); }, realtime ? { realtime: true } : undefined);
    return () => { vivo = false; sair(); };
  }, [realtime]);

  useEffect(() => {
    const actualizar = () => setLeiloes(leiloesAtivos());
    const sair = subscribeLeiloes(actualizar);
    const relogio = window.setInterval(actualizar, 30_000);
    return () => { sair(); window.clearInterval(relogio); };
  }, []);

  return { aoVivo, leiloes };
}
