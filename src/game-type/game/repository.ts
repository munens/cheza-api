import {Knex} from 'knex';
import {
	GameNotFoundError,
	CardNotFoundError,
	GameDatabaseError
} from './errors/errors';
import {
	BadRequestError,
	BaseRepository,
	Card,
	CardScore,
	CardTemplate,
	CardTemplateCategory,
	Category,
	ConflictError,
	Game,
	GameType,
	InternalServerError
} from '../../model';

interface CardParam {
	readonly cardTemplateId: number;
	readonly gameId: number;
}

interface CardCategoryParam {
	readonly cardId: number;
	readonly categoryId: number;
}

interface CardScoreParam {
	readonly cardId: number;
	readonly gameId: number;
}

export class GameRepository extends BaseRepository {

	constructor(knexClient: Knex) {
		super(knexClient);
	}

	async findGameById(gameId: number): Promise<Game | null> {
		try {
			const result = await this.knexClient('game')
				.where('id', gameId)
				.where('deletedAt', null)
				.not.returning(['deletedAt'])
				.first();
			
			return result || null;
		} catch (error) {
			throw this.handleDatabaseError(error, 'findGameById', {gameId});
		}
	}

	async findGameTypeById(gameTypeId: number): Promise<GameType | null> {
		try {
			const result = await this.knexClient('game_types')
				.where('id', gameTypeId)
				.where('deletedAt', null)
				.not.returning(['deletedAt'])
				.first();
			
			return result || null;
		} catch (error) {
			throw this.handleDatabaseError(error, 'findGameTypeById', {gameTypeId});
		}
	}

	async findCategoryById(categoryId: number): Promise<Category | null> {
		try {
			const result = await this.knexClient('categories')
				.where('id', categoryId)
				.where('deletedAt', null)
				.not.returning(['deletedAt'])
				.first();
			
			return result || null;
		} catch (error) {
			throw this.handleDatabaseError(error, 'findCategoryById', {categoryId});
		}
	}

	async findCardById(cardId: number): Promise<Card | null> {
		try {
			const result = await this.knexClient('cards')
				.where('id', cardId)
				.where('deletedAt', null)
				.not.returning(['deletedAt'])
				.first();
			
			return result || null;
		} catch (error) {
			throw this.handleDatabaseError(error, 'findCardById', {cardId});
		}
	}

	async findCardsByIds(cardIds: ReadonlyArray<number>): Promise<ReadonlyArray<Card>> {
		try {
			return await this.knexClient('cards')
				.whereIn('id', cardIds)
				.where('deletedAt', null)
				.not.returning(['deletedAt']);
		} catch (error) {
			throw this.handleDatabaseError(error, 'findCardsByIds', {cardIds});
		}
	}

	async findCardScoresByGameId(gameId: number): Promise<ReadonlyArray<CardScore>> {
		try {
			return await this.knexClient('card_scores')
				.where('gameId', gameId)
				.where('deletedAt', null)
				.not.returning(['deletedAt']);
		} catch (error) {
			throw this.handleDatabaseError(error, 'findCardScoresByGameId', {gameId});
		}
	}

	async findActiveCardTemplatesByIds(cardTemplateIds: ReadonlyArray<number>): Promise<ReadonlyArray<CardTemplate>> {
		try {
			return await this.knexClient('card_templates')
				.whereIn('id', cardTemplateIds)
				.where('isActive', true)
				.where('deletedAt', null)
				.not.returning(['deletedAt']);
		} catch (error) {
			throw this.handleDatabaseError(error, 'findActiveCardTemplatesByIds', {cardTemplateIds});
		}
	}

	async findCardTemplateCategoriesByCategoryId(categoryId: number): Promise<ReadonlyArray<CardTemplateCategory>> {
		try {
			return await this.knexClient('card_templates_categories')
				.where('categoryId', categoryId)
				.where('deletedAt', null)
				.not.returning(['deletedAt']);
		} catch (error) {
			throw this.handleDatabaseError(error, 'findCardTemplateCategoriesByCategoryId', {categoryId});
		}
	}

	async insertGame(gameTypeId: number, categoryId: number): Promise<ReadonlyArray<{ id: number; }>> {
		try {
			return await this.knexClient('games').insert({
				gameTypeId,
				categoryId,
				createdAt: new Date(),
				updatedAt: new Date()
			}, ['id']);
		} catch (error) {
			if (this.isForeignKeyError(error)) {
				throw new BadRequestError(`Invalid gameTypeId ${gameTypeId} or categoryId ${categoryId}`);
			}
			if (this.isUniqueConstraintError(error)) {
				throw new ConflictError('Game with these parameters already exists');
			}
			throw this.handleDatabaseError(error, 'insertGame', {gameTypeId, categoryId});
		}
	}

