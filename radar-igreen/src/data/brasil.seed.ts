// Visão Brasil (mock) — atuação nacional da iGreen por estado, para a visão
// da empresa: onde a base está forte, onde cresce e onde o mercado está
// virgem. Números plausíveis, não oficiais. MG é coerente com a história de
// Uberlândia (CEMIG, base forte).

export type StatusAtuacao = "forte" | "crescendo" | "iniciando" | "sem_atuacao"

export interface UfDado {
  uf: string
  nome: string
  regiao: "Norte" | "Nordeste" | "Centro-Oeste" | "Sudeste" | "Sul"
  // posição no tile grid map (coluna, linha)
  col: number
  row: number
  domiciliosMil: number // domicílios/UCs em milhares (proxy ANEEL/IBGE, mock)
  clientes: number
  leadsAtivos: number // leads em aberto na rede de licenciados
  licenciados: number
  distribuidora: string
}

export const UFS: UfDado[] = [
  // Norte
  { uf: "RR", nome: "Roraima", regiao: "Norte", col: 2, row: 0, domiciliosMil: 180, clientes: 0, leadsAtivos: 0, licenciados: 0, distribuidora: "Roraima Energia" },
  { uf: "AP", nome: "Amapá", regiao: "Norte", col: 5, row: 0, domiciliosMil: 240, clientes: 0, leadsAtivos: 0, licenciados: 0, distribuidora: "Equatorial AP" },
  { uf: "AM", nome: "Amazonas", regiao: "Norte", col: 1, row: 1, domiciliosMil: 1100, clientes: 520, leadsAtivos: 340, licenciados: 12, distribuidora: "Amazonas Energia" },
  { uf: "PA", nome: "Pará", regiao: "Norte", col: 4, row: 1, domiciliosMil: 2400, clientes: 1440, leadsAtivos: 980, licenciados: 34, distribuidora: "Equatorial PA" },
  { uf: "AC", nome: "Acre", regiao: "Norte", col: 0, row: 2, domiciliosMil: 280, clientes: 0, leadsAtivos: 0, licenciados: 0, distribuidora: "Energisa AC" },
  { uf: "RO", nome: "Rondônia", regiao: "Norte", col: 2, row: 2, domiciliosMil: 650, clientes: 910, leadsAtivos: 420, licenciados: 18, distribuidora: "Energisa RO" },
  { uf: "TO", nome: "Tocantins", regiao: "Norte", col: 5, row: 2, domiciliosMil: 550, clientes: 1150, leadsAtivos: 610, licenciados: 22, distribuidora: "Energisa TO" },
  // Nordeste
  { uf: "MA", nome: "Maranhão", regiao: "Nordeste", col: 6, row: 1, domiciliosMil: 2100, clientes: 940, leadsAtivos: 720, licenciados: 26, distribuidora: "Equatorial MA" },
  { uf: "CE", nome: "Ceará", regiao: "Nordeste", col: 8, row: 1, domiciliosMil: 3200, clientes: 5600, leadsAtivos: 3100, licenciados: 96, distribuidora: "Enel CE" },
  { uf: "RN", nome: "Rio G. do Norte", regiao: "Nordeste", col: 9, row: 1, domiciliosMil: 1250, clientes: 1900, leadsAtivos: 880, licenciados: 31, distribuidora: "Neoenergia Cosern" },
  { uf: "PI", nome: "Piauí", regiao: "Nordeste", col: 7, row: 2, domiciliosMil: 1100, clientes: 720, leadsAtivos: 460, licenciados: 17, distribuidora: "Equatorial PI" },
  { uf: "PB", nome: "Paraíba", regiao: "Nordeste", col: 9, row: 2, domiciliosMil: 1400, clientes: 1240, leadsAtivos: 690, licenciados: 24, distribuidora: "Energisa PB" },
  { uf: "BA", nome: "Bahia", regiao: "Nordeste", col: 6, row: 3, domiciliosMil: 5300, clientes: 6300, leadsAtivos: 4400, licenciados: 118, distribuidora: "Neoenergia Coelba" },
  { uf: "PE", nome: "Pernambuco", regiao: "Nordeste", col: 8, row: 3, domiciliosMil: 3300, clientes: 4800, leadsAtivos: 2700, licenciados: 84, distribuidora: "Neoenergia PE" },
  { uf: "AL", nome: "Alagoas", regiao: "Nordeste", col: 9, row: 3, domiciliosMil: 1100, clientes: 830, leadsAtivos: 510, licenciados: 19, distribuidora: "Equatorial AL" },
  { uf: "SE", nome: "Sergipe", regiao: "Nordeste", col: 8, row: 4, domiciliosMil: 800, clientes: 610, leadsAtivos: 350, licenciados: 14, distribuidora: "Energisa SE" },
  // Centro-Oeste
  { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", col: 3, row: 3, domiciliosMil: 1300, clientes: 9400, leadsAtivos: 3900, licenciados: 142, distribuidora: "Energisa MT" },
  { uf: "MS", nome: "Mato G. do Sul", regiao: "Centro-Oeste", col: 3, row: 4, domiciliosMil: 1050, clientes: 4100, leadsAtivos: 1800, licenciados: 68, distribuidora: "Energisa MS" },
  { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", col: 5, row: 4, domiciliosMil: 2600, clientes: 18700, leadsAtivos: 7600, licenciados: 297, distribuidora: "Equatorial GO" },
  { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", col: 6, row: 4, domiciliosMil: 1100, clientes: 5200, leadsAtivos: 2100, licenciados: 74, distribuidora: "Neoenergia DF" },
  // Sudeste
  { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", col: 6, row: 5, domiciliosMil: 7200, clientes: 41200, leadsAtivos: 16800, licenciados: 612, distribuidora: "CEMIG D" },
  { uf: "SP", nome: "São Paulo", regiao: "Sudeste", col: 4, row: 5, domiciliosMil: 12500, clientes: 38400, leadsAtivos: 15200, licenciados: 548, distribuidora: "Enel SP · CPFL" },
  { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", col: 6, row: 6, domiciliosMil: 6100, clientes: 12100, leadsAtivos: 5900, licenciados: 203, distribuidora: "Light · Enel RJ" },
  { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", col: 7, row: 5, domiciliosMil: 1500, clientes: 6800, leadsAtivos: 2400, licenciados: 92, distribuidora: "EDP ES" },
  // Sul
  { uf: "PR", nome: "Paraná", regiao: "Sul", col: 4, row: 6, domiciliosMil: 4300, clientes: 15300, leadsAtivos: 6300, licenciados: 231, distribuidora: "Copel" },
  { uf: "SC", nome: "Santa Catarina", regiao: "Sul", col: 4, row: 7, domiciliosMil: 2900, clientes: 8900, leadsAtivos: 3600, licenciados: 137, distribuidora: "Celesc" },
  { uf: "RS", nome: "Rio G. do Sul", regiao: "Sul", col: 4, row: 8, domiciliosMil: 4400, clientes: 7200, leadsAtivos: 3100, licenciados: 121, distribuidora: "CEEE · RGE" },
]

export function penetracaoUf(u: UfDado): number {
  return u.clientes / (u.domiciliosMil * 1000)
}

// status derivado: sem clientes = sem atuação; depois por penetração
export function statusAtuacao(u: UfDado): StatusAtuacao {
  if (u.clientes === 0) return "sem_atuacao"
  const p = penetracaoUf(u)
  if (p >= 0.004) return "forte"
  if (p >= 0.0015) return "crescendo"
  return "iniciando"
}

export const STATUS_ATUACAO_LABEL: Record<StatusAtuacao, string> = {
  forte: "Atuação forte",
  crescendo: "Em crescimento",
  iniciando: "Iniciando",
  sem_atuacao: "Sem atuação",
}

export const ACAO_SUGERIDA: Record<StatusAtuacao, string> = {
  forte: "Defender a base: pós-venda, indicações e expansão da rede de licenciados nas cidades do interior.",
  crescendo: "Acelerar: recrutar licenciados, replicar feirões nas capitais e destravar as regiões com pouco dado.",
  iniciando: "Construir presença: campanha de entrada, parcerias locais e primeiros feirões nas maiores cidades.",
  sem_atuacao: "Mercado virgem: prospecção de licenciados-âncora e estudo da distribuidora local antes de ativar.",
}

export function totaisBrasil() {
  const clientes = UFS.reduce((a, u) => a + u.clientes, 0)
  const domicilios = UFS.reduce((a, u) => a + u.domiciliosMil * 1000, 0)
  const leadsAtivos = UFS.reduce((a, u) => a + u.leadsAtivos, 0)
  const licenciados = UFS.reduce((a, u) => a + u.licenciados, 0)
  const comAtuacao = UFS.filter((u) => u.clientes > 0).length
  return { clientes, domicilios, naoClientes: domicilios - clientes, leadsAtivos, licenciados, comAtuacao }
}
