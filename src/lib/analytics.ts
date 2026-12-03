import { getCountryCode } from '../services/locationService';

export type AccountRole = 'buyer' | 'seller' | 'both';
export type EntityType = 'individual' | 'company';
export type ListingSubmissionType = 'simple' | 'lot';

declare global {
  interface Window {
    dataLayer?: Record<string, any>[];
  }
}

export function pushToDataLayer(payload: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

function normalizeAccountRole(rawRole?: string): AccountRole {
  const val = String(rawRole || '').trim().toLowerCase();
  if (val === 'seller') return 'seller';
  if (val === 'both') return 'both';
  return 'buyer';
}

function normalizeEntityType(rawEntity?: string): EntityType {
  const val = String(rawEntity || '').trim().toLowerCase();
  if (val.includes('company') || val.includes('business')) return 'company';
  return 'individual';
}

export function trackRegistrationComplete(params: {
  accountRole?: string;
  entityType?: string;
  country?: string;
  email?: string;
  phoneNumber?: string;
}): void {
  const cleanCountry = String(params.country || '').trim();
  const isoCountry = (cleanCountry && getCountryCode(cleanCountry)) || cleanCountry;
  const cleanEmail = String(params.email || '').trim().toLowerCase();
  const cleanPhone = String(params.phoneNumber || '').trim();

  const userData: { email?: string; phone_number?: string } = {};
  if (cleanEmail) userData.email = cleanEmail;
  if (cleanPhone) userData.phone_number = cleanPhone;

  pushToDataLayer({
    event: 'registration_complete',
    account_role: normalizeAccountRole(params.accountRole),
    entity_type: normalizeEntityType(params.entityType),
    country: isoCountry,
    user_data: userData,
  });
}

export function trackListingSubmitted(listingType: ListingSubmissionType): void {
  pushToDataLayer({
    event: 'listing_submitted',
    listing_type: listingType,
  });
}
