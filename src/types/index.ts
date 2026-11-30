export type ItemCategory = 'MECÂNICA' | "KIT's" | 'SEGURO' | 'ESTÉTICA' | 'OUTROS';
export type CatalogCategory = Exclude<ItemCategory, 'MECÂNICA'>;

export interface MechanicItem {
  id: string;
  name: string;
  outputName: string;
  price: number;
  icon: string;
  category: ItemCategory;
  isCera: boolean;
  isKit: boolean;
}

export interface WebhookPayload {
  passportId: string;
  kitAvancadoQty: number;
  ceraDeluxeQty: number;
  ceraPremiumQty: number;
  ceraSimplesQty: number;
}

export interface HistoryRecord {
  id: number;
  time: string;
  passportId: string;
  total: number;
  summary: string;
  kitsText: string;
  cerasText: string;
  syncStatus?: 'pending' | 'success' | 'error';
  webhookPayload?: WebhookPayload;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'info' | 'error';
  title: string;
  message: string;
  clickable?: boolean;
  onClick?: () => void;
  action?: { label: string; onClick: () => void };
}