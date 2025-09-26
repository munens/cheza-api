import {Router} from 'express';
import {Request} from 'express';
import {
	validateRequestBody,
	validateRequestParams
} from '../../middleware';
import {
	logControllerError,
	logControllerSuccess
} from '../../middleware/logging';
import {
	createGameParamsSchema,
	getGameScoreParamsSchema,
	updateGameScoreParamsSchema,
	updateGameScoreRequestBodySchema
} from './schemas';
import {
	CreateGameRequestParams,
	GetGameScoreRequestParams,
	UpdateGameScoreRequestParams,
	UpdateGameScoreRequestBody
} from './model';
import {BaseController} from '../../model';
import {GameService} from './service';
import {AccessControlService} from '../../access-control/service';

export class GameController extends BaseController {
	readonly baseRoute = '/:gameTypeId/categories/:categoryId/games';
	readonly router: Router = Router({mergeParams: true});

	constructor(protected readonly service: GameService, protected readonly accessControlService: AccessControlService) {
		super();

		this.initRoutes();
	}

	protected initRoutes(): void {

		this.router.post('/',
			this.accessControlService.userIsAuthenticated<CreateGameRequestParams>,
			validateRequestParams<CreateGameRequestParams>(createGameParamsSchema),
			async (req: Request<CreateGameRequestParams>, res, next) => {
				const startTime = Date.now();
				const operation = 'createGame';
				
				try {
					const {gameTypeId, categoryId} = req.params;
					const game = await  this.service.createGame(Number(gameTypeId), Number(categoryId));

					logControllerSuccess('Successfully created game', {
						requestId: req.requestId,
						operation,
						duration: Date.now() - startTime,
						data: game
					});

					res.status(200).json({
						success: true,
						data: game,
						meta: {
							requestId: req.requestId,
							timestamp: new Date().toISOString()
						}
					});
				} catch (err) {
					logControllerError(err, {
						requestId: req.requestId,
						operation,
						params: req.params,
						duration: Date.now() - startTime
					});
					
					err.requestId = req.requestId;
					err.operation = operation;
					err.params = req.params;
					next(err);
				}
			});

		this.router.get(
			'/:gameId/score',
			validateRequestParams<GetGameScoreRequestParams>(getGameScoreParamsSchema),
			async (req: Request<GetGameScoreRequestParams>, res, next) => {
				const startTime = Date.now();
				const operation = 'getGameScore';
				
				try {
					const {gameTypeId, categoryId, gameId} = req.params;
					const gameScore = await this.service.getGameScore(Number(gameTypeId), Number(categoryId), Number(gameId));

					logControllerSuccess('Successfully fetched game score', {
						requestId: req.requestId,
						operation,
						duration: Date.now() - startTime,
						data: gameScore
					});

					res.status(200).json({
						success: true,
						data: gameScore,
						meta: {
							requestId: req.requestId,
							timestamp: new Date().toISOString()
						}
					});
				} catch (err) {
					logControllerError(err, {
						requestId: req.requestId,
						operation,
						params: req.params,
						duration: Date.now() - startTime
					});
					
					err.requestId = req.requestId;
					err.operation = operation;
					err.params = req.params;
					next(err);
				}
			});

		this.router.put(
			'/:gameId/cards/:cardId',
			validateRequestParams<UpdateGameScoreRequestParams>(updateGameScoreParamsSchema),
			validateRequestBody<UpdateGameScoreRequestParams, null, UpdateGameScoreRequestBody>(updateGameScoreRequestBodySchema),
			async (req: Request<UpdateGameScoreRequestParams, null, UpdateGameScoreRequestBody>, res, next) => {
				const startTime = Date.now();
				const operation = 'updateGameScore';
				
				try {
					const {gameTypeId, categoryId, gameId, cardId} = req.params;
					const {score} = req.body;
					
					await this.service.updateGameScore(
						Number(gameTypeId), 
						Number(categoryId), 
						Number(gameId), 
						Number(cardId), 
						score
					);

					logControllerSuccess('Successfully updated game score', {
						requestId: req.requestId,
						operation,
						duration: Date.now() - startTime
					});

					res.status(201).json({
						success: true,
						message: 'Game score updated successfully',
						meta: {
							requestId: req.requestId,
							timestamp: new Date().toISOString()
						}
					});
				} catch (err) {
					logControllerError(err, {
						requestId: req.requestId,
						operation,
						params: req.params,
						body: req.body,
						duration: Date.now() - startTime
					});
					
					err.requestId = req.requestId;
					err.operation = operation;
					err.params = req.params;
					next(err);
				}
			});
	}
}
