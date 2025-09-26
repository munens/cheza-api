import { BadRequestError, ForbiddenError, NotFoundError, InternalServerError } from '../../model';

export class InvalidTokenError extends ForbiddenError {
	constructor() {
		super('Invalid or expired authentication token');
	}
}

export class MissingTokenError extends BadRequestError {
	constructor() {
		super('Authorization token is required');
	}
}

export class UserNotFoundError extends NotFoundError {
	constructor(email: string) {
		super(`User with email '${email}' not found`);
	}
}

export class TokenVerificationError extends ForbiddenError {
	constructor(message: string = 'Token verification failed') {
		super(message);
	}
}

export class AccessControlDatabaseError extends InternalServerError {
	constructor(operation: string, originalError?: Error) {
		super(`Database error during ${operation}`, originalError);
	}
} 