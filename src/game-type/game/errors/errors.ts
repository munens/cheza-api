import {NotFoundError, ConflictError, BadRequestError, InternalServerError} from '../../../model';

export class GameNotFoundError extends NotFoundError {
	constructor(gameId: number) {
		super(`Game with ID ${gameId} not found`);
		this.name = 'GameNotFoundError';
	}
}

export class GameTypeNotFoundError extends NotFoundError {
	constructor(gameTypeId: number) {
		super(`Game type with ID ${gameTypeId} not found`);
		this.name = 'GameTypeNotFoundError';
	}
}

export class CategoryNotFoundError extends NotFoundError {
	constructor(categoryId: number) {
		super(`Category with ID ${categoryId} not found`);
		this.name = 'CategoryNotFoundError';
	}
}

export class CardNotFoundError extends NotFoundError {
	constructor(cardId: number) {
		super(`Card with ID ${cardId} not found`);
		this.name = 'CardNotFoundError';
	}
}

export class InvalidGameStateError extends ConflictError {
	constructor(gameId: number, currentState: string, requiredState: string) {
		super(`Game ${gameId} is in state '${currentState}', but '${requiredState}' is required`);
		this.name = 'InvalidGameStateError';
	}
}

export class GameAlreadyCompletedError extends ConflictError {
	constructor(gameId: number) {
		super(`Game ${gameId} is already completed and cannot be modified`);
		this.name = 'GameAlreadyCompletedError';
	}
}

export class InvalidScoreError extends BadRequestError {
	constructor(score: number, validScores: number[]) {
		super(`Score ${score} is invalid. Valid scores are: ${validScores.join(', ')}`);
		this.name = 'InvalidScoreError';
	}
}

export class CategoryGameTypeMismatchError extends BadRequestError {
	constructor(categoryId: number, gameTypeId: number) {
		super(`Category ${categoryId} does not belong to game type ${gameTypeId}`);
		this.name = 'CategoryGameTypeMismatchError';
	}
}

export class CardGameMismatchError extends BadRequestError {
	constructor(cardId: number, gameId: number) {
		super(`Card ${cardId} does not belong to game ${gameId}`);
		this.name = 'CardGameMismatchError';
	}
}

export class GameDatabaseError extends InternalServerError {
	constructor(operation: string, originalError?: Error) {
		super(`Database error during ${operation}`);
		this.name = 'GameDatabaseError';
		if (originalError && originalError.stack) {
			Object.defineProperty(this, 'stack', {
				value: originalError.stack,
				writable: true,
				configurable: true
			});
		}
	}
} 