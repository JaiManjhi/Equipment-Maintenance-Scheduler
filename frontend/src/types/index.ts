export type Role =
  | 'super_admin'
  | 'org_admin'
  | 'maintenance_manager'
  | 'technician'
  | 'inventory_manager'
  | 'auditor';

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  org_admin: 'Organization Admin',
  maintenance_manager: 'Maintenance Manager',
  technician: 'Technician',
  inventory_manager: 'Inventory Manager',
  auditor: 'Auditor',
};

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  organization: string | null;
  status: 'active' | 'invited' | 'suspended';
  phone: string;
  jobTitle: string;
  avatarUrl: string;
  emailVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended' | 'trial';
  timezone: string;
  currency: string;
  logoUrl?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}
