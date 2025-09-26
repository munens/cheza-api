import {GameRepository} from './repository';
import _ from 'lodash';
import {
	GameNotFoundError,
	GameTypeNotFoundError,
	CategoryNotFoundError,
	CardNotFoundError,
	InvalidScoreError,
	CategoryGameTypeMismatchError,
	CardGameMismatchError,
} from './errors';
import {
	BadRequestError,
	BaseService,
	Card,
	CardPrompt,
	CardTemplate,
	Category,
	Game,
	GameDto,
	GameScoreDto,
	GameType,
	InternalServerError
} from '../../model';

export class GameService extends BaseService {

	constructor(protected readonly repository: GameRepository) {
		super(repository);
	}

	async createGame(gameTypeId: number, categoryId: number): Promise<GameDto> {
		await this.validateGameCreationRules(gameTypeId, categoryId);

		try {
			const gameType: GameType = await this.repository.findGameTypeById(gameTypeId);
			const category: Category = await this.repository.findCategoryById(categoryId);

			const [{id: gameId}] = await this.repository.insertGame(gameTypeId, categoryId);
			const game = await this.repository.findGameById(gameId);
			
			if (!game) {
				throw new InternalServerError('Failed to retrieve created game');
			}

			const cardTemplates = await this.getRandomActiveCardTemplates(categoryId, gameType.questionCount);
			const cards = await this.createCardsFromCardTemplates(cardTemplates, gameId);

			const cardIds = cards.map(({id}) => id);
			await this.createCardCategoryPerCard(cardIds, categoryId);
			await this.createCardScoresPerCard(cardIds, gameId);

			const prompts = this.createCardPromptsFromCardsAndCardTemplates(cards, cardTemplates);

			return this.createGameDto(gameType, game, category, prompts);
		} catch (error) {
			if (error instanceof GameTypeNotFoundError || 
				error instanceof CategoryNotFoundError || 
				error instanceof CategoryGameTypeMismatchError) {
				throw error;
			}
			
			throw new InternalServerError(`Failed to create game: ${error.message}`);
		}
	}

	async getGameScore(
		gameTypeId: number,
		categoryId: number,
		gameId: number,
	): Promise<GameScoreDto> {
		await this.validateGameAccessRules(gameTypeId, categoryId, gameId);

		try {
			const gameType: GameType = await this.repository.findGameTypeById(gameTypeId);
			const category: Category = await this.repository.findCategoryById(categoryId);
			const game: Game = await this.repository.findGameById(gameId);
			const cardScores = await this.repository.findCardScoresByGameId(gameId);

			const totalScore = cardScores.reduce((sum, cardScore) => sum + cardScore.score, 0);

			return {
				gameType,
				category,
				game,
				score: totalScore
			};
		} catch (error) {
			if (error instanceof GameNotFoundError || 
				error instanceof GameTypeNotFoundError || 
				error instanceof CategoryNotFoundError) {
				throw error;
			}
			
			throw new InternalServerError(`Failed to get game score: ${error.message}`);
		}
	}

	async updateGameScore(
		gameTypeId: number,
		categoryId: number,
		gameId: number,
		cardId: number,
		score: number
	): Promise<void> {
		await this.validateGameScoreUpdateRules(gameTypeId, categoryId, gameId, cardId, score);

		try {
			await this.repository.updateCardScoreByCardId(cardId, score);

			const cardScores = await this.repository.findCardScoresByGameId(gameId);
			const totalScore = cardScores.reduce((sum, cardScore) => sum + cardScore.score, 0);

			await this.repository.updateGameScore(gameId, totalScore);
		} catch (error) {
			if (error instanceof GameNotFoundError || 
				error instanceof CardNotFoundError || 
				error instanceof InvalidScoreError ||
				error instanceof CardGameMismatchError) {
				throw error;
			}
			
			throw new InternalServerError(`Failed to update game score: ${error.message}`);
		}
	}

	private async validateGameCreationRules(gameTypeId: number, categoryId: number): Promise<void> {
		this.validateNumericId(gameTypeId, 'gameTypeId');
		this.validateNumericId(categoryId, 'categoryId');

		const gameType = await this.repository.findGameTypeById(gameTypeId);
		if (!gameType) {
			throw new GameTypeNotFoundError(gameTypeId);
		}

		const category = await this.repository.findCategoryById(categoryId);
		if (!category) {
			throw new CategoryNotFoundError(categoryId);
		}

		if (gameType.questionCount <= 0) {
			throw new BadRequestError(`Game type ${gameTypeId} has invalid question count: ${gameType.questionCount}`);
		}
	}

