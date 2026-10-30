import type { Role, User } from '../types/index.ts'

// TEMPORARY: a fake login until the real one (POST /auth/login) exists.
// The rest of the app only calls the functions below, so the real login only changes this file.
// The browser remembers which fake user is logged in, so a page reload keeps you logged in.

const fakeUsers: Record<Role, User> = {
  STUDENT: {
    id: 'fake-student',
    email: 'maya@mail.ugm.ac.id',
    name: 'Maya Chen',
    role: 'STUDENT',
    studentNumber: '22/498765/PA/21456',
    programme: 'Computer Science',
  },
  ADMIN: {
    id: 'fake-admin',
    email: 'rizky@ugm.ac.id',
    name: 'Rizky Pratama',
    role: 'ADMIN',
    studentNumber: null,
    programme: null,
  },
  FACULTY_ADMIN: {
    id: 'fake-faculty-admin',
    email: 'sari@ugm.ac.id',
    name: 'Sari Wulandari',
    role: 'FACULTY_ADMIN',
    studentNumber: null,
    programme: null,
  },
}

const storageKey = 'artefak-ta-fake-session'

export function listFakeUsers(): User[] {
  return Object.values(fakeUsers)
}

export function getCurrentUser(): User | null {
  try {
    const role = localStorage.getItem(storageKey)
    return role && Object.hasOwn(fakeUsers, role) ? fakeUsers[role as Role] : null
  } catch {
    // The browser can block storage (e.g. some private windows); then nobody is logged in.
    return null
  }
}

export function loginAs(role: Role): User {
  try {
    localStorage.setItem(storageKey, role)
  } catch {
    // Without storage the login still works, it just won't survive a reload.
  }
  return fakeUsers[role]
}

export function logout(): void {
  try {
    localStorage.removeItem(storageKey)
  } catch {
    // Nothing was stored, so there is nothing to remove.
  }
}
