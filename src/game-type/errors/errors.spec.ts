import {
	GameTypeNotFoundError,
	NoGameTypesFoundError,
	GameTypeDatabaseError
} from './errors';

describe('GameType Error Classes', () => {

	describe('GameTypeNotFoundError', () => {
		it('should create errors with correct message and name', () => {
			const error = new GameTypeNotFoundError(123);
			
			expect(error.message).toBe('Game type with ID 123 not found');
			expect(error.name).toBe('GameTypeNotFoundError');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('NoGameTypesFoundError', () => {
		it('should create errors with correct message and name', () => {
			const error = new NoGameTypesFoundError();
			
			expect(error.message).toBe('No game types found');
			expect(error.name).toBe('NoGameTypesFoundError');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('GameTypeDatabaseError', () => {
		it('should create errors with correct message and name', () => {
			const error = new GameTypeDatabaseError('findAll');
			
			expect(error.message).toBe('Database error during findAll');
			expect(error.name).toBe('GameTypeDatabaseError');
			expect(error.statusCode).toBe(500);
		});

		it('should preserve original error stack', () => {
			const originalError = new Error('Connection failed');
			originalError.stack = 'Original stack trace';
			const error = new GameTypeDatabaseError('findById', originalError);
			
			expect(error.message).toBe('Database error during findById');
			expect(error.stack).toBe(originalError.stack);
		});

		it('should work without original error', () => {
			const error = new GameTypeDatabaseError('healthCheck');
			
			expect(error.message).toBe('Database error during healthCheck');
			expect(error.name).toBe('GameTypeDatabaseError');
		});
	});
}); 