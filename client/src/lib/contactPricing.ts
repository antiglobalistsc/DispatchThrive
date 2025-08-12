// Contact marketplace pricing system
export interface PurchaseOptions {
  hasPhone: boolean;
  hasEmail: boolean;
  stateSpecific: boolean;
  state?: string;
}

export interface VolumeOption {
  quantity: number;
  unitPrice: number;
  label: string;
}

export const VOLUME_TIERS: VolumeOption[] = [
  { quantity: 100, unitPrice: 0.10, label: '100 contacts' },
  { quantity: 1000, unitPrice: 0.09, label: '1,000 contacts' },
  { quantity: 2500, unitPrice: 0.08, label: '2,500 contacts' },
  { quantity: 5000, unitPrice: 0.07, label: '5,000 contacts' },
  { quantity: 10000, unitPrice: 0.06, label: '10,000 contacts' },
];

export function calculateContactPrice(options: PurchaseOptions): number {
  let basePrice = 0.10; // Base price for any random contact
  
  // Add premium for specific features
  if (options.hasPhone) basePrice += 0.05;
  if (options.hasEmail) basePrice += 0.05;
  if (options.stateSpecific) basePrice += 0.05;
  
  return basePrice;
}

export function getPurchaseType(options: PurchaseOptions): string {
  const features = [];
  if (options.hasPhone) features.push('phone');
  if (options.hasEmail) features.push('email');
  if (options.stateSpecific) features.push('state');
  
  if (features.length === 0) return 'basic';
  if (features.length === 3) return 'premium';
  
  return features.sort().join('_');
}

export function calculateTotalPrice(
  baseUnitPrice: number, 
  quantity: number, 
  volumeTier: VolumeOption
): number {
  return baseUnitPrice * volumeTier.unitPrice * quantity / 0.10;
}

export function getVolumeDiscount(quantity: number): VolumeOption {
  return VOLUME_TIERS.find(tier => tier.quantity === quantity) || VOLUME_TIERS[0];
}

export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function formatUnitPrice(price: number): string {
  return `${(price * 100).toFixed(0)}¢`;
}