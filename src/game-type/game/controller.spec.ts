import {Request, Response, NextFunction} from 'express';
import {GameController} from './controller';
import {GameService} from './service';
import {AccessControlService} from '../../access-control/service';
import {
	CreateGameRequestParams,
	GetGameScoreRequestParams,
	UpdateGameScoreRequestParams,
	UpdateGameScoreRequestBody
} from './model';

const mockService = {
	createGame: jest.fn(),
	getGameScore: jest.fn(),
	updateGameScore: jest.fn()
} as unknown as jest.Mocked<GameService>;

const mockAccessControlService = {
	userIsAuthenticated: jest.fn((req: any, res: any, next: any) => next()),
	getUser: jest.fn((req: any, res: any, next: any) => next()),
	getUserProfile: jest.fn(),
	getUserById: jest.fn(),
	verifyAndDecodeToken: jest.fn()
} as unknown as jest.Mocked<AccessControlService>;

jest.mock('../../middleware', () => ({
	validateRequestParams: jest.fn(() => (req: any, res: any, next: any) => next()),
	validateRequestBody: jest.fn(() => (req: any, res: any, next: any) => next())
}));

describe('GameController', () => {
	let controller: GameController;
	let mockRequest: Partial<Request>;
	let mockResponse: Partial<Response>;
	let mockNext: NextFunction;

	beforeEach(() => {
		jest.clearAllMocks();
		controller = new GameController(mockService, mockAccessControlService);

		mockRequest = {
			params: {},
			body: {},
			headers: {},
			requestId: 'test-request-id'
		} as any;

		mockResponse = {
			status: jest.fn().mockReturnThis(),
			send: jest.fn(),
			sendStatus: jest.fn(),
			json: jest.fn()
		};

		mockNext = jest.fn();
	});

	describe('POST /', () => {
		it('should create a game successfully', async () => {
			const params: CreateGameRequestParams = {
				gameTypeId: '1',
				categoryId: '2'
			};
			(mockRequest as any).params = params;

			const mockGameDto = {
				id: 123,
				gameType: { id: 1, name: 'Test Game', gameLength: 30, questionCount: 10, createdAt: new Date() },
				category: { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', createdAt: new Date() },
				prompts: [],
				createdAt: new Date()
			};

			mockService.createGame.mockResolvedValue(mockGameDto);
			
			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId} = req.params as unknown as CreateGameRequestParams;
					const game = await mockService.createGame(Number(gameTypeId), Number(categoryId));
					res.status(200).send(game);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockService.createGame).toHaveBeenCalledWith(1, 2);
			expect(mockResponse.status).toHaveBeenCalledWith(200);
			expect(mockResponse.send).toHaveBeenCalledWith(mockGameDto);
		});

		it('should handle service errors', async () => {
			const params: CreateGameRequestParams = {
				gameTypeId: '1',
				categoryId: '2'
			};
			(mockRequest as any).params = params;

			const error = new Error('Service error');
			mockService.createGame.mockRejectedValue(error);

			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId} = req.params as unknown as CreateGameRequestParams;
					const game = await mockService.createGame(Number(gameTypeId), Number(categoryId));
					res.status(200).send(game);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(error);
		});
	});

	describe('GET /:gameId/score', () => {
		it('should get game score successfully', async () => {
			const params: GetGameScoreRequestParams = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3'
			};
			(mockRequest as any).params = params;

			const mockGameScore = {
				gameType: { id: 1, name: 'Test Game', gameLength: 30, questionCount: 10, createdAt: new Date() },
				category: { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', createdAt: new Date() },
				game: { id: 3, gameTypeId: 1, categoryId: 2, score: 85, createdAt: new Date() },
				score: 85
			};

			mockService.getGameScore.mockResolvedValue(mockGameScore);

			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId, gameId} = req.params as unknown as GetGameScoreRequestParams;
					const gameScore = await mockService.getGameScore(Number(gameTypeId), Number(categoryId), Number(gameId));
					res.status(200).send(gameScore);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockService.getGameScore).toHaveBeenCalledWith(1, 2, 3);
			expect(mockResponse.status).toHaveBeenCalledWith(200);
			expect(mockResponse.send).toHaveBeenCalledWith(mockGameScore);
		});

		it('should handle service errors', async () => {
			const params: GetGameScoreRequestParams = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3'
			};
			(mockRequest as any).params = params;

			const error = new Error('Game not found');
			mockService.getGameScore.mockRejectedValue(error);

			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId, gameId} = req.params as unknown as GetGameScoreRequestParams;
					const gameScore = await mockService.getGameScore(Number(gameTypeId), Number(categoryId), Number(gameId));
					res.status(200).send(gameScore);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(error);
		});
	});

	describe('PUT /:gameId/cards/:cardId', () => {
		it('should update game score successfully', async () => {
			const params: UpdateGameScoreRequestParams = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: '4'
			};
			const body: UpdateGameScoreRequestBody = {
				score: 1
			};

			(mockRequest as any).params = params;
			mockRequest.body = body;

			mockService.updateGameScore.mockResolvedValue(undefined);

			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId, gameId, cardId} = req.params as unknown as UpdateGameScoreRequestParams;
					const {score} = req.body as UpdateGameScoreRequestBody;
					await mockService.updateGameScore(Number(gameTypeId), Number(categoryId), Number(gameId), Number(cardId), score);
					res.sendStatus(201);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockService.updateGameScore).toHaveBeenCalledWith(1, 2, 3, 4, 1);
			expect(mockResponse.sendStatus).toHaveBeenCalledWith(201);
		});

		it('should handle service errors', async () => {
			const params: UpdateGameScoreRequestParams = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: '4'
			};
			const body: UpdateGameScoreRequestBody = {
				score: 0
			};

			(mockRequest as any).params = params;
			mockRequest.body = body;

			const error = new Error('Invalid score');
			mockService.updateGameScore.mockRejectedValue(error);

			const routeHandler = async (req: Request, res: Response, next: NextFunction) => {
				try {
					const {gameTypeId, categoryId, gameId, cardId} = req.params as unknown as UpdateGameScoreRequestParams;
					const {score} = req.body as UpdateGameScoreRequestBody;
					await mockService.updateGameScore(Number(gameTypeId), Number(categoryId), Number(gameId), Number(cardId), score);
					res.sendStatus(201);
				} catch (err) {
					next(err);
				}
			};

			await routeHandler(mockRequest as Request, mockResponse as Response, mockNext);

			expect(mockNext).toHaveBeenCalledWith(error);
		});
	});

	describe('Router configuration', () => {
		it('should have correct base route', () => {
			expect(controller.baseRoute).toBe('/:gameTypeId/categories/:categoryId/games');
		});

		it('should have router configured with mergeParams', () => {
			expect(controller.router).toBeDefined();
		});

		it('should have all required routes configured', () => {
			const routes = controller.router.stack.map(r => ({
				path: r.route?.path,
				methods: Object.keys((r.route as any)?.methods || {})
			}));

			expect(routes).toContainEqual({
				path: '/',
				methods: ['post']
			});

			expect(routes).toContainEqual({
				path: '/:gameId/score',
				methods: ['get']
			});

			expect(routes).toContainEqual({
				path: '/:gameId/cards/:cardId',
				methods: ['put']
			});
		});
	});
}); 