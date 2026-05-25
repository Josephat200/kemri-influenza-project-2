import type { Store } from './store';
import type { AppSummary, CloseoutRecord, DeliveryRecord, EnrolmentRecord, ScreeningRecord, UserRecord } from './types';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from './auth';

function mapUser(user: any): UserRecord {
  return {
    id: user.id,
    username: user.username,
    passwordHash: user.passwordHash,
    role: user.role,
    initials: user.initials,
    active: user.active,
    createdAt: user.createdAt,
  };
}

function mapScreening(screening: any): ScreeningRecord {
  return {
    id: screening.id,
    screeningId: screening.screeningId,
    dateInterview: screening.dateInterview,
    healthFacility: screening.healthFacility,
    dob: screening.dob,
    ageYears: screening.ageYears,
    ageMonths: screening.ageMonths,
    studyEligibility: screening.studyEligibility,
    consented: screening.consented,
    notes: screening.notes,
    createdBy: screening.createdBy,
    updatedBy: screening.updatedBy,
    createdAt: screening.createdAt,
    updatedAt: screening.updatedAt,
  };
}

export class PrismaStore implements Store {
  constructor(private readonly prisma = new PrismaClient()) {}

  async ensureSeedData() {
    const client = this.prisma as any;
    const count = await client.user.count();
    if (count > 0) return;
    await client.user.createMany({
      data: [
        { username: 'admin', passwordHash: hashPassword('admin123'), initials: 'AD', role: 'DATA_MANAGER' },
        { username: 'field', passwordHash: hashPassword('field123'), initials: 'FT', role: 'FIELD_TECHNICIAN' },
      ],
    });
  }

  async findUserByUsername(username: string) { return (this.prisma as any).user.findUnique({ where: { username } }).then((item: any) => item ? mapUser(item) : null); }
  async findUserById(id: string) { return (this.prisma as any).user.findUnique({ where: { id } }).then((item: any) => item ? mapUser(item) : null); }
  async listUsers() { return (this.prisma as any).user.findMany().then((items: any[]) => items.map(mapUser)); }

  async createScreening(input: Omit<ScreeningRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    return (this.prisma as any).screening.create({ data: { ...input } }).then(mapScreening);
  }
  async listScreenings() { return (this.prisma as any).screening.findMany().then((items: any[]) => items.map(mapScreening)); }
  async findScreeningByScreeningId(screeningId: string) { return (this.prisma as any).screening.findUnique({ where: { screeningId } }).then((item: any) => item ? mapScreening(item) : null); }

  async createEnrolment(input: Omit<EnrolmentRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    return (this.prisma as any).enrolment.create({ data: { ...input, demographics: input.demographics ?? undefined } }) as Promise<EnrolmentRecord>;
  }
  async listEnrolments() { return (this.prisma as any).enrolment.findMany() as Promise<EnrolmentRecord[]>; }
  async findEnrolmentByScreeningId(screeningId: string) { return (this.prisma as any).enrolment.findUnique({ where: { screeningId } }) as Promise<EnrolmentRecord | null>; }

  async createDelivery(input: Omit<DeliveryRecord, 'id' | 'createdAt' | 'updatedAt'>) { return (this.prisma as any).delivery.create({ data: { ...input, deliveryData: input.deliveryData ?? undefined } }) as Promise<DeliveryRecord>; }
  async listDeliveries() { return (this.prisma as any).delivery.findMany() as Promise<DeliveryRecord[]>; }
  async findDeliveryByScreeningId(screeningId: string) { const enrolment = await (this.prisma as any).enrolment.findUnique({ where: { screeningId } }); return enrolment ? (this.prisma as any).delivery.findUnique({ where: { enrolmentId: enrolment.id } }) as Promise<DeliveryRecord | null> : null; }

  async createCloseout(input: Omit<CloseoutRecord, 'id' | 'createdAt' | 'updatedAt'>) { return (this.prisma as any).closeout.create({ data: { ...input, closeoutData: input.closeoutData ?? undefined } }) as Promise<CloseoutRecord>; }
  async listCloseouts() { return (this.prisma as any).closeout.findMany() as Promise<CloseoutRecord[]>; }
  async findCloseoutByScreeningId(screeningId: string) { return (this.prisma as any).closeout.findUnique({ where: { screeningId } }) as Promise<CloseoutRecord | null>; }

  async getSummary(): Promise<AppSummary> {
    const [screenings, enrolments, deliveries, closeouts] = await Promise.all([
      this.listScreenings(),
      this.listEnrolments(),
      this.listDeliveries(),
      this.listCloseouts(),
    ]);
    const byFacility = new Map<string, AppSummary['byFacility'][number]>();
    for (const screening of screenings) {
      const current = byFacility.get(screening.healthFacility) ?? { facility: screening.healthFacility, screenings: 0, enrolments: 0, deliveries: 0, closeouts: 0 };
      current.screenings += 1;
      if (enrolments.some((item) => item.screeningId === screening.screeningId)) current.enrolments += 1;
      const enrolment = enrolments.find((item) => item.screeningId === screening.screeningId);
      if (enrolment && deliveries.some((item) => item.enrolmentId === enrolment.id)) current.deliveries += 1;
      if (closeouts.some((item) => item.screeningId === screening.screeningId)) current.closeouts += 1;
      byFacility.set(screening.healthFacility, current);
    }
    return { screenings: screenings.length, enrolments: enrolments.length, deliveries: deliveries.length, closeouts: closeouts.length, byFacility: [...byFacility.values()] };
  }
}