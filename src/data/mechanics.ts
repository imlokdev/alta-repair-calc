import type { CatalogCategory, MechanicItem } from '../types'

import reparoVeiculosIcon from '../assets/icons/reparo_veiculos.png'
import reparoAeronavesIcon from '../assets/icons/reparo_aeronaves.png'
import trocaPneuReparoIcon from '../assets/icons/troca_pneu_reparo.png'
import guinchoIcon from '../assets/icons/guincho.png'
import kitReparoSimplesIcon from '../assets/icons/kit_reparo_simples.png'
import kitReparoAvancadoIcon from '../assets/icons/kit_reparo_avancado.png'
import mandarVeiculoSeguroIcon from '../assets/icons/mandar_veiculo_seguro.png'
import seguroVeiculoExplodidoIcon from '../assets/icons/seguro_veiculo_explodido.png'
import seguroAeronavesIcon from '../assets/icons/seguro_aeronaves.png'
import ceraSimplesIcon from '../assets/icons/cera_simples.png'
import ceraPremiumIcon from '../assets/icons/cera_premium.png'
import ceraDeluxeIcon from '../assets/icons/cera_deluxe.png'
import chaveDeGrifoIcon from '../assets/icons/chave_de_grifo.png'
import pneuIcon from '../assets/icons/pneu.png'
import galVazioIcon from '../assets/icons/gal_vazio.png'
import vendaGalIcon from '../assets/icons/venda_gal.png'

export const categories: readonly CatalogCategory[] = ["KIT's", 'SEGURO', 'ESTÉTICA', 'OUTROS']

export const mechanicsItems: MechanicItem[] = [
  // MECÂNICA
  { id: 'veic', name: 'REPARO DE VEÍCULOS', outputName: 'Reparo de Veículos', price: 150, icon: reparoVeiculosIcon, category: 'MECÂNICA', isCera: false, isKit: false },
  { id: 'aero_rep', name: 'REPARO DE AERONAVES', outputName: 'Reparo de Aeronaves', price: 600, icon: reparoAeronavesIcon, category: 'MECÂNICA', isCera: false, isKit: false },
  { id: 'pneu_rep', name: 'TROCA DE PNEU E REPARO', outputName: 'Troca de Pneu e Reparo', price: 180, icon: trocaPneuReparoIcon, category: 'MECÂNICA', isCera: false, isKit: false },
  { id: 'guinc_vei', name: 'GUINCHO ADICIONAL', outputName: 'Guincho Adicional', price: 300, icon: guinchoIcon, category: 'MECÂNICA', isCera: false, isKit: false },

  // KIT'S
  { id: 'kit_sim', name: 'KIT REPARO SIMPLES', outputName: 'Kit Simples', price: 600, icon: kitReparoSimplesIcon, category: "KIT's", isCera: false, isKit: true },
  { id: 'kit_ava', name: 'KIT REPARO AVANÇADO', outputName: 'Kit Avançado', price: 2200, icon: kitReparoAvancadoIcon, category: "KIT's", isCera: false, isKit: true },

  // SEGURO
  { id: 'seg_norm', name: 'MANDAR CARRO PARA O SEGURO', outputName: 'Seguro de Carro', price: 500, icon: mandarVeiculoSeguroIcon, category: 'SEGURO', isCera: false, isKit: false },
  { id: 'seg_expl', name: 'SEGURO PARA CARRO EXPLODIDO', outputName: 'Seguro (Carro Explodido)', price: 600, icon: seguroVeiculoExplodidoIcon, category: 'SEGURO', isCera: false, isKit: false },
  { id: 'seg_aero', name: 'SEGURO DE AERONAVES', outputName: 'Seguro de Aeronaves', price: 700, icon: seguroAeronavesIcon, category: 'SEGURO', isCera: false, isKit: false },

  // ESTÉTICA (Ceras)
  { id: 'cera_sim', name: 'CERA AUTOMOTIVA SIMPLES', outputName: 'Cera Simples', price: 600, icon: ceraSimplesIcon, category: 'ESTÉTICA', isCera: true, isKit: false },
  { id: 'cera_pre', name: 'CERA AUTOMOTIVA PREMIUM', outputName: 'Cera Premium', price: 1800, icon: ceraPremiumIcon, category: 'ESTÉTICA', isCera: true, isKit: false },
  { id: 'cera_del', name: 'CERA AUTOMOTIVA DELUXE', outputName: 'Cera Deluxe', price: 4200, icon: ceraDeluxeIcon, category: 'ESTÉTICA', isCera: true, isKit: false },

  // OUTROS
  { id: 'chave_gri', name: 'CHAVE DE GRIFO', outputName: 'Chave de Grifo', price: 700, icon: chaveDeGrifoIcon, category: 'OUTROS', isCera: false, isKit: false },
  { id: 'venda_pne', name: 'VENDA DE PNEU', outputName: 'Pneu', price: 180, icon: pneuIcon, category: 'OUTROS', isCera: false, isKit: false },
  { id: 'gal_vaz', name: 'GALÃO VAZIO DE GASOLINA', outputName: 'Galão Vazio', price: 300, icon: galVazioIcon, category: 'OUTROS', isCera: false, isKit: false },
  { id: 'venda_gal', name: 'GALÃO DE COMBUSTÍVEL CHEIO', outputName: 'Galão Cheio', price: 700, icon: vendaGalIcon, category: 'OUTROS', isCera: false, isKit: false },
]
