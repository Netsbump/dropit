import {
  ArgumentsHost,
  ConflictException,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AccessDeniedError } from '../../../shared/application/errors/access-denied.error';
import { ConflictError } from '../../../shared/application/errors/conflict.error';
import { NotFoundError } from '../../../shared/application/errors/not-found.error';
import { InvalidUuidError } from '../../../shared/utils/uuid';
import { AthleteAccessDeniedError } from '../application/errors/athlete.errors';
import { FirstNameIsRequiredError } from '../domain/athlete';
import { ExerciseNameIsRequiredError } from '../domain/personal-record-exercise';
import { ids } from '../test/fixtures';
import { AthleteExceptionFilter } from './athlete-exception.filter';

type ResponseDouble = {
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
};

const createHost = (response: ResponseDouble): ArgumentsHost =>
  ({
    switchToHttp: () => ({ getResponse: () => response }),
  }) as unknown as ArgumentsHost;

describe('AthleteExceptionFilter', () => {
  it.each([
    [
      new InvalidUuidError('not-a-uuid'),
      HttpStatus.BAD_REQUEST,
      'Invalid UUID: not-a-uuid',
    ],
    [
      new FirstNameIsRequiredError('First name is required'),
      HttpStatus.BAD_REQUEST,
      'First name is required',
    ],
    [
      new ExerciseNameIsRequiredError('Exercise name is required'),
      HttpStatus.BAD_REQUEST,
      'Exercise name is required',
    ],
    [new NotFoundError('missing'), HttpStatus.NOT_FOUND, 'missing'],
    [new ConflictError('duplicate'), HttpStatus.CONFLICT, 'duplicate'],
  ])('maps %s to the expected status', (error, status, message) => {
    const response: ResponseDouble = {
      status: vi.fn(),
      json: vi.fn(),
    };
    response.status.mockReturnValue(response);

    new AthleteExceptionFilter().catch(error, createHost(response));

    expect(response.status).toHaveBeenCalledWith(status);
    expect(response.json).toHaveBeenCalledWith({ message });
  });

  it('maps access-denied errors to a generic forbidden response', () => {
    const response: ResponseDouble = {
      status: vi.fn(),
      json: vi.fn(),
    };
    response.status.mockReturnValue(response);

    new AthleteExceptionFilter().catch(
      new AthleteAccessDeniedError(ids.user, ids.secondUser),
      createHost(response)
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(response.json).toHaveBeenCalledWith({ message: 'Access denied' });
  });

  it('preserves Nest HTTP exception messages, including validation arrays', () => {
    const response: ResponseDouble = {
      status: vi.fn(),
      json: vi.fn(),
    };
    response.status.mockReturnValue(response);

    new AthleteExceptionFilter().catch(
      new HttpException({ message: ['first', 'second'] }, 422),
      createHost(response)
    );

    expect(response.status).toHaveBeenCalledWith(422);
    expect(response.json).toHaveBeenCalledWith({ message: 'first, second' });
  });

  it('maps common Nest exceptions and unknown errors', () => {
    const response: ResponseDouble = {
      status: vi.fn(),
      json: vi.fn(),
    };
    response.status.mockReturnValue(response);
    const filter = new AthleteExceptionFilter();

    filter.catch(new NotFoundException('not found'), createHost(response));
    expect(response.status).toHaveBeenLastCalledWith(HttpStatus.NOT_FOUND);
    expect(response.json).toHaveBeenLastCalledWith({ message: 'not found' });

    filter.catch(new ConflictException('conflict'), createHost(response));
    expect(response.status).toHaveBeenLastCalledWith(HttpStatus.CONFLICT);
    expect(response.json).toHaveBeenLastCalledWith({ message: 'conflict' });

    filter.catch(new Error('database exploded'), createHost(response));
    expect(response.status).toHaveBeenLastCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR
    );
    expect(response.json).toHaveBeenLastCalledWith({
      message: 'An error occurred while processing the request',
    });
  });

  it('accepts an access-denied base error independently of the athletes error class', () => {
    const response: ResponseDouble = {
      status: vi.fn(),
      json: vi.fn(),
    };
    response.status.mockReturnValue(response);

    new AthleteExceptionFilter().catch(
      new AccessDeniedError('forbidden'),
      createHost(response)
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(response.json).toHaveBeenCalledWith({ message: 'Access denied' });
  });
});