	private async validateGameAccessRules(gameTypeId: number, categoryId: number, gameId: number): Promise<void> {
		this.validateNumericId(gameTypeId, 'gameTypeId');
		this.validateNumericId(categoryId, 'categoryId');
		this.validateNumericId(gameId, 'gameId');

		const game = await this.repository.findGameById(gameId);
		if (!game) {
			throw new GameNotFoundError(gameId);
		}

		if (game.gameTypeId !== gameTypeId) {
			throw new BadRequestError(`Game ${gameId} does not belong to game type ${gameTypeId}`);
		}

		if (game.categoryId !== categoryId) {
			throw new BadRequestError(`Game ${gameId} does not belong to category ${categoryId}`);
		}

		const gameType = await this.repository.findGameTypeById(gameTypeId);
		if (!gameType) {
			throw new GameTypeNotFoundError(gameTypeId);
		}

		const category = await this.repository.findCategoryById(categoryId);
		if (!category) {
			throw new CategoryNotFoundError(categoryId);
		}
	}

	private async validateGameScoreUpdateRules(
		gameTypeId: number, 
		categoryId: number, 
		gameId: number, 
		cardId: number, 
		score: number
	): Promise<void> {
		await this.validateGameAccessRules(gameTypeId, categoryId, gameId);
		
		this.validateNumericId(cardId, 'cardId');
		this.validateScore(score);

		const card = await this.repository.findCardById(cardId);
		if (!card) {
			throw new CardNotFoundError(cardId);
		}

		if (card.gameId !== gameId) {
			throw new CardGameMismatchError(cardId, gameId);
		}

		const game = await this.repository.findGameById(gameId);
		if (!game) {
			throw new GameNotFoundError(gameId);
		}
	}

	private validateNumericId(id: number, fieldName: string): void {
		if (!Number.isInteger(id) || id <= 0) {
			throw new BadRequestError(`${fieldName} must be a positive integer`);
		}
	}

	private validateScore(score: number): void {
		const validScores = [0, 1];
		if (!validScores.includes(score)) {
			throw new InvalidScoreError(score, validScores);
		}
	}

	private async getRandomActiveCardTemplates(categoryId: number, questionCount: number): Promise<ReadonlyArray<CardTemplate>> {
		const cardTemplateCategories = await this.repository.findCardTemplateCategoriesByCategoryId(categoryId);
		const cardTemplateIds = cardTemplateCategories.map(({cardTemplateId}) => cardTemplateId);
		const cardTemplates = await this.repository.findActiveCardTemplatesByIds(cardTemplateIds);

		if (cardTemplates.length < questionCount) {
			throw new BadRequestError(`Not enough active card templates for category ${categoryId}. Required: ${questionCount}, Available: ${cardTemplates.length}`);
		}

		return _.sampleSize(cardTemplates, questionCount);
	}

	private async createCardsFromCardTemplates(cardTemplates: ReadonlyArray<CardTemplate>, gameId: number): Promise<ReadonlyArray<Card>> {
		const cardParams = cardTemplates.map((cardTemplate) => ({
			cardTemplateId: cardTemplate.id,
			gameId
		}));

		const cardIds = await this.repository.insertCards(cardParams);
		return this.repository.findCardsByIds(cardIds.map(({id}) => id));
	}

	private async createCardCategoryPerCard(cardIds: ReadonlyArray<number>, categoryId: number): Promise<void> {
		const cardCategoryParams = cardIds.map((cardId) => ({
			cardId,
			categoryId
		}));

		await this.repository.insertCardCategories(cardCategoryParams);
	}

	private async createCardScoresPerCard(cardIds: ReadonlyArray<number>, gameId: number): Promise<void> {
		const cardScoreParams = cardIds.map((cardId) => ({
			cardId,
			gameId
		}));

		await this.repository.insertCardScores(cardScoreParams);
	}

	private createCardPromptsFromCardsAndCardTemplates(cards: ReadonlyArray<Card>, cardTemplates: ReadonlyArray<CardTemplate>): ReadonlyArray<CardPrompt> {
		return cards.map((card) => {
			const cardTemplate = cardTemplates.find(({id}) => id === card.cardTemplateId);
			if (!cardTemplate) {
				throw new InternalServerError(`Card template not found for card ${card.id}`);
			}

			return {
				cardId: card.id,
				prompt: cardTemplate.prompt,
				createdAt: cardTemplate.createdAt
			};
		});
	}

	private createGameDto(gameType: GameType, game: Game, category: Category, prompts: ReadonlyArray<CardPrompt>): GameDto {
		return {
			id: game.id,
			gameType,
			category,
			prompts,
			createdAt: game.createdAt
		};
	}
}
