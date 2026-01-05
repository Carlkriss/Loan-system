import { useAuth0 } from '@auth0/auth0-react'

export const useRole = () => {
  const { user, isAuthenticated } = useAuth0()

  const getRole = () => {
    // Check for dev mode mock user first
    const devUser = localStorage.getItem('devMockUser')
    if (devUser) {
      const mockUser = JSON.parse(devUser)
      return mockUser.role
    }

    if (!isAuthenticated || !user) {
      return null
    }

    // Auth0 custom claims are typically namespaced
    // Check common locations for role claim
    const roles = user['https://loan-system/roles'] ||
                  user['roles'] ||
                  user['role'] ||
                  []

    if (Array.isArray(roles)) {
      if (roles.includes('staff')) return 'staff'
      if (roles.includes('student')) return 'student'
      return roles[0] || null
    }

    return roles || null
  }

  const hasRole = (requiredRoles) => {
    const userRole = getRole()
    if (!userRole) return false
    
    if (Array.isArray(requiredRoles)) {
      return requiredRoles.includes(userRole)
    }
    return userRole === requiredRoles
  }

  const isStudent = () => hasRole('student')
  const isStaff = () => hasRole('staff')

  return {
    role: getRole(),
    hasRole,
    isStudent,
    isStaff
  }
}

export default useRole
