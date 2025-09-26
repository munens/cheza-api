import {NotFoundError, InternalServerError} from '../../model/';

export class GameTypeNotFoundError extends NotFoundError {
	constructor(gameTypeId: number) {
		super(`Game type with ID ${gameTypeId} not found`);
		this.name = 'GameTypeNotFoundError';
	}
}

export class NoGameTypesFoundError extends NotFoundError {
	constructor() {
		super('No game types found');
		this.name = 'NoGameTypesFoundError';
	}
}

export class GameTypeDatabaseError extends InternalServerError {
	constructor(operation: string, originalError?: Error) {
		super(`Database error during ${operation}`);
		this.name = 'GameTypeDatabaseError';
		if (originalError && originalError.stack) {
			Object.defineProperty(this, 'stack', {
				value: originalError.stack,
				writable: true,
				configurable: true
			});
		}
	}
} 