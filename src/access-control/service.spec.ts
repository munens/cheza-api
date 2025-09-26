
import { AccessControlService } from './service';
import { AccessControlRepository } from './repository';
import { Request, Response, NextFunction } from 'express';
import {
	InvalidTokenError,
	MissingTokenError,
	UserNotFoundError,
	TokenVerificationError
} from './errors';
import jwt from 'jsonwebtoken';

jest.mock('jsonwebtoken');
const mockJwt = jwt as jest.Mocked<typeof jwt>;

describe('AccessControlService', () => {
	let service: AccessControlService;
	let mockRepository: jest.Mocked<AccessControlRepository>;
	let mockRequest: Partial<Request>;
	let mockResponse: Partial<Response>;
	let mockNext: NextFunction;

	beforeEach(() => {
		jest.clearAllMocks();
		
		mockRepository = {
			findByEmail: jest.fn(),
			findById: jest.fn(),
			healthCheck: jest.fn()
		} as any;

		service = new AccessControlService(mockRepository);

		mockRequest = {
			requestId: 'test-request-id',
			get: jest.fn(),
			ip: '127.0.0.1'
		};

		mockResponse = {
			locals: {}
		};

		mockNext = jest.fn();

		// Set up environment variable
		process.env.JWT_SECRET = 'test-secret';
	});

	afterEach(() => {
		delete process.env.JWT_SECRET;
	});

	describe('userIsAuthenticated', () => {
		it('should authenticate user with valid token', async () => {
			const mockPayload = { username: 'test@example.com', userId: 1 };
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer valid-token');
			mockJwt.verify.mockReturnValue(mockPayload as any);

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockRequest.get).toHaveBeenCalledWith('Authorization');
			expect(mockJwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
			expect(mockRequest.authContext).toEqual({
				token: 'valid-token',
				payload: mockPayload
			});
			expect(mockNext).toHaveBeenCalledWith();
		});

		it('should fail when no authorization header', async () => {
			(mockRequest.get as jest.Mock).mockReturnValue(undefined);

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(MissingTokenError));
		});

		it('should fail when authorization header is not Bearer', async () => {
			(mockRequest.get as jest.Mock).mockReturnValue('Basic some-token');

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(InvalidTokenError));
		});

		it('should fail when token is empty', async () => {
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer ');

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(InvalidTokenError));
		});

		it('should fail when token verification fails', async () => {
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer invalid-token');
			mockJwt.verify.mockImplementation(() => {
				throw new jwt.JsonWebTokenError('Invalid token');
			});

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(InvalidTokenError));
		});

		it('should fail when token is expired', async () => {
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer expired-token');
			mockJwt.verify.mockImplementation(() => {
				throw new jwt.TokenExpiredError('Token expired', new Date());
			});

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(TokenVerificationError));
		});

		it('should fail when JWT secret is not configured', async () => {
			delete process.env.JWT_SECRET;
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer valid-token');

			await service.userIsAuthenticated(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(TokenVerificationError));
		});
	});

	describe('getUser', () => {
		it('should get user successfully with existing auth context', async () => {
			const mockUser = { id: '1', email: 'test@example.com', createdAt: new Date() };
			const authContext = {
				token: 'valid-token',
				payload: { username: 'test@example.com', userId: 1 }
			};
			
			mockRequest.authContext = authContext;
			mockRepository.findByEmail.mockResolvedValue(mockUser);

			await service.getUser(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockRepository.findByEmail).toHaveBeenCalledWith('test@example.com', 'test-request-id');
			expect(mockResponse.locals!.user).toBe(mockUser);
			expect(mockNext).toHaveBeenCalledWith();
		});

		it('should get user successfully by extracting token', async () => {
			const mockUser = { id: '1', email: 'test@example.com', createdAt: new Date() };
			const mockPayload = { username: 'test@example.com', userId: 1 };
			
			(mockRequest.get as jest.Mock).mockReturnValue('Bearer valid-token');
			mockJwt.verify.mockReturnValue(mockPayload as any);
			mockRepository.findByEmail.mockResolvedValue(mockUser);

			await service.getUser(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockRepository.findByEmail).toHaveBeenCalledWith('test@example.com', 'test-request-id');
			expect(mockResponse.locals!.user).toBe(mockUser);
			expect(mockNext).toHaveBeenCalledWith();
		});

		it('should fail when user not found', async () => {
			const authContext = {
				token: 'valid-token',
				payload: { username: 'nonexistent@example.com', userId: 1 }
			};
			
			mockRequest.authContext = authContext;
			mockRepository.findByEmail.mockResolvedValue(null);

			await service.getUser(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.any(UserNotFoundError));
		});

		it('should handle repository errors', async () => {
			const authContext = {
				token: 'valid-token',
				payload: { username: 'test@example.com', userId: 1 }
			};
			
			mockRequest.authContext = authContext;
			const dbError = new Error('Database connection failed');
			mockRepository.findByEmail.mockRejectedValue(dbError);

			await service.getUser(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(dbError);
		});
	});

	describe('getUserProfile', () => {
		it('should get user profile successfully', async () => {
			const mockUser = { id: '1', email: 'test@example.com', createdAt: new Date() };
			mockRepository.findByEmail.mockResolvedValue(mockUser);

			const result = await service.getUserProfile('test@example.com', 'req-123');

			expect(mockRepository.findByEmail).toHaveBeenCalledWith('test@example.com', 'req-123');
			expect(result).toBe(mockUser);
		});

		it('should throw error for invalid email format', async () => {
			await expect(service.getUserProfile('invalid-email'))
				.rejects.toThrow(UserNotFoundError);
		});

		it('should throw error when user not found', async () => {
			mockRepository.findByEmail.mockResolvedValue(null);

			await expect(service.getUserProfile('nonexistent@example.com'))
				.rejects.toThrow(UserNotFoundError);
		});
	});

	describe('getUserById', () => {
		it('should get user by ID successfully', async () => {
			const mockUser = { id: '1', email: 'test@example.com', createdAt: new Date() };
			mockRepository.findById.mockResolvedValue(mockUser);

			const result = await service.getUserById(1, 'req-123');

			expect(mockRepository.findById).toHaveBeenCalledWith(1, 'req-123');
			expect(result).toBe(mockUser);
		});

		it('should throw error for invalid user ID', async () => {
			await expect(service.getUserById(-1))
				.rejects.toThrow(UserNotFoundError);
			
			await expect(service.getUserById(0))
				.rejects.toThrow(UserNotFoundError);
		});

		it('should throw error when user not found', async () => {
			mockRepository.findById.mockResolvedValue(null);

			await expect(service.getUserById(999))
				.rejects.toThrow(UserNotFoundError);
		});
	});

	describe('verifyAndDecodeToken', () => {
		it('should verify and decode token successfully', () => {
			const mockPayload = { username: 'test@example.com', userId: 1 };
			mockJwt.verify.mockReturnValue(mockPayload as any);

			const result = service.verifyAndDecodeToken('valid-token');

			expect(mockJwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
			expect(result).toBe(mockPayload);
		});

		it('should throw InvalidTokenError for invalid token', () => {
			mockJwt.verify.mockImplementation(() => {
				throw new jwt.JsonWebTokenError('Invalid token');
			});

			expect(() => service.verifyAndDecodeToken('invalid-token'))
				.toThrow(InvalidTokenError);
		});

		it('should throw TokenVerificationError for expired token', () => {
			mockJwt.verify.mockImplementation(() => {
				throw new jwt.TokenExpiredError('Token expired', new Date());
			});

			expect(() => service.verifyAndDecodeToken('expired-token'))
				.toThrow(TokenVerificationError);
		});

		it('should throw error for invalid payload', () => {
			const invalidPayload = { userId: 1 };
			mockJwt.verify.mockReturnValue(invalidPayload as any);

			expect(() => service.verifyAndDecodeToken('token-with-invalid-payload'))
				.toThrow(InvalidTokenError);
		});
	});
});
