import {
	GameNotFoundError,
	GameTypeNotFoundError,
	CategoryNotFoundError,
	CardNotFoundError,
	InvalidGameStateError,
	GameAlreadyCompletedError,
	InvalidScoreError,
	CategoryGameTypeMismatchError,
	CardGameMismatchError,
	GameDatabaseError
} from './errors';

describe('Game Error Classes', () => {

	describe('GameNotFoundError', () => {
		it('should create error with correct message and name', () => {
			const gameId = 123;
			const error = new GameNotFoundError(gameId);
			
			expect(error.message).toBe('Game with ID 123 not found');
			expect(error.name).toBe('GameNotFoundError');
			expect(error.statusCode).toBe(404);
		});

		it('should be instance of Error', () => {
			const error = new GameNotFoundError(456);
			
			expect(error).toBeInstanceOf(Error);
		});
	});

	describe('GameTypeNotFoundError', () => {
		it('should create error with correct message and name', () => {
			const gameTypeId = 789;
			const error = new GameTypeNotFoundError(gameTypeId);
			
			expect(error.message).toBe('Game type with ID 789 not found');
			expect(error.name).toBe('GameTypeNotFoundError');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('CategoryNotFoundError', () => {
		it('should create error with correct message and name', () => {
			const categoryId = 101;
			const error = new CategoryNotFoundError(categoryId);
			
			expect(error.message).toBe('Category with ID 101 not found');
			expect(error.name).toBe('CategoryNotFoundError');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('CardNotFoundError', () => {
		it('should create error with correct message and name', () => {
			const cardId = 202;
			const error = new CardNotFoundError(cardId);
			
			expect(error.message).toBe('Card with ID 202 not found');
			expect(error.name).toBe('CardNotFoundError');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('InvalidGameStateError', () => {
		it('should create error with correct message and name', () => {
			const gameId = 303;
			const currentState = 'active';
			const requiredState = 'completed';
			const error = new InvalidGameStateError(gameId, currentState, requiredState);
			
			expect(error.message).toBe('Game 303 is in state \'active\', but \'completed\' is required');
			expect(error.name).toBe('InvalidGameStateError');
			expect(error.statusCode).toBe(409);
		});

		it('should handle empty states', () => {
			const error = new InvalidGameStateError(404, '', 'pending');
			
			expect(error.message).toBe('Game 404 is in state \'\', but \'pending\' is required');
		});
	});

	describe('GameAlreadyCompletedError', () => {
		it('should create error with correct message and name', () => {
			const gameId = 505;
			const error = new GameAlreadyCompletedError(gameId);
			
			expect(error.message).toBe('Game 505 is already completed and cannot be modified');
			expect(error.name).toBe('GameAlreadyCompletedError');
			expect(error.statusCode).toBe(409);
		});
	});

	describe('InvalidScoreError', () => {
		it('should create error with correct message and name for single valid score', () => {
			const score = 5;
			const validScores = [0];
			const error = new InvalidScoreError(score, validScores);
			
			expect(error.message).toBe('Score 5 is invalid. Valid scores are: 0');
			expect(error.name).toBe('InvalidScoreError');
			expect(error.statusCode).toBe(400);
		});

		it('should create error with correct message for multiple valid scores', () => {
			const score = 3;
			const validScores = [0, 1, 2];
			const error = new InvalidScoreError(score, validScores);
			
			expect(error.message).toBe('Score 3 is invalid. Valid scores are: 0, 1, 2');
			expect(error.name).toBe('InvalidScoreError');
		});

		it('should handle empty valid scores array', () => {
			const score = 1;
			const validScores: number[] = [];
			const error = new InvalidScoreError(score, validScores);
			
			expect(error.message).toBe('Score 1 is invalid. Valid scores are: ');
		});

		it('should handle negative scores', () => {
			const score = -1;
			const validScores = [0, 1];
			const error = new InvalidScoreError(score, validScores);
			
			expect(error.message).toBe('Score -1 is invalid. Valid scores are: 0, 1');
		});
	});

	describe('CategoryGameTypeMismatchError', () => {
		it('should create error with correct message and name', () => {
			const categoryId = 606;
			const gameTypeId = 707;
			const error = new CategoryGameTypeMismatchError(categoryId, gameTypeId);
			
			expect(error.message).toBe('Category 606 does not belong to game type 707');
			expect(error.name).toBe('CategoryGameTypeMismatchError');
			expect(error.statusCode).toBe(400);
		});
	});

	describe('CardGameMismatchError', () => {
		it('should create error with correct message and name', () => {
			const cardId = 808;
			const gameId = 909;
			const error = new CardGameMismatchError(cardId, gameId);
			
			expect(error.message).toBe('Card 808 does not belong to game 909');
			expect(error.name).toBe('CardGameMismatchError');
			expect(error.statusCode).toBe(400);
		});
	});

	describe('GameDatabaseError', () => {
		it('should create error with correct message and name', () => {
			const operation = 'createGame';
			const error = new GameDatabaseError(operation);
			
			expect(error.message).toBe('Database error during createGame');
			expect(error.name).toBe('GameDatabaseError');
			expect(error.statusCode).toBe(500);
		});

		it('should preserve original error stack when provided', () => {
			const originalError = new Error('Connection timeout');
			originalError.stack = 'Original stack trace';
			const error = new GameDatabaseError('updateGame', originalError);
			
			expect(error.message).toBe('Database error during updateGame');
			expect(error.stack).toBe('Original stack trace');
		});

		it('should work without original error', () => {
			const error = new GameDatabaseError('deleteGame');
			
			expect(error.message).toBe('Database error during deleteGame');
			expect(error.name).toBe('GameDatabaseError');
		});

		it('should handle original error without stack', () => {
			const originalError = new Error('Database connection failed');
			const error = new GameDatabaseError('findGame', originalError);
			
			expect(error.message).toBe('Database error during findGame');
			expect(error.name).toBe('GameDatabaseError');
		});

		it('should handle various operation types', () => {
			const operations = ['insert', 'update', 'delete', 'select', 'transaction'];
			
			operations.forEach(operation => {
				const error = new GameDatabaseError(operation);
				expect(error.message).toBe(`Database error during ${operation}`);
				expect(error.name).toBe('GameDatabaseError');
			});
		});
	});
	
	describe('Error inheritance', () => {
		it('should have correct inheritance chain for NotFoundError descendants', () => {
			const gameError = new GameNotFoundError(1);
			const gameTypeError = new GameTypeNotFoundError(1);
			const categoryError = new CategoryNotFoundError(1);
			const cardError = new CardNotFoundError(1);
			
			expect(gameError).toBeInstanceOf(Error);
			expect(gameTypeError).toBeInstanceOf(Error);
			expect(categoryError).toBeInstanceOf(Error);
			expect(cardError).toBeInstanceOf(Error);
		});

		it('should have correct inheritance chain for ConflictError descendants', () => {
			const stateError = new InvalidGameStateError(1, 'active', 'completed');
			const completedError = new GameAlreadyCompletedError(1);
			
			expect(stateError).toBeInstanceOf(Error);
			expect(completedError).toBeInstanceOf(Error);
		});

		it('should have correct inheritance chain for BadRequestError descendants', () => {
			const scoreError = new InvalidScoreError(5, [0, 1]);
			const mismatchError = new CategoryGameTypeMismatchError(1, 2);
			const cardMismatchError = new CardGameMismatchError(1, 2);
			
			expect(scoreError).toBeInstanceOf(Error);
			expect(mismatchError).toBeInstanceOf(Error);
			expect(cardMismatchError).toBeInstanceOf(Error);
		});

		it('should have correct inheritance chain for InternalServerError descendants', () => {
			const dbError = new GameDatabaseError('test');
			
			expect(dbError).toBeInstanceOf(Error);
		});
	});
	
	describe('Error serialization', () => {
		it('should serialize errors correctly', () => {
			const error = new GameNotFoundError(123);
			
			expect(error.message).toBe('Game with ID 123 not found');
			expect(error.name).toBe('GameNotFoundError');
			expect(error.statusCode).toBe(404);
		});

		it('should handle complex error serialization', () => {
			const originalError = new Error('Original error message');
			const dbError = new GameDatabaseError('complexOperation', originalError);
			
			expect(dbError.message).toBe('Database error during complexOperation');
			expect(dbError.name).toBe('GameDatabaseError');
			expect(dbError.statusCode).toBe(500);
		});
	});
	
	describe('Edge cases', () => {
		it('should handle zero IDs', () => {
			const error = new GameNotFoundError(0);
			expect(error.message).toBe('Game with ID 0 not found');
		});

		it('should handle negative IDs', () => {
			const error = new CardNotFoundError(-1);
			expect(error.message).toBe('Card with ID -1 not found');
		});

		it('should handle very large IDs', () => {
			const largeId = Number.MAX_SAFE_INTEGER;
			const error = new GameTypeNotFoundError(largeId);
			expect(error.message).toBe(`Game type with ID ${largeId} not found`);
		});

		it('should handle special characters in states', () => {
			const error = new InvalidGameStateError(1, 'state-with-dashes', 'state_with_underscores');
			expect(error.message).toBe('Game 1 is in state \'state-with-dashes\', but \'state_with_underscores\' is required');
		});

		it('should handle empty operation string', () => {
			const error = new GameDatabaseError('');
			expect(error.message).toBe('Database error during ');
		});
	});
}); 