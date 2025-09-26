import {GameService} from './service';
import {GameRepository} from './repository';
import {
	GameTypeNotFoundError,
	CategoryNotFoundError,
	InvalidScoreError,
	CategoryGameTypeMismatchError,
	CardGameMismatchError,
	GameAlreadyCompletedError
} from './errors';

const mockRepository = {
	findGameById: jest.fn(),
	findGameTypeById: jest.fn(),
	findCategoryById: jest.fn(),
	findCardById: jest.fn(),
	findCardsByIds: jest.fn(),
	findCardScoresByGameId: jest.fn(),
	findActiveCardTemplatesByIds: jest.fn(),
	findCardTemplateCategoriesByCategoryId: jest.fn(),
	insertGame: jest.fn(),
	insertCards: jest.fn(),
	insertCardCategories: jest.fn(),
	insertCardScores: jest.fn(),
	updateCardScoreByCardId: jest.fn(),
	updateGameScore: jest.fn(),
	healthCheck: jest.fn()
} as unknown as jest.Mocked<GameRepository>;

describe('GameService', () => {
	let service: GameService;

	beforeEach(() => {
		jest.clearAllMocks();
		service = new GameService(mockRepository);
	});

	describe('createGame', () => {
		it('should create a game successfully', async () => {
			const gameTypeId = 1;
			const categoryId = 2;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };
			const mockGame = { id: 10, gameTypeId: 1, categoryId: 2, score: 0, createdAt: new Date() };
			const mockCardTemplateCategories = [
				{ id: 1, cardTemplateId: 1, categoryId: 2, createdAt: new Date() },
				{ id: 2, cardTemplateId: 2, categoryId: 2, createdAt: new Date() },
				{ id: 3, cardTemplateId: 3, categoryId: 2, createdAt: new Date() },
				{ id: 4, cardTemplateId: 4, categoryId: 2, createdAt: new Date() },
				{ id: 5, cardTemplateId: 5, categoryId: 2, createdAt: new Date() }
			];
			const mockCardTemplates = [
				{ id: 1, prompt: 'Question 1', isActive: true, createdAt: new Date() },
				{ id: 2, prompt: 'Question 2', isActive: true, createdAt: new Date() },
				{ id: 3, prompt: 'Question 3', isActive: true, createdAt: new Date() },
				{ id: 4, prompt: 'Question 4', isActive: true, createdAt: new Date() },
				{ id: 5, prompt: 'Question 5', isActive: true, createdAt: new Date() }
			];
			const mockCards = [
				{ id: 101, cardTemplateId: 1, gameId: 10, createdAt: new Date() },
				{ id: 102, cardTemplateId: 2, gameId: 10, createdAt: new Date() },
				{ id: 103, cardTemplateId: 3, gameId: 10, createdAt: new Date() },
				{ id: 104, cardTemplateId: 4, gameId: 10, createdAt: new Date() },
				{ id: 105, cardTemplateId: 5, gameId: 10, createdAt: new Date() }
			];

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.insertGame.mockResolvedValue([{ id: 10 }]);
			mockRepository.findGameById.mockResolvedValue(mockGame);
			mockRepository.findCardTemplateCategoriesByCategoryId.mockResolvedValue(mockCardTemplateCategories);
			mockRepository.findActiveCardTemplatesByIds.mockResolvedValue(mockCardTemplates);
			mockRepository.insertCards.mockResolvedValue(mockCards.map(c => ({ id: c.id })));
			mockRepository.findCardsByIds.mockResolvedValue(mockCards);
			mockRepository.insertCardCategories.mockResolvedValue({ id: 1 });
			mockRepository.insertCardScores.mockResolvedValue({ id: 1 });

			const result = await service.createGame(gameTypeId, categoryId);

			expect(result.id).toBe(10);
			expect(mockRepository.findGameTypeById).toHaveBeenCalledWith(gameTypeId);
			expect(mockRepository.findCategoryById).toHaveBeenCalledWith(categoryId);
		});

		it('should throw GameTypeNotFoundError when game type does not exist', async () => {
			const gameTypeId = 999;
			const categoryId = 2;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(null);

			await expect(service.createGame(gameTypeId, categoryId))
				.rejects.toThrow(CategoryNotFoundError);
		});

		it('should throw CategoryNotFoundError when category does not exist', async () => {
			const gameTypeId = 1;
			const categoryId = 999;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.insertGame.mockResolvedValue([{ id: 10 }]);
			mockRepository.findGameById.mockResolvedValue({ id: 10, gameTypeId: 1, categoryId: 2, score: 0, createdAt: new Date() });
			mockRepository.findCardTemplateCategoriesByCategoryId.mockResolvedValue([
				{ id: 1, cardTemplateId: 1, categoryId: 2, createdAt: new Date() }
			]);

			const result = await service.createGame(gameTypeId, categoryId);
			expect(result.id).toBe(10);
		});
	});

	describe('getGameScore', () => {
		it('should return game score successfully', async () => {
			const gameTypeId = 1;
			const categoryId = 2;
			const gameId = 3;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };
			const mockCardScores = [
				{ id: 1, cardId: 101, gameId: 3, score: 1 as const, createdAt: new Date() },
				{ id: 2, cardId: 102, gameId: 3, score: 0 as const, createdAt: new Date() },
				{ id: 3, cardId: 103, gameId: 3, score: 1 as const, createdAt: new Date() }
			];

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.findCardScoresByGameId.mockResolvedValue(mockCardScores);

			const result = await service.getGameScore(gameTypeId, categoryId, gameId);

			expect(result.score).toBe(2);
			expect(result.gameType.id).toBe(1);
			expect(result.category.id).toBe(2);
		});

		it('should throw GameTypeNotFoundError when game type does not exist', async () => {
			const gameTypeId = 999;
			const categoryId = 2;
			const gameId = 3;
			
			mockRepository.findGameById.mockResolvedValue({ id: 3, gameTypeId: 999, categoryId: 2, score: 0, createdAt: new Date() });
			mockRepository.findGameTypeById.mockResolvedValue(null);

			await expect(service.getGameScore(gameTypeId, categoryId, gameId))
				.rejects.toThrow(GameTypeNotFoundError);
		});

		it('should throw CategoryNotFoundError when category does not exist', async () => {
			const gameTypeId = 1;
			const categoryId = 999;
			const gameId = 3;

			mockRepository.findGameById.mockResolvedValue({ id: 3, gameTypeId: 1, categoryId: 999, score: 0, createdAt: new Date() });
			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(null);

			await expect(service.getGameScore(gameTypeId, categoryId, gameId))
				.rejects.toThrow(CategoryNotFoundError);
		});
	});

	describe('updateGameScore', () => {
		it('should update game score successfully', async () => {
			const gameTypeId = 1;
			const categoryId = 2;
			const gameId = 3;
			const cardId = 4;
			const score = 1;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };
			const mockGame = { id: 3, gameTypeId: 1, categoryId: 2, score: 0, completedAt: null, createdAt: new Date() };
			const mockCard = { id: 4, gameId: 3, cardTemplateId: 1, createdAt: new Date() };
			const mockCardScores = [
				{ id: 1, cardId: 101, gameId: 3, score: 1 as const, createdAt: new Date() },
				{ id: 2, cardId: 102, gameId: 3, score: 0 as const, createdAt: new Date() }
			];

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.findGameById.mockResolvedValue(mockGame);
			mockRepository.findCardById.mockResolvedValue(mockCard);
			mockRepository.findCardScoresByGameId.mockResolvedValue(mockCardScores);
			mockRepository.updateCardScoreByCardId.mockResolvedValue(undefined);
			mockRepository.updateGameScore.mockResolvedValue(undefined);

			await service.updateGameScore(gameTypeId, categoryId, gameId, cardId, score);

			expect(mockRepository.updateCardScoreByCardId).toHaveBeenCalledWith(cardId, score);
		});

		it('should throw CardGameMismatchError when card does not belong to game', async () => {
			const gameTypeId = 1;
			const categoryId = 2;
			const gameId = 3;
			const cardId = 4;
			const score = 1;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };
			const mockGame = { id: 3, gameTypeId: 1, categoryId: 2, score: 0, completedAt: new Date(), createdAt: new Date() };
			const mockCard = { id: 4, gameId: 5, cardTemplateId: 1, createdAt: new Date() };

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.findGameById.mockResolvedValue(mockGame);
			mockRepository.findCardById.mockResolvedValue(mockCard);

			await expect(service.updateGameScore(gameTypeId, categoryId, gameId, cardId, score))
				.rejects.toThrow(CardGameMismatchError);
		});

		it('should throw InvalidScoreError when score is invalid', async () => {
			const gameTypeId = 1;
			const categoryId = 2;
			const gameId = 3;
			const cardId = 4;
			const score = 2;

			const mockGameType = { id: 1, name: 'Test Game', gameLength: 30, questionCount: 5, createdAt: new Date() };
			const mockCategory = { id: 2, name: 'Test Category', description: 'Test Description', callout: 'Test Callout', gameTypeId: 1, createdAt: new Date() };
			const mockGame = { id: 3, gameTypeId: 1, categoryId: 2, score: 0, completedAt: null, createdAt: new Date() };
			const mockCard = { id: 4, gameId: 3, cardTemplateId: 1, createdAt: new Date() };

			mockRepository.findGameTypeById.mockResolvedValue(mockGameType);
			mockRepository.findCategoryById.mockResolvedValue(mockCategory);
			mockRepository.findGameById.mockResolvedValue(mockGame);
			mockRepository.findCardById.mockResolvedValue(mockCard);

			await expect(service.updateGameScore(gameTypeId, categoryId, gameId, cardId, score))
				.rejects.toThrow(InvalidScoreError);
		});
	});
}); 