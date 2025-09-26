import {GameTypeRepository} from './repository';
import {Knex} from 'knex';
import {GameTypeDatabaseError} from './errors';

describe('GameTypeRepository', () => {
	let repository: GameTypeRepository;
	let mockKnex: jest.Mocked<Knex>;
	let mockQueryBuilder: any;

	beforeEach(() => {
		mockQueryBuilder = {
			where: jest.fn().mockReturnThis(),
			not: {
				returning: jest.fn()
			},
			first: jest.fn(),
		};

		mockKnex = jest.fn(() => mockQueryBuilder) as any;
		mockKnex.raw = jest.fn();

		repository = new GameTypeRepository(mockKnex);
	});

	describe('find', () => {
		it('should return all non-deleted game types', async () => {
			const mockGameTypes = [
				{id: 1, name: 'Type 1', questionCount: 10, gameLength: 30, createdAt: new Date()},
				{id: 2, name: 'Type 2', questionCount: 15, gameLength: 45, createdAt: new Date()}
			];

			mockQueryBuilder.not.returning.mockResolvedValue(mockGameTypes);

			const result = await repository.find();

			expect(mockKnex).toHaveBeenCalledWith('game_types');
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('deletedAt', null);
			expect(mockQueryBuilder.not.returning).toHaveBeenCalledWith(['deletedAt']);
			expect(result).toEqual(mockGameTypes);
		});

		it('should handle database errors', async () => {
			const error = new Error('Database connection failed') as any;
			error.code = 'ECONNREFUSED';

			mockQueryBuilder.not.returning.mockRejectedValue(error);

			await expect(repository.find()).rejects.toThrow('Database connection failed during find');
		});

		it('should wrap unknown errors in GameTypeDatabaseError', async () => {
			const error = new Error('Unknown database error');
			mockQueryBuilder.not.returning.mockRejectedValue(error);

			await expect(repository.find()).rejects.toThrow(GameTypeDatabaseError);
		});
	});

	describe('findById', () => {
		it('should return game type by id', async () => {
			const mockGameType = {id: 1, name: 'Type 1', questionCount: 10, gameLength: 30, createdAt: new Date()};
			
			// For findById, we need to mock the chain: .not.returning().first()
			mockQueryBuilder.not.returning.mockReturnValue({
				first: jest.fn().mockResolvedValue(mockGameType)
			});

			const result = await repository.findById(1);

			expect(mockKnex).toHaveBeenCalledWith('game_types');
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('id', 1);
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('deletedAt', null);
			expect(mockQueryBuilder.not.returning).toHaveBeenCalledWith(['deletedAt']);
			expect(result).toEqual(mockGameType);
		});

		it('should return null when game type not found', async () => {
			mockQueryBuilder.not.returning.mockReturnValue({
				first: jest.fn().mockResolvedValue(undefined)
			});

			const result = await repository.findById(999);

			expect(result).toBeNull();
		});
	});

	describe('constructor', () => {
		it('should initialize with correct table name', () => {
			expect(repository['tableName']).toBe('game_types');
		});
	});
}); 