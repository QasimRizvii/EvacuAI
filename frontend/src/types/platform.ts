export type BuildingCategory =
  | 'College'
  | 'School'
  | 'Hospital'
  | 'Shopping mall'
  | 'Office'
  | 'Hotel'
  | 'Residential building'
  | 'Industrial building'
  | 'Other';

export const BUILDING_CATEGORIES: BuildingCategory[] = [
  'College',
  'School',
  'Hospital',
  'Shopping mall',
  'Office',
  'Hotel',
  'Residential building',
  'Industrial building',
  'Other',
];

export type BuildingStatus =
  | 'draft'
  | 'processing'
  | 'awaiting_verification'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type ElementType =
  | 'wall'
  | 'room'
  | 'corridor'
  | 'door'
  | 'window'
  | 'staircase'
  | 'elevator'
  | 'exit'
  | 'extinguisher'
  | 'alarm';

export interface ArchitecturalElement {
  id: string;
  type: ElementType;
  floorId: string;
  label: string;
  x: number;
  z: number;
  x2?: number;
  z2?: number;
  width?: number;
  depth?: number;
  height?: number;
  thickness?: number;
  confidence: number;
  source: string;
  /** Optional rich architectural metadata for realistic 3D generation */
  roomType?: 'bedroom' | 'living' | 'corridor' | 'bathroom' | 'kitchen' | 'office' | 'patio' | 'closet';
  floorColor?: string;
}

export interface FloorUploadMeta {
  originalName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  ext: string;
  uploadedAt: string;
}

export interface ManagedFloor {
  id: string;
  code: string;
  name: string;
  level: number;
  heightMeters: number;
  upload: FloorUploadMeta | null;
  processingStatus: string;
  recognitionEngine: string;
  scaleConfirmed: boolean;
  pixelsPerMeter: number;
  elements: ArchitecturalElement[];
}

export interface VerificationChecklist {
  scaleConfirmed: boolean;
  exitsVerified: boolean;
  staircasesVerified: boolean;
  corridorsConnected: boolean;
  ownershipReviewed: boolean;
}

export interface OwnerBuilding {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  name: string;
  address: string;
  city: string;
  category: BuildingCategory;
  floorCount: number;
  description: string;
  photos: string[];
  verificationDocs: string[];
  status: BuildingStatus;
  emergencyStatus: string;
  mapAvailable: boolean;
  floors: ManagedFloor[];
  verificationChecklist: VerificationChecklist;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  source: string;
}

export interface PublicBuildingSummary {
  id: string;
  name: string;
  address: string;
  city: string;
  category: BuildingCategory;
  floorsCount: number;
  floorCodes: string[];
  mapAvailable: boolean;
  verificationStatus: BuildingStatus;
  emergencyStatus: string;
  description: string;
  publishedAt: string | null;
  source: string;
}

export interface OwnerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'owner' | 'admin' | 'responder' | 'occupant';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  details: Record<string, unknown>;
}

