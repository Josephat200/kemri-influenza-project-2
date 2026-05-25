import type {
  AppSummary,
  AuthenticatedUser,
  CloseoutRecord,
  DeliveryRecord,
  EnrolmentRecord,
  ScreeningRecord,
  UserRecord,
  Role,
} from './types';

export interface Store {
  ensureSeedData(): Promise<void>;
  findUserByUsername(username: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  createScreening(input: Omit<ScreeningRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ScreeningRecord>;
  listScreenings(): Promise<ScreeningRecord[]>;
  findScreeningByScreeningId(screeningId: string): Promise<ScreeningRecord | null>;
  createEnrolment(input: Omit<EnrolmentRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<EnrolmentRecord>;
  listEnrolments(): Promise<EnrolmentRecord[]>;
  findEnrolmentByScreeningId(screeningId: string): Promise<EnrolmentRecord | null>;
  createDelivery(input: Omit<DeliveryRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<DeliveryRecord>;
  listDeliveries(): Promise<DeliveryRecord[]>;
  findDeliveryByScreeningId(screeningId: string): Promise<DeliveryRecord | null>;
  createCloseout(input: Omit<CloseoutRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<CloseoutRecord>;
  listCloseouts(): Promise<CloseoutRecord[]>;
  findCloseoutByScreeningId(screeningId: string): Promise<CloseoutRecord | null>;
  getSummary(): Promise<AppSummary>;
}

export type Actor = Pick<AuthenticatedUser, 'username' | 'initials' | 'role'>;