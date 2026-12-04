import { useCallback, useEffect, useState } from 'react';
import type { Novidade } from '../../../domain/models/types';
import {
  listarNovidades, marcarNovidadeComoVista, marcarTodasNovidadesComoVistas, obterTotalNaoLidas
} from '../../../infrastructure/api/novidadeService';
import { errorMessage } from '../../../utils/apiErrors';

/** O badge é atualizado ao entrar e a cada 5 minutos; nunca com mais frequência. */
const INTERVALO_TOTAL_MS = 5 * 60 * 1000;

/**
 * Estado das novidades do usuário logado: total de não lidas (badge), lista do painel e
 * as ações de marcar como vista, que mudam a tela na hora e desfazem em silêncio se a API falhar.
 * `userId` muda no login/troca de usuário e reinicia tudo.
 */
export function useNovidades(userId: string | undefined) {
  const [total, setTotal] = useState(0);
  /** null: a lista ainda não foi carregada. */
  const [novidades, setNovidades] = useState<Novidade[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    let ignore = false;
    const atualizarTotal = () => {
      obterTotalNaoLidas()
        .then(t => { if (!ignore) setTotal(t); })
        .catch(() => { /* o badge só deixa de atualizar; tenta de novo no próximo ciclo */ });
    };
    atualizarTotal();
    const timer = setInterval(atualizarTotal, INTERVALO_TOTAL_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
      // Troca de usuário: a leitura é por usuário, então nada do anterior pode sobrar.
      setTotal(0);
      setNovidades(null);
      setError(null);
    };
  }, [userId]);

  /** Carrega a lista completa (ao abrir o painel) e sincroniza o badge com ela. */
  const carregar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listarNovidades();
      setNovidades(data);
      setTotal(data.filter(n => !n.visualizada).length);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível carregar as novidades.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const setVisualizada = (ids: Set<string>, visualizada: boolean) =>
    setNovidades(prev => prev?.map(n => ids.has(n.id)
      ? { ...n, visualizada, visualizadaEm: visualizada ? new Date().toISOString() : null }
      : n) ?? prev);

  const marcarComoVista = useCallback((novidade: Novidade) => {
    if (novidade.visualizada) return;
    const ids = new Set([novidade.id]);
    setVisualizada(ids, true);
    setTotal(t => Math.max(0, t - 1));
    marcarNovidadeComoVista(novidade.id).catch(() => {
      setVisualizada(ids, false);
      setTotal(t => t + 1);
    });
  }, []);

  const marcarTodasComoVistas = useCallback(() => {
    const ids = new Set((novidades ?? []).filter(n => !n.visualizada).map(n => n.id));
    if (ids.size === 0) return;
    setVisualizada(ids, true);
    setTotal(t => Math.max(0, t - ids.size));
    marcarTodasNovidadesComoVistas().catch(() => {
      setVisualizada(ids, false);
      setTotal(t => t + ids.size);
    });
  }, [novidades]);

  return { total, novidades, loading, error, carregar, marcarComoVista, marcarTodasComoVistas };
}
