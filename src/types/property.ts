export interface PropertyRequest {
  iprReturnId: number;
  locationAddress: string;
  propertyType: string;
  propertyDescription?: string;
  acquisitionCost?: number;
  acquisitionYear?: string;
  presentValue?: number;
  ownerName: string;
  ownerRelation: string;
  acquisitionMode?: string;
  acquisitionDetails?: string;
  annualIncome?: number;
  remarks?: string;
}

export interface PropertyResponse {
  id: number;
  iprReturnId: number;
  locationAddress: string;
  propertyType: string;
  propertyDescription: string | null;
  acquisitionCost: number | null;
  acquisitionYear: string | null;  // string, not number
  presentValue: number | null;
  ownerName: string;
  ownerRelation: string;
  acquisitionMode: string | null;
  acquisitionDetails: string | null;
  annualIncome: number | null;
  remarks: string | null;
}

export const OWNER_RELATIONS = ['SELF', 'SPOUSE', 'DEPENDENT'] as const;
export const ACQUISITION_MODES = ['Purchase', 'Inheritance', 'Gift', 'Lease', 'Mortgage', 'Other'] as const;
