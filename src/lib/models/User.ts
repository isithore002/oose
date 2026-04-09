/**
 * OOSE Concept: Entity / Domain Model (Encapsulation)
 * 
 * User domain model encapsulates authentication and role logic.
 * Demonstrates: Encapsulation, Information Expert
 */

export type UserRole = 'passenger' | 'admin' | 'manager' | 'agent'

export class User {
  private _id: string
  private _email: string
  private _name: string
  private _role: UserRole
  private _phone?: string

  constructor(data: {
    id: string
    email: string
    name: string
    role: UserRole
    phone?: string
  }) {
    this._id = data.id
    this._email = data.email
    this._name = data.name
    this._role = data.role
    this._phone = data.phone
  }

  get id(): string { return this._id }
  get email(): string { return this._email }
  get name(): string { return this._name }
  get role(): UserRole { return this._role }
  get phone(): string | undefined { return this._phone }

  /**
   * OOSE Concept: Information Expert
   * The User knows what dashboard path it should be redirected to.
   */
  get dashboardPath(): string {
    if (this._role === 'agent') return '/dashboard/ticketagent'
    return `/dashboard/${this._role}`
  }

  /**
   * OOSE Concept: Information Expert
   * The User knows whether it has a specific permission.
   */
  private static ROLE_HIERARCHY: Record<UserRole, number> = {
    passenger: 0,
    agent: 1,
    manager: 2,
    admin: 3,
  }

  hasPermission(requiredRole: UserRole): boolean {
    return User.ROLE_HIERARCHY[this._role] >= User.ROLE_HIERARCHY[requiredRole]
  }

  /**
   * Check if user can access a given route path.
   */
  canAccessRoute(path: string): boolean {
    const ROUTE_ROLES: Record<string, UserRole[]> = {
      '/dashboard/admin':     ['admin'],
      '/dashboard/manager':   ['manager'],
      '/dashboard/ticketagent': ['agent', 'admin'],
      '/dashboard/passenger': ['passenger', 'agent', 'admin', 'manager'],
    }

    const matchedPrefix = Object.keys(ROUTE_ROLES)
      .filter(prefix => path.startsWith(prefix))
      .sort((a, b) => b.length - a.length)[0]

    if (!matchedPrefix) return true
    return ROUTE_ROLES[matchedPrefix].includes(this._role)
  }

  toJSON() {
    return {
      id: this._id,
      email: this._email,
      name: this._name,
      role: this._role,
      phone: this._phone,
      dashboard_path: this.dashboardPath,
    }
  }
}
