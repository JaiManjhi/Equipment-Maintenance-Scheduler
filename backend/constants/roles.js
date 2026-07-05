export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  ORG_ADMIN: 'org_admin',
  MAINTENANCE_MANAGER: 'maintenance_manager',
  TECHNICIAN: 'technician',
  INVENTORY_MANAGER: 'inventory_manager',
  AUDITOR: 'auditor',
});

export const ROLE_LIST = Object.values(ROLES);

// Roles an org admin is allowed to assign when inviting users
export const ORG_ASSIGNABLE_ROLES = Object.freeze([
  ROLES.ORG_ADMIN,
  ROLES.MAINTENANCE_MANAGER,
  ROLES.TECHNICIAN,
  ROLES.INVENTORY_MANAGER,
  ROLES.AUDITOR,
]);

export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.ORG_ADMIN]: 'Organization Admin',
  [ROLES.MAINTENANCE_MANAGER]: 'Maintenance Manager',
  [ROLES.TECHNICIAN]: 'Technician',
  [ROLES.INVENTORY_MANAGER]: 'Inventory Manager',
  [ROLES.AUDITOR]: 'Auditor',
});
