import {Router, Request} from 'express';
import {GameTypeService} from './service';
import {BaseController} from '../model';
import {GameController} from './game/controller';
import {validateRequestParams, logControllerError, logControllerSuccess} from '../middleware';
import {gameTypeParamsSchema} from './schemas';

interface GameTypeParams {
	gameTypeId: string;
}

export class GameTypeController extends BaseController {
	readonly baseRoute = 'game-types';
	readonly router: Router = Router({mergeParams: true});

	constructor(
		protected readonly service: GameTypeService,
		protected readonly gameController: GameController
	) {
		super();

		this.initRoutes();
	}

	protected initRoutes(): void {

		this.router.get('/', async (req, res, next) => {
			const startTime = Date.now();
			const operation = 'getGameTypes';
			
			try {
				const gameTypes = await this.service.getGameTypes();
				
				logControllerSuccess('Successfully fetched game types', {
					requestId: req.requestId,
					operation,
					duration: Date.now() - startTime,
					data: gameTypes
				});
				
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
				logControllerError(err, {
					requestId: req.requestId,
					operation,
					query: req.query,
					duration: Date.now() - startTime
				});
				
				err.requestId = req.requestId;
				err.operation = operation;
				next(err);
			}
		});

		this.router.get('/:gameTypeId',
			validateRequestParams<GameTypeParams>(gameTypeParamsSchema),
			async (req: Request<GameTypeParams>, res, next) => {
				const startTime = Date.now();
				const operation = 'getGameTypeById';
				
				try {
					const {gameTypeId} = req.params;
					const gameType = await this.service.getGameTypeById(Number(gameTypeId));
					
					logControllerSuccess('Successfully fetched game type', {
						requestId: req.requestId,
						operation,
						duration: Date.now() - startTime,
						data: gameType
					});
					
					res.status(200).json({
						success: true,
						data: gameType,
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

		this.router.use(this.gameController.baseRoute, this.gameController.router);
	}
}
