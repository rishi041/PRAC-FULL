// ===========================================
// Auth Type Definitions
// ===========================================
// These interfaces define the shape of data flowing through the auth system.
// They act as contracts: "this function expects THIS shape of data."

import { Role } from '@prisma/client';

// What's stored inside a JWT token (the "payload")
// When we decode a token, we get this back
export interface TokenPayload {
  id: string;
  email: string;
  role: Role;
}

// What the register endpoint receives from the client
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// What the login endpoint receives from the client
export interface LoginInput {
  email: string;
  password: string;
}

// What we send back after successful login/register
// The client uses accessToken for API calls and refreshToken to get new access tokens
export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  accessToken: string;
  refreshToken: string;
}
