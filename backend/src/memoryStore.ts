import { randomUUID } from 'crypto';
import { hashPassword } from './auth';
import type { Store } from './store';
import type { AppSummary, CloseoutRecord, DeliveryRecord, EnrolmentRecord, ScreeningRecord, UserRecord } from './types';

function now() {
  return new Date();
}

export class MemoryStore implements Store {
  private users: UserRecord[] = [];
  private screenings: ScreeningRecord[] = [];
  private enrolments: EnrolmentRecord[] = [];
  private deliveries: DeliveryRecord[] = [];
  private closeouts: CloseoutRecord[] = [];

  async ensureSeedData() {
    if (this.users.length > 0) return;
    this.users = [
      {
        id: randomUUID(),
        username: 'admin',
        passwordHash: hashPassword('admin123'),
        role: 'DATA_MANAGER',
        initials: 'AD',
        active: true,
        createdAt: now(),
      },
      {
        id: randomUUID(),
        username: 'field',
        passwordHash: hashPassword('field123'),
        role: 'FIELD_TECHNICIAN',
        initials: 'FT',
        active: true,
        createdAt: now(),
      },
    ];
  }

  async findUserByUsername(username: string) {
    return this.users.find((candidate) => candidate.username === username) ?? null;
  }

  async findUserById(id: string) {
    return this.users.find((candidate) => candidate.id === id) ?? null;
  }

  async listUsers() {
    return [...this.users];
  }

  async createScreening(input: Omit<ScreeningRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const record: ScreeningRecord = { ...input, id: randomUUID(), createdAt: now(), updatedAt: now() };
    this.screenings.push(record);
    return record;
  }

  async listScreenings() { return [...this.screenings]; }
  async findScreeningByScreeningId(screeningId: string) { return this.screenings.find((item) => item.screeningId === screeningId) ?? null; }

  async createEnrolment(input: Omit<EnrolmentRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const record: EnrolmentRecord = { ...input, id: randomUUID(), createdAt: now(), updatedAt: now() };
    this.enrolments.push(record);
    return record;
  }

  async listEnrolments() { return [...this.enrolments]; }
  async findEnrolmentByScreeningId(screeningId: string) { return this.enrolments.find((item) => item.screeningId === screeningId) ?? null; }

  async createDelivery(input: Omit<DeliveryRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const record: DeliveryRecord = { ...input, id: randomUUID(), createdAt: now(), updatedAt: now() };
    this.deliveries.push(record);
    return record;
  }

  async listDeliveries() { return [...this.deliveries]; }
  async findDeliveryByScreeningId(screeningId: string) {
    const enrolment = this.enrolments.find((item) => item.screeningId === screeningId);
    if (!enrolment) return null;
    return this.deliveries.find((item) => item.enrolmentId === enrolment.id) ?? null;
  }

  async createCloseout(input: Omit<CloseoutRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const record: CloseoutRecord = { ...input, id: randomUUID(), createdAt: now(), updatedAt: now() };
    this.closeouts.push(record);
    return record;
  }

  async listCloseouts() { return [...this.closeouts]; }
  async findCloseoutByScreeningId(screeningId: string) { return this.closeouts.find((item) => item.screeningId === screeningId) ?? null; }

  async getSummary(): Promise<AppSummary> {
    const byFacility = new Map<string, AppSummary['byFacility'][number]>();
    for (const screening of this.screenings) {
      const existing = byFacility.get(screening.healthFacility) ?? { facility: screening.healthFacility, screenings: 0, enrolments: 0, deliveries: 0, closeouts: 0 };
      existing.screenings += 1;
      if (this.enrolments.some((item) => item.screeningId === screening.screeningId)) existing.enrolments += 1;
      const enrolment = this.enrolments.find((item) => item.screeningId === screening.screeningId);
      if (enrolment && this.deliveries.some((item) => item.enrolmentId === enrolment.id)) existing.deliveries += 1;
      if (this.closeouts.some((item) => item.screeningId === screening.screeningId)) existing.closeouts += 1;
      byFacility.set(screening.healthFacility, existing);
    }
    return {
      screenings: this.screenings.length,
      enrolments: this.enrolments.length,
      deliveries: this.deliveries.length,
      closeouts: this.closeouts.length,
      byFacility: [...byFacility.values()],
    };
  }
}