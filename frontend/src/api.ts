export type Role = 'DATA_MANAGER' | 'FIELD_TECHNICIAN';

export interface User {
  id: string;
  username: string;
  role: Role;
  initials: string;
}

export interface Screening {
  id: string;
  screeningId: string;
  dateInterview: string;
  healthFacility: string;
  dob: string | null;
  ageYears: number | null;
  ageMonths: number | null;
  studyEligibility: boolean;
  consented: boolean;
  notes: Record<string, unknown> | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Summary {
  screenings: number;
  enrolments: number;
  deliveries: number;
  closeouts: number;
  byFacility: Array<{ facility: string; screenings: number; enrolments: number; deliveries: number; closeouts: number }>;
}

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

function getToken() {
  return localStorage.getItem('kemri-token');
}

export function setToken(token: string | null) {
  if (!token) localStorage.removeItem('kemri-token');
  else localStorage.setItem('kemri-token', token);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Request failed');
  return payload as T;
}

export async function login(username: string, password: string) {
  return request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
}

export async function me() {
  return request<{ user: User }>('/auth/me');
}

export async function getSummary() {
  return request<Summary>('/summary');
}

export async function getScreenings() {
  return request<Screening[]>('/screenings');
}

export async function getEligibleScreenings() {
  return request<Screening[]>('/screenings/eligible');
}

export async function getEnrolledScreenings() {
  return request<string[]>('/screenings/enrolled');
}

export async function createScreening(payload: unknown) {
  return request<Screening>('/screenings', { method: 'POST', body: JSON.stringify(payload) });
}

export async function createEnrolment(payload: unknown) {
  return request('/enrolments', { method: 'POST', body: JSON.stringify(payload) });
}

export async function createDelivery(payload: unknown) {
  return request('/deliveries', { method: 'POST', body: JSON.stringify(payload) });
}

export async function createCloseout(payload: unknown) {
  return request('/closeouts', { method: 'POST', body: JSON.stringify(payload) });
}