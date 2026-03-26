import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../../../src/middleware/validate';

function mockReq(body: unknown = {}, params: unknown = {}, query: unknown = {}): Request {
  return { body, params, query } as Request;
}

function mockRes(): Response {
  return {} as Response;
}

describe('validate middleware', () => {
  const schema = z.object({
    name: z.string().min(1).max(255),
    amount: z.number().positive(),
  });

  it('should pass validation and replace req.body with parsed data', () => {
    const req = mockReq({ name: 'Test', amount: 100 });
    const next: NextFunction = jest.fn();

    validate(schema)(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Test', amount: 100 });
  });

  it('should call next with ZodError for invalid body', () => {
    const req = mockReq({ name: '', amount: -5 });
    const next: NextFunction = jest.fn();

    validate(schema)(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(z.ZodError));
  });

  it('should validate params', () => {
    const paramSchema = z.object({ id: z.string().uuid() });
    const req = mockReq({}, { id: '550e8400-e29b-41d4-a716-446655440000' });
    const next: NextFunction = jest.fn();

    validate(paramSchema, 'params')(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should fail for invalid params', () => {
    const paramSchema = z.object({ id: z.string().uuid() });
    const req = mockReq({}, { id: 'not-a-uuid' });
    const next: NextFunction = jest.fn();

    validate(paramSchema, 'params')(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(z.ZodError));
  });

  it('should validate query params', () => {
    const querySchema = z.object({ page: z.coerce.number().positive() });
    const req = mockReq({}, {}, { page: '5' });
    const next: NextFunction = jest.fn();

    validate(querySchema, 'query')(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
    expect(req.query).toEqual({ page: 5 });
  });

  it('should handle optional fields with defaults', () => {
    const schemaWithDefaults = z.object({
      name: z.string().min(1),
      category: z.string().default('general'),
    });
    const req = mockReq({ name: 'Test' });
    const next: NextFunction = jest.fn();

    validate(schemaWithDefaults)(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Test', category: 'general' });
  });
});
