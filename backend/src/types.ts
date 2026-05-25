export type Role = 'DATA_MANAGER' | 'FIELD_TECHNICIAN';

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  role: Role;
  initials: string;
  active: boolean;
  createdAt: Date;
}

export interface ScreeningRecord {
  id: string;
  screeningId: string;
  dateInterview: Date;
  healthFacility: string;
  dob: Date | null;
  ageYears: number | null;
  ageMonths: number | null;
  studyEligibility: boolean;
  consented: boolean;
  notes: Record<string, unknown> | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnrolmentRecord {
  id: string;
  screeningId: string;
  demographics: Record<string, unknown> | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryRecord {
  id: string;
  enrolmentId: string;
  deliveryData: Record<string, unknown> | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CloseoutRecord {
  id: string;
  screeningId: string;
  status: string | null;
  closeoutData: Record<string, unknown> | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppSummary {
  screenings: number;
  enrolments: number;
  deliveries: number;
  closeouts: number;
  byFacility: Array<{ facility: string; screenings: number; enrolments: number; deliveries: number; closeouts: number }>;
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  role: Role;
  initials: string;
}