import { AppError, NotFoundError, UnauthorizedError, ForbiddenError, BadRequestError } from '../../../src/utils/errors';

describe('Error Classes', () => {
  it('AppError should set statusCode and message', () => {
    const err = new AppError(422, 'Test error', { field: 'x' });
    expect(err.statusCode).toBe(422);
    expect(err.message).toBe('Test error');
    expect(err.details).toEqual({ field: 'x' });
    expect(err.name).toBe('AppError');
  });

  it('NotFoundError should default message', () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Resource not found');
  });

  it('NotFoundError should accept custom message', () => {
    const err = new NotFoundError('Custom not found');
    expect(err.message).toBe('Custom not found');
  });

  it('UnauthorizedError should default message', () => {
    const err = new UnauthorizedError();
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Unauthorized');
  });

  it('UnauthorizedError should accept custom message', () => {
    const err = new UnauthorizedError('Custom unauth');
    expect(err.message).toBe('Custom unauth');
  });

  it('ForbiddenError should default message', () => {
    const err = new ForbiddenError();
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe('Forbidden');
  });

  it('ForbiddenError should accept custom message', () => {
    const err = new ForbiddenError('Custom forbidden');
    expect(err.message).toBe('Custom forbidden');
  });

  it('BadRequestError should default message', () => {
    const err = new BadRequestError();
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Bad request');
  });

  it('BadRequestError should accept custom message and details', () => {
    const err = new BadRequestError('Custom bad', ['detail']);
    expect(err.message).toBe('Custom bad');
    expect(err.details).toEqual(['detail']);
  });
});