	async insertCards(cardParams: Array<CardParam>): Promise<ReadonlyArray<{ id: number; }>> {
		try {
			const cardsWithTimestamps = cardParams.map(param => ({
				...param,
				createdAt: new Date(),
				updatedAt: new Date()
			}));
			
			return await this.knexClient('cards')
				.insert(cardsWithTimestamps, ['id']);
		} catch (error) {
			if (this.isForeignKeyError(error)) {
				throw new BadRequestError('Invalid cardTemplateId or gameId in card parameters');
			}
			throw this.handleDatabaseError(error, 'insertCards', {cardParams});
		}
	}

	async insertCardCategories(cardCategoryParams: Array<CardCategoryParam>): Promise<{ id: number; }> {
		try {
			const categoriesWithTimestamps = cardCategoryParams.map(param => ({
				...param,
				createdAt: new Date(),
				updatedAt: new Date()
			}));
			
			return await this.knexClient('card_categories')
				.insert(categoriesWithTimestamps, ['id']);
		} catch (error) {
			if (this.isForeignKeyError(error)) {
				throw new BadRequestError('Invalid cardId or categoryId in card category parameters');
			}
			throw this.handleDatabaseError(error, 'insertCardCategories', {cardCategoryParams});
		}
	}

	async insertCardScores(cardScoreParams: Array<CardScoreParam>): Promise<{ id: number; }> {
		try {
			const scoresWithTimestamps = cardScoreParams.map(param => ({
				...param,
				score: 0,
				createdAt: new Date(),
				updatedAt: new Date()
			}));
			
			return await this.knexClient('card_scores')
				.insert(scoresWithTimestamps, ['id']);
		} catch (error) {
			if (this.isForeignKeyError(error)) {
				throw new BadRequestError('Invalid cardId or gameId in card score parameters');
			}
			throw this.handleDatabaseError(error, 'insertCardScores', {cardScoreParams});
		}
	}

	async updateCardScoreByCardId(cardId: number, score: number): Promise<void> {
		const trx = await this.knexClient.transaction();
		
		try {
			const cardExists = await trx('cards')
				.where('id', cardId)
				.where('deletedAt', null)
				.first();
			
			if (!cardExists) {
				throw new CardNotFoundError(cardId);
			}
			
			const updateResult = await trx('card_scores')
				.where('cardId', cardId)
				.update({
					score,
					updatedAt: new Date()
				});
			
			if (updateResult === 0) {
				throw new BadRequestError(`No card score record found for card ${cardId}`);
			}
			
			await trx.commit();
		} catch (error) {
			await trx.rollback();
			
			if (error instanceof CardNotFoundError || error instanceof BadRequestError) {
				throw error;
			}
			
			throw this.handleDatabaseError(error, 'updateCardScoreByCardId', {cardId, score});
		}
	}

	async updateGameScore(gameId: number, score: number): Promise<void> {
		const trx = await this.knexClient.transaction();
		
		try {
			const gameExists = await trx('games')
				.where('id', gameId)
				.where('deletedAt', null)
				.first();
			
			if (!gameExists) {
				throw new GameNotFoundError(gameId);
			}
			
			await trx('games')
				.where('id', gameId)
				.update({
					score,
					updatedAt: new Date()
				});
			
			await trx.commit();
		} catch (error) {
			await trx.rollback();
			
			if (error instanceof GameNotFoundError) {
				throw error;
			}
			
			throw this.handleDatabaseError(error, 'updateGameScore', {gameId, score});
		}
	}

	async healthCheck(): Promise<{ status: string; timestamp: Date }> {
		try {
			await this.knexClient.raw('SELECT 1');
			return { status: 'healthy', timestamp: new Date() };
		} catch (error) {
			throw new GameDatabaseError('health check', error);
		}
	}

	private handleDatabaseError(error: any, operation: string, context?: any): Error {
		if (this.isConnectionError(error)) {
			return new InternalServerError(`Database connection failed during ${operation}`);
		}
		
		if (this.isTimeoutError(error)) {
			return new InternalServerError(`Database operation timed out during ${operation}`);
		}
		
		console.error('Unexpected database errors', {
			operation,
			error: error.message,
			stack: error.stack,
			context
		});
		
		return new GameDatabaseError(operation, error);
	}

	private isForeignKeyError(error: any): boolean {
		return error.code === '23503' || error.errno === 1452;
	}

	private isUniqueConstraintError(error: any): boolean {
		return error.code === '23505' || error.errno === 1062;
	}

	private isConnectionError(error: any): boolean {
		return error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT';
	}

	private isTimeoutError(error: any): boolean {
		return error.code === 'ETIMEOUT' || error.message?.includes('timeout');
	}
}
