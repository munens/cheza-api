import {GameRepository} from './repository';
import {Knex} from 'knex';
import {
	CardNotFoundError,
	GameNotFoundError,
	GameDatabaseError
} from './errors';
import {BadRequestError, ConflictError} from '../../model';

describe('GameRepository', () => {
	let repository: GameRepository;
	let mockKnex: jest.Mocked<Knex>;
	let mockQueryBuilder: any;
	let mockTransaction: any;
	let mockTransactionQueryBuilder: any;

	beforeEach(() => {
		jest.clearAllMocks();
		jest.resetAllMocks();
		
		
		mockQueryBuilder = {
			where: jest.fn().mockReturnThis(),
			whereIn: jest.fn().mockReturnThis(),
			not: {
				returning: jest.fn()
			},
			returning: jest.fn().mockReturnThis(),
			insert: jest.fn().mockReturnThis(),
			update: jest.fn().mockReturnThis(),
			first: jest.fn().mockResolvedValue(null),
			then: jest.fn().mockResolvedValue(null)
		};

		
		const defaultFinalResult = {
			first: jest.fn().mockResolvedValue(null)
		};
		mockQueryBuilder.not.returning.mockReturnValue(defaultFinalResult);

		
		mockTransactionQueryBuilder = {
			where: jest.fn().mockReturnThis(),
			not: jest.fn().mockReturnThis(),
			returning: jest.fn().mockReturnThis(),
			update: jest.fn().mockResolvedValue(1),
			first: jest.fn().mockResolvedValue({ id: 1 }),
		};

		
		mockTransaction = jest.fn(() => mockTransactionQueryBuilder) as any;
		mockTransaction.commit = jest.fn().mockResolvedValue(undefined);
		mockTransaction.rollback = jest.fn().mockResolvedValue(undefined);

		
		mockKnex = jest.fn(() => mockQueryBuilder) as any;
		mockKnex.raw = jest.fn().mockResolvedValue({ rows: [{ result: 1 }] });
		mockKnex.transaction = jest.fn().mockImplementation(async (callback) => {
			if (typeof callback === 'function') {
				return await callback(mockTransaction);
			}
			return mockTransaction;
		});

		repository = new GameRepository(mockKnex);
	});

	describe('findGameById', () => {
		it('should find game by id successfully', async () => {
			const mockGame = { id: 1, gameTypeId: 1, categoryId: 2, score: 85, createdAt: new Date() };
		
			
			mockQueryBuilder.not.returning.mockReset();
			const mockFinalChain = { first: jest.fn().mockResolvedValue(mockGame) };
			mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);

			const result = await repository.findGameById(1);

			expect(mockKnex).toHaveBeenCalledWith('game');
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('id', 1);
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('deletedAt', null);
			expect(result).toEqual(mockGame);
		});

		it('should return null when game not found', async () => {
			
			const mockFinalChain = { first: jest.fn().mockResolvedValue(undefined) };
			(mockQueryBuilder.not.returning as jest.Mock).mockReturnValue(mockFinalChain);

			const result = await repository.findGameById(999);

			expect(result).toBeNull();
		});

		it('should handle database errors', async () => {
			const dbError = new Error('Database connection failed');
			
			const mockFinalChain = { first: jest.fn().mockRejectedValue(dbError) };
			(mockQueryBuilder.not.returning as jest.Mock).mockReturnValue(mockFinalChain);

			await expect(repository.findGameById(1)).rejects.toThrow(GameDatabaseError);
		});
	});

	describe('findGameTypeById', () => {
		it('should find game type by id successfully', async () => {
			const mockGameType = { id: 1, name: 'Test Game', questionCount: 5 };
			
			mockQueryBuilder.not.returning.mockReset();
			const mockFinalChain = { first: jest.fn().mockResolvedValue(mockGameType) };
			mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);

			const result = await repository.findGameTypeById(1);

			expect(mockKnex).toHaveBeenCalledWith('game_types');
			expect(result).toEqual(mockGameType);
		});

		it('should return null when game type not found', async () => {
			mockQueryBuilder.first.mockResolvedValue(undefined);

			const result = await repository.findGameTypeById(999);

			expect(result).toBeNull();
		});
	});

	describe('findCategoryById', () => {
		it('should find category by id successfully', async () => {
			const mockCategory = { id: 2, name: 'Test Category', gameTypeId: 1 };
			
			
			mockQueryBuilder.not.returning.mockReset();
			const mockFinalChain = { first: jest.fn().mockResolvedValue(mockCategory) };
			mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);

			const result = await repository.findCategoryById(2);

			expect(mockKnex).toHaveBeenCalledWith('categories');
			expect(result).toEqual(mockCategory);
		});

		it('should return null when category not found', async () => {
			mockQueryBuilder.first.mockResolvedValue(undefined);

			const result = await repository.findCategoryById(999);

			expect(result).toBeNull();
		});
	});

	describe('findCardById', () => {
		it('should find card by id successfully', async () => {
			const mockCard = { id: 4, gameId: 3, cardTemplateId: 1 };
			
			
			mockQueryBuilder.not.returning.mockReset();
			const mockFinalChain = { first: jest.fn().mockResolvedValue(mockCard) };
			mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);

			const result = await repository.findCardById(4);

			expect(mockKnex).toHaveBeenCalledWith('cards');
			expect(result).toEqual(mockCard);
		});

		it('should return null when card not found', async () => {
			mockQueryBuilder.first.mockResolvedValue(undefined);

			const result = await repository.findCardById(999);

			expect(result).toBeNull();
		});
	});

	describe('findCardsByIds', () => {
		it('should find cards by ids successfully', async () => {
			const mockCards = [
				{ id: 101, cardTemplateId: 1, gameId: 10 },
				{ id: 102, cardTemplateId: 2, gameId: 10 }
			];
			
			(mockQueryBuilder.not.returning as jest.Mock).mockResolvedValue(mockCards);

			const result = await repository.findCardsByIds([101, 102]);

			expect(mockKnex).toHaveBeenCalledWith('cards');
			expect(mockQueryBuilder.whereIn).toHaveBeenCalledWith('id', [101, 102]);
			expect(result).toEqual(mockCards);
		});

		it('should return empty array when no cards found', async () => {
			
			(mockQueryBuilder.not.returning as jest.Mock).mockResolvedValue([]);

			const result = await repository.findCardsByIds([999, 998]);

			expect(result).toEqual([]);
		});
	});

	describe('findCardScoresByGameId', () => {
		it('should find card scores by game id successfully', async () => {
			const mockCardScores = [
				{ id: 1, cardId: 101, gameId: 3, score: 1 },
				{ id: 2, cardId: 102, gameId: 3, score: 0 }
			];
			
			(mockQueryBuilder.not.returning as jest.Mock).mockResolvedValue(mockCardScores);

			const result = await repository.findCardScoresByGameId(3);

			expect(mockKnex).toHaveBeenCalledWith('card_scores');
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('gameId', 3);
			expect(result).toEqual(mockCardScores);
		});
	});

	describe('insertGame', () => {
		it('should insert game successfully', async () => {
			const mockResult = [{ id: 10 }];
			
			mockQueryBuilder.insert.mockResolvedValue(mockResult);

			const result = await repository.insertGame(1, 2);

			expect(mockKnex).toHaveBeenCalledWith('games');
			expect(mockQueryBuilder.insert).toHaveBeenCalledWith(
				expect.objectContaining({
					gameTypeId: 1,
					categoryId: 2,
					createdAt: expect.any(Date),
					updatedAt: expect.any(Date)
				}),
				['id']
			);
			expect(result).toEqual(mockResult);
		});

		it('should handle foreign key constraint errors', async () => {
			const fkError = { code: '23503', message: 'Foreign key violation' };
			mockQueryBuilder.insert.mockRejectedValue(fkError);

			await expect(repository.insertGame(999, 999)).rejects.toThrow(BadRequestError);
		});

		it('should handle unique constraint errors', async () => {
			const uniqueError = { code: '23505', message: 'Unique constraint violation' };
			mockQueryBuilder.insert.mockRejectedValue(uniqueError);

			await expect(repository.insertGame(1, 2)).rejects.toThrow(ConflictError);
		});
	});

	describe('insertCards', () => {
		it('should insert cards successfully', async () => {
			const cardParams = [
				{ cardTemplateId: 1, gameId: 10 },
				{ cardTemplateId: 2, gameId: 10 }
			];
			const mockResult = [{ id: 101 }, { id: 102 }];
			
			mockQueryBuilder.insert.mockResolvedValue(mockResult);

			const result = await repository.insertCards(cardParams);

			expect(mockKnex).toHaveBeenCalledWith('cards');
			expect(mockQueryBuilder.insert).toHaveBeenCalledWith(
				expect.arrayContaining([
					expect.objectContaining({
						cardTemplateId: 1,
						gameId: 10,
						createdAt: expect.any(Date),
						updatedAt: expect.any(Date)
					})
				]),
				['id']
			);
			expect(result).toEqual(mockResult);
		});

		it('should handle foreign key constraint errors', async () => {
			const fkError = { code: '23503', message: 'Foreign key violation' };
			mockQueryBuilder.insert.mockRejectedValue(fkError);

			await expect(repository.insertCards([{ cardTemplateId: 999, gameId: 999 }]))
				.rejects.toThrow(BadRequestError);
		});
	});

	describe('updateCardScoreByCardId', () => {

		it('should update card score successfully', async () => {
			
			mockTransactionQueryBuilder.first.mockResolvedValue({ id: 4, gameId: 3 });
			mockTransactionQueryBuilder.update.mockResolvedValue(1);

			await repository.updateCardScoreByCardId(4, 1);

			expect(mockTransactionQueryBuilder.where).toHaveBeenCalledWith('id', 4);
			expect(mockTransactionQueryBuilder.update).toHaveBeenCalledWith(
				expect.objectContaining({
					score: 1,
					updatedAt: expect.any(Date)
				})
			);
			expect(mockTransaction.commit).toHaveBeenCalled();
		});

		it('should throw CardNotFoundError when card does not exist', async () => {
			mockTransactionQueryBuilder.first.mockResolvedValue(null);

			await expect(repository.updateCardScoreByCardId(999, 1))
				.rejects.toThrow(CardNotFoundError);
			expect(mockTransaction.rollback).toHaveBeenCalled();
		});

		it('should throw BadRequestError when no card score record found', async () => {
			mockTransactionQueryBuilder.first.mockResolvedValue({ id: 4, gameId: 3 });
			mockTransactionQueryBuilder.update.mockResolvedValue(0);

			await expect(repository.updateCardScoreByCardId(4, 1))
				.rejects.toThrow(BadRequestError);
			expect(mockTransaction.rollback).toHaveBeenCalled();
		});

		it('should handle database errors and rollback', async () => {
			mockTransactionQueryBuilder.first.mockRejectedValue(new Error('Database error'));

			await expect(repository.updateCardScoreByCardId(4, 1))
				.rejects.toThrow(GameDatabaseError);
			expect(mockTransaction.rollback).toHaveBeenCalled();
		});
	});

	describe('updateGameScore', () => {

		it('should update game score successfully', async () => {
			mockTransactionQueryBuilder.first.mockResolvedValue({ id: 3, gameTypeId: 1 });

			await repository.updateGameScore(3, 85);

			expect(mockTransactionQueryBuilder.where).toHaveBeenCalledWith('id', 3);
			expect(mockTransactionQueryBuilder.update).toHaveBeenCalledWith(
				expect.objectContaining({
					score: 85,
					updatedAt: expect.any(Date)
				})
			);
			expect(mockTransaction.commit).toHaveBeenCalled();
		});

		it('should throw GameNotFoundError when game does not exist', async () => {
			mockTransactionQueryBuilder.first.mockResolvedValue(null);

			await expect(repository.updateGameScore(999, 85))
				.rejects.toThrow(GameNotFoundError);
			expect(mockTransaction.rollback).toHaveBeenCalled();
		});

		it('should handle database errors and rollback', async () => {
			mockTransactionQueryBuilder.first.mockRejectedValue(new Error('Database error'));

			await expect(repository.updateGameScore(3, 85))
				.rejects.toThrow(GameDatabaseError);
			expect(mockTransaction.rollback).toHaveBeenCalled();
		});
	});

	describe('healthCheck', () => {
		it('should return healthy status when database is accessible', async () => {
			mockKnex.raw.mockResolvedValue({ rows: [{ result: 1 }] });

			const result = await repository.healthCheck();

			expect(mockKnex.raw).toHaveBeenCalledWith('SELECT 1');
			expect(result.status).toBe('healthy');
			expect(result.timestamp).toBeInstanceOf(Date);
		});

		it('should throw GameDatabaseError when database is not accessible', async () => {
			const dbError = new Error('Connection refused');
			mockKnex.raw.mockRejectedValue(dbError);

			await expect(repository.healthCheck()).rejects.toThrow(GameDatabaseError);
		});
	});

	describe('error handling helpers', () => {
		it('should identify foreign key errors correctly', async () => {
			const postgresqlError = { code: '23503' };
			const mysqlError = { errno: 1452 };

			mockQueryBuilder.insert.mockRejectedValueOnce(postgresqlError);
			await expect(repository.insertGame(999, 999)).rejects.toThrow(BadRequestError);

			mockQueryBuilder.insert.mockRejectedValueOnce(mysqlError);
			await expect(repository.insertGame(999, 999)).rejects.toThrow(BadRequestError);
		});

		it('should identify unique constraint errors correctly', async () => {
			const postgresqlError = { code: '23505' };
			const mysqlError = { errno: 1062 };

			mockQueryBuilder.insert.mockRejectedValueOnce(postgresqlError);
			await expect(repository.insertGame(1, 2)).rejects.toThrow(ConflictError);

			mockQueryBuilder.insert.mockRejectedValueOnce(mysqlError);
			await expect(repository.insertGame(1, 2)).rejects.toThrow(ConflictError);
		});

		it('should identify connection errors correctly', async () => {
			const connectionErrors = [
				{ code: 'ECONNREFUSED' },
				{ code: 'ENOTFOUND' },
				{ code: 'ETIMEDOUT' }
			];

			for (const error of connectionErrors) {
				
				mockQueryBuilder.not.returning.mockReset();
				const mockFinalChain = { first: jest.fn().mockRejectedValue(error) };
				mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);
				await expect(repository.findGameById(1)).rejects.toThrow();
			}
		});

		it('should identify timeout errors correctly', async () => {
			const timeoutErrors = [
				{ code: 'ETIMEOUT' },
				{ message: 'Query timeout occurred' }
			];

			for (const error of timeoutErrors) {
				
				mockQueryBuilder.not.returning.mockReset();
				const mockFinalChain = { first: jest.fn().mockRejectedValue(error) };
				mockQueryBuilder.not.returning.mockReturnValue(mockFinalChain);
				await expect(repository.findGameById(1)).rejects.toThrow();
			}
		});
	});
}); 