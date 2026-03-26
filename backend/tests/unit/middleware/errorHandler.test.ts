import { Request, Response } from 'express';
import { ZodError, ZodIssue } from 'zod';
import { errorHandler } from '../../../src/middleware/errorHandler';
import { AppError, NotFoundError, BadRequestError } from '../../../src/utils/errors';

function mockRes(): Response {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res as Response;
}

describe('errorHandler', () => {
  it('should handle AppError', () => {
    const err = new AppError(422, 'Validation failed', { field: 'name' });
    const res = mockRes();

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Validation failed',
      details: { field: 'name' },
      statusCode: 422,
    });
  });

  it('should handle NotFoundError', () => {
    const err = new NotFoundError('Group not found');
    const res = mockRes();

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Group not found',
      details: undefined,
      statusCode: 404,
    });
  });

  it('should handle BadRequestError with details', () => {
    const err = new BadRequestError('Invalid input', ['field1', 'field2']);
    const res = mockRes();

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Invalid input',
      details: ['field1', 'field2'],
      statusCode: 400,
    });
  });

  it('should handle ZodError', () => {
    const issues: ZodIssue[] = [
      { code: 'too_small', minimum: 1, type: 'string', inclusive: true, exact: false, message: 'Required', path: ['name'] },
    ];
    const err = new ZodError(issues);
    const res = mockRes();

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Validation error',
      details: err.errors,
      statusCode: 400,
    });
  });

  it('should handle unknown errors as 500', () => {
    const err = new Error('Something unexpected');
    const res = mockRes();

    errorHandler(err, {} as Request, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Internal server error',
      statusCode: 500,
    });
  });
});
