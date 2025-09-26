import { AccessControlRepository } from './repository';
import { AccessControlDatabaseError, UserNotFoundError } from './errors';
import { Knex } from 'knex';

describe('AccessControlRepository', () => {
	let repository: AccessControlRepository;
	let mockKnex: jest.Mocked<Knex>;
	let mockQueryBuilder: any;

	beforeEach(() => {
		jest.clearAllMocks();

		// Create mock query builder
		mockQueryBuilder = {
			select: jest.fn().mockReturnThis(),
			where: jest.fn().mockReturnThis(),
			first: jest.fn().mockResolvedValue(null)
		};

		// Create mock knex
		mockKnex = jest.fn(() => mockQueryBuilder) as any;
		mockKnex.raw = jest.fn().mockResolvedValue({ rows: [{ result: 1 }] });

		repository = new AccessControlRepository(mockKnex);
	});

	describe('constructor', () => {
		it('should initialize with correct table name', () => {
			expect((repository as any).tableName).toBe('users');
		});
	});

	describe('findByEmail', () => {
		it('should find user by email successfully', async () => {
			const mockUser = {
				id: 1,
				email: 'test@example.com',
				createdAt: new Date()
			};
			mockQueryBuilder.first.mockResolvedValue(mockUser);

			const result = await repository.findByEmail('test@example.com', 'req-123');

			expect(mockKnex).toHaveBeenCalledWith('users');
			expect(mockQueryBuilder.select).toHaveBeenCalledWith(['id', 'email', 'createdAt']);
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('email', 'test@example.com');
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('deletedAt', null);
			expect(result).toEqual(mockUser);
		});

		it('should return null when user not found', async () => {
			mockQueryBuilder.first.mockResolvedValue(undefined);

			const result = await repository.findByEmail('nonexistent@example.com');

			expect(result).toBeNull();
		});

		it('should handle database errors', async () => {
			const dbError = new Error('Connection failed');
			mockQueryBuilder.first.mockRejectedValue(dbError);

			await expect(repository.findByEmail('test@example.com'))
				.rejects.toThrow(AccessControlDatabaseError);
		});

		it('should handle connection errors specifically', async () => {
			const connectionError = { code: 'ECONNREFUSED', message: 'Connection refused' };
			mockQueryBuilder.first.mockRejectedValue(connectionError);

			await expect(repository.findByEmail('test@example.com'))
				.rejects.toThrow(AccessControlDatabaseError);
		});

		it('should handle timeout errors specifically', async () => {
			const timeoutError = { code: 'ETIMEOUT', message: 'Query timeout' };
			mockQueryBuilder.first.mockRejectedValue(timeoutError);

			await expect(repository.findByEmail('test@example.com'))
				.rejects.toThrow(AccessControlDatabaseError);
		});
	});

	describe('findById', () => {
		it('should find user by id successfully', async () => {
			const mockUser = {
				id: 1,
				email: 'test@example.com',
				createdAt: new Date()
			};
			mockQueryBuilder.first.mockResolvedValue(mockUser);

			const result = await repository.findById(1, 'req-123');

			expect(mockKnex).toHaveBeenCalledWith('users');
			expect(mockQueryBuilder.select).toHaveBeenCalledWith(['id', 'email', 'createdAt']);
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('id', 1);
			expect(mockQueryBuilder.where).toHaveBeenCalledWith('deletedAt', null);
			expect(result).toEqual(mockUser);
		});

		it('should return null when user not found', async () => {
			mockQueryBuilder.first.mockResolvedValue(undefined);

			const result = await repository.findById(999);

			expect(result).toBeNull();
		});

		it('should handle database errors', async () => {
			const dbError = new Error('Database connection failed');
			mockQueryBuilder.first.mockRejectedValue(dbError);

			await expect(repository.findById(1))
				.rejects.toThrow(AccessControlDatabaseError);
		});
	});
	
}); 