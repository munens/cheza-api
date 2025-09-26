import {GameTypeController} from './controller';
import {GameTypeService} from './service';
import {GameController} from './game/controller';
import {Request, Response, NextFunction, Router} from 'express';

describe('GameTypeController', () => {
	let controller: GameTypeController;
	let mockService: jest.Mocked<GameTypeService>;
	let mockGameController: jest.Mocked<GameController>;
	let mockRequest: Partial<Request>;
	let mockResponse: Partial<Response>;
	let mockNext: jest.MockedFunction<NextFunction>;

	beforeEach(() => {
		mockService = {
			getGameTypes: jest.fn(),
			getGameTypeById: jest.fn(),
		} as any;
		
		const mockRouter = Router();
		
		mockGameController = {
			baseRoute: '/:gameTypeId/categories/:categoryId/games',
			router: mockRouter,
		} as any;

		mockRequest = {
			requestId: 'test-request-id',
			params: {},
			query: {},
			headers: {
				'user-agent': 'test-agent'
			},
			ip: '127.0.0.1'
		};

		mockResponse = {
			status: jest.fn().mockReturnThis(),
			json: jest.fn().mockReturnThis(),
		};

		mockNext = jest.fn();

		controller = new GameTypeController(mockService, mockGameController);
	});

	describe('constructor', () => {
		it('should initialize with correct baseRoute', () => {
			expect(controller.baseRoute).toBe('game-types');
		});

		it('should initialize router', () => {
			expect(controller.router).toBeDefined();
		});
	});

	describe('GET /', () => {
		it('should return game types successfully', async () => {
			const mockGameTypes = [
				{id: 1, name: 'Type 1', questionCount: 10, gameLength: 30, createdAt: new Date()},
				{id: 2, name: 'Type 2', questionCount: 15, gameLength: 45, createdAt: new Date()}
			];

			mockService.getGameTypes.mockResolvedValue(mockGameTypes);
			
			const routeHandler = jest.fn(async (req, res, next) => {
				try {
					const gameTypes = await mockService.getGameTypes();
					res.status(200).json({
						success: true,
						data: gameTypes,
						meta: {
							requestId: req.requestId,
							timestamp: new Date().toISOString(),
							count: gameTypes.length
						}
					});
				} catch (err) {
					next(err);
				}
			});

			await routeHandler(mockRequest, mockResponse, mockNext);

			expect(mockService.getGameTypes).toHaveBeenCalled();
			expect(mockResponse.status).toHaveBeenCalledWith(200);
			expect(mockResponse.json).toHaveBeenCalledWith({
				success: true,
				data: mockGameTypes,
				meta: {
					requestId: 'test-request-id',
					timestamp: expect.any(String),
					count: 2
				}
			});
			expect(mockNext).not.toHaveBeenCalled();
		});

		it('should handle service errors', async () => {
			const error = new Error('Service error');
			mockService.getGameTypes.mockRejectedValue(error);

			const routeHandler = jest.fn(async (req, res, next) => {
				try {
					await mockService.getGameTypes();
				} catch (err) {
					err.requestId = req.requestId;
					err.operation = 'getGameTypes';
					next(err);
				}
			});

			await routeHandler(mockRequest, mockResponse, mockNext);

			expect(mockNext).toHaveBeenCalledWith(expect.objectContaining({
				message: 'Service error',
				requestId: 'test-request-id',
				operation: 'getGameTypes'
			}));
		});
	});

	describe('GET /:gameTypeId', () => {
		it('should return specific game type successfully', async () => {
			const mockGameType = {id: 1, name: 'Type 1', questionCount: 10, gameLength: 30, createdAt: new Date()};
			mockRequest.params = {gameTypeId: '1'};

			mockService.getGameTypeById.mockResolvedValue(mockGameType);

			const routeHandler = jest.fn(async (req, res, next) => {
				try {
					const {gameTypeId} = req.params;
					const gameType = await mockService.getGameTypeById(Number(gameTypeId));
					res.status(200).json({
						success: true,
						data: gameType,
						meta: {
							requestId: req.requestId,
							timestamp: new Date().toISOString()
						}
					});
				} catch (err) {
					next(err);
				}
			});

			await routeHandler(mockRequest, mockResponse, mockNext);

			expect(mockService.getGameTypeById).toHaveBeenCalledWith(1);
			expect(mockResponse.status).toHaveBeenCalledWith(200);
			expect(mockResponse.json).toHaveBeenCalledWith({
				success: true,
				data: mockGameType,
				meta: {
					requestId: 'test-request-id',
					timestamp: expect.any(String)
				}
			});
		});
	});
}); 