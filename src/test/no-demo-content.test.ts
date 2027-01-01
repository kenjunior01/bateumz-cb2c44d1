import { describe, expect, it } from 'vitest';
import { listLeiloes, getLeilao, getMeuSaldo, getMeusLances, colocarLance, comprarAgora } from '@/lib/leiloes';
import { CATALOGO_DESAFIOS, lerCustom, listarDesafios } from '@/lib/desafios';
import { DEFAULT_ENTRIES, DEFAULT_SEGMENTS, defaultStageConfig } from '@/lib/liveGameStudio';

describe('Sem conteúdo de demonstração', () => {
  it('não recupera leilões nem saldo fictícios previamente guardados', () => {
    localStorage.setItem('bateu_leiloes_v2', JSON.stringify({ leiloes: [{ id: 'leilao-manto-ki' }] }));
    localStorage.setItem('bateu_leiloes_saldo_v2', '12500');
    expect(listLeiloes()).toEqual([]);
    expect(getLeilao('leilao-manto-ki')).toBeNull();
    expect(getMeuSaldo()).toBe(0);
    expect(getMeusLances('leilao-manto-ki')).toEqual([]);
  });
  it('não aceita compras ou lances sobre leilões fictícios', () => {
    expect(colocarLance('leilao-manto-ki', 100).ok).toBe(false);
    expect(comprarAgora('leilao-manto-ki').ok).toBe(false);
  });
  it('não apresenta marcas nem patrocínios do catálogo de demonstração', () => {
    localStorage.setItem('bateu_desafios_custom_v1', JSON.stringify([{ id: 'custom-demo', empresa: { nome: 'TropiCola' }, meta: {}, nivelMin: 1 }]));
    expect(CATALOGO_DESAFIOS).toEqual([]);
    expect(lerCustom()).toEqual([]);
    expect(listarDesafios(30)).toEqual([]);
  });
  it('inicia o estúdio sem participantes, prémios nem orçamento inventados', () => {
    expect(DEFAULT_ENTRIES()).toEqual([]);
    expect(DEFAULT_SEGMENTS()).toEqual([]);
    const cfg = defaultStageConfig('sessao-real');
    expect(cfg.entries).toEqual([]);
    expect(cfg.segments).toEqual([]);
    expect(cfg.budget.total).toBe(0);
  });
});
