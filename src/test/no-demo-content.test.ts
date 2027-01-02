import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { listLeiloes, getLeilao, getMeuSaldo, getMeusLances, colocarLance, comprarAgora } from '@/lib/leiloes';
import { CATALOGO_DESAFIOS, lerCustom, listarDesafios } from '@/lib/desafios';
import { DEFAULT_ENTRIES, DEFAULT_SEGMENTS, defaultStageConfig, loadStageConfig } from '@/lib/liveGameStudio';

describe('Sem conteúdo de demonstração', () => {
  beforeEach(() => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());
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
  it('retira o conjunto antigo de participantes de demonstração do estúdio', () => {
    const cfg = defaultStageConfig('antiga');
    cfg.entries = [
      { user: 'ana_silva', text: 'Quero ganhar! 🔥' },
      { user: 'joao_m', text: 'Participando desde Beira' },
      { user: 'fatima_k', text: 'Adoro esta loja' },
      { user: 'tarcisio_z', text: 'Boa sorte a todos' },
      { user: 'linda_a', text: 'Já é a 3ª live que vejo' },
    ];
    localStorage.setItem('bw_stage_cfg_v1_antiga', JSON.stringify(cfg));
    expect(loadStageConfig('antiga')?.entries).toEqual([]);
  });
  it('preserva os participantes e prémios introduzidos pelo organizador', () => {
    const cfg = defaultStageConfig('real');
    cfg.entries = [{ user: 'cliente-real', text: 'Participação real' }];
    cfg.segments = [{ id: 'real', label: 'Bicicleta', color: '#ffffff', weight: 1, cost: 100, active: true }];
    cfg.budget.total = 100;
    localStorage.setItem('bw_stage_cfg_v1_real', JSON.stringify(cfg));
    expect(loadStageConfig('real')?.entries).toEqual(cfg.entries);
    expect(loadStageConfig('real')?.segments).toEqual(cfg.segments);
    expect(loadStageConfig('real')?.budget.total).toBe(100);
  });
});
