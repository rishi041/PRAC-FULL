// ===========================================
// Swagger / OpenAPI Configuration
// ===========================================
// Swagger auto-generates interactive API documentation.
// Visit http://localhost:5000/api-docs to see it.
//
// HOW IT WORKS:
// 1. We define the API spec here (title, version, auth scheme)
// 2. swagger-jsdoc scans our route files for JSDoc comments
// 3. swagger-ui-express serves the documentation as a web page
//
// You can test API endpoints directly from the Swagger UI page!

import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0', // OpenAPI specification version
    info: {
      title: 'Auth + Document Management API',
      version: '1.0.0',
      description:
        'A production-ready REST API with JWT authentication, role-based authorization, and document management.',
    },
    servers: [
      {
        url: '/api/v1',
        description: 'API v1',
      },
    ],
    // Define the Bearer token auth scheme
    // This adds the "Authorize" button in Swagger UI
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        // Reusable schema definitions for request/response bodies
        RegisterInput: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'john@example.com' },
            password: { type: 'string', minLength: 6, example: 'password123' },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'john@example.com' },
            password: { type: 'string', example: 'password123' },
          },
        },
        RefreshTokenInput: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['USER', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Document: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            fileName: { type: 'string' },
            mimeType: { type: 'string' },
            fileSize: { type: 'integer' },
            userId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            statusCode: { type: 'integer' },
            message: { type: 'string' },
          },
        },
      },
    },
    // Define API paths (endpoints)
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RegisterInput' },
              },
            },
          },
          responses: {
            201: { description: 'User registered successfully' },
            409: { description: 'Email already exists' },
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login with email and password',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginInput' },
              },
            },
          },
          responses: {
            200: { description: 'Login successful, returns tokens' },
            401: { description: 'Invalid credentials' },
          },
        },
      },
      '/auth/refresh-token': {
        post: {
          tags: ['Auth'],
          summary: 'Refresh access token',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshTokenInput' },
              },
            },
          },
          responses: {
            200: { description: 'New tokens returned' },
            401: { description: 'Invalid refresh token' },
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout (invalidate refresh token)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshTokenInput' },
              },
            },
          },
          responses: {
            200: { description: 'Logged out successfully' },
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['User'],
          summary: 'Get current user profile',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'User profile returned' },
            401: { description: 'Not authenticated' },
          },
        },
      },
      '/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'Get all users (ADMIN only)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of all users' },
            403: { description: 'Forbidden - ADMIN role required' },
          },
        },
      },
      '/documents': {
        get: {
          tags: ['Documents'],
          summary: 'Get current user documents (paginated)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Paginated document list' },
          },
        },
        post: {
          tags: ['Documents'],
          summary: 'Upload a document',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    document: { type: 'string', format: 'binary' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Document uploaded successfully' },
            400: { description: 'No file or invalid file type' },
          },
        },
      },
      '/documents/admin/all': {
        get: {
          tags: ['Admin'],
          summary: 'Get all documents from all users (ADMIN only)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Paginated document list (all users)' },
            403: { description: 'Forbidden - ADMIN role required' },
          },
        },
      },
      '/documents/{id}': {
        get: {
          tags: ['Documents'],
          summary: 'Download a document',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            200: { description: 'File downloaded' },
            404: { description: 'Document not found' },
            403: { description: 'Not the document owner' },
          },
        },
        delete: {
          tags: ['Documents'],
          summary: 'Delete a document',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            200: { description: 'Document deleted' },
            404: { description: 'Document not found' },
            403: { description: 'Not the document owner' },
          },
        },
      },
    },
  },
  apis: [], // We defined paths inline above, so no need to scan files
};

export const swaggerSpec = swaggerJsdoc(options);
