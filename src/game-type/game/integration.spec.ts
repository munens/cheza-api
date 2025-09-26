import request from 'supertest';
import express from 'express';
import knex, { Knex } from 'knex';
import { GameModule } from './index';
import { corsHandler, errorHandler, requestLogger } from '../../middleware';
import {
	GameTypeNotFoundError,
	CategoryNotFoundError,
	InvalidScoreError,
	CategoryGameTypeMismatchError,
	CardGameMismatchError,
	GameAlreadyCompletedError
} from './errors';

describe('Game Module Integration Tests', () => {
	let app: express.Application;
	let knexClient: Knex;
	let gameModule: GameModule;
	
	let gameTypeId: number;
	let categoryId: number;
	let cardTemplateIds: number[];
	let gameId: number;
	let cardIds: number[];

	beforeAll(async () => {
		knexClient = knex({
			client: 'pg',
			connection: {
				host: process.env.TEST_DB_HOST || 'localhost',
				port: parseInt(process.env.TEST_DB_PORT || '5432'),
				user: process.env.TEST_DB_USER || 'postgres',
				password: process.env.TEST_DB_PASSWORD || 'password',
				database: process.env.TEST_DB_NAME || 'cheza_test'
			},
			pool: { min: 1, max: 5 }
		});
		
		app = express();
		app.use(express.json());
		app.use(corsHandler());
		app.use(requestLogger());

		gameModule = new GameModule();
		gameModule.init(knexClient);
		app.use('/game', gameModule.controller!.router);
		app.use(errorHandler);
		
		await setupTestData();
	});

	afterAll(async () => {
		await cleanupTestData();
		await knexClient.destroy();
	});

	beforeEach(async () => {
		await knexClient('card_scores').where('gameId', gameId).del();
		await knexClient('cards').where('gameId', gameId).del();
		await knexClient('games').where('id', gameId).del();
	});

	describe('POST /game/:gameTypeId/category/:categoryId', () => {
		it('should create a new game successfully', async () => {
			const response = await request(app)
				.post(`/game/${gameTypeId}/category/${categoryId}`)
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					id: expect.any(Number),
					gameType: {
						id: gameTypeId,
						name: expect.any(String),
						gameLength: expect.any(Number),
						questionCount: expect.any(Number)
					},
					category: {
						id: categoryId,
						name: expect.any(String),
						gameTypeId: gameTypeId
					},
					prompts: expect.any(Array),
					createdAt: expect.any(String)
				},
				meta: {
					requestId: expect.any(String),
					timestamp: expect.any(String)
				}
			});
			
			const game = await knexClient('games').where('id', response.body.data.id).first();
			expect(game).toBeTruthy();
			expect(game.gameTypeId).toBe(gameTypeId);
			expect(game.categoryId).toBe(categoryId);
			
			gameId = response.body.data.id;
		});

		it('should return 400 for invalid gameTypeId format', async () => {
			const response = await request(app)
				.post(`/game/invalid/category/${categoryId}`)
				.expect(400);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					name: expect.any(String),
					message: expect.stringContaining('Invalid'),
					statusCode: 400
				}
			});
		});

		it('should return 404 when game type does not exist', async () => {
			const response = await request(app)
				.post(`/game/99999/category/${categoryId}`)
				.expect(404);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					name: 'GameTypeNotFoundError',
					statusCode: 404
				}
			});
		});

		it('should return 404 when category does not exist', async () => {
			const response = await request(app)
				.post(`/game/${gameTypeId}/category/99999`)
				.expect(404);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					name: 'CategoryNotFoundError',
					statusCode: 404
				}
			});
		});

		it('should return 400 when category does not belong to game type', async () => {
			const otherGameType = await knexClient('game_types')
				.insert({
					name: 'Other Game Type',
					gameLength: 45,
					questionCount: 8,
					createdAt: new Date()
				})
				.returning('id');

			const otherCategory = await knexClient('categories')
				.insert({
					name: 'Other Category',
					description: 'Category for other game type',
					callout: 'Other!',
					gameTypeId: otherGameType[0].id,
					createdAt: new Date()
				})
				.returning('id');

			const response = await request(app)
				.post(`/game/${gameTypeId}/category/${otherCategory[0].id}`)
				.expect(400);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					name: 'CategoryGameTypeMismatchError',
					statusCode: 400
				}
			});
			
			await knexClient('categories').where('id', otherCategory[0].id).del();
			await knexClient('game_types').where('id', otherGameType[0].id).del();
		});
	});

	describe('GET /game/:gameTypeId/category/:categoryId/:gameId/score', () => {
		beforeEach(async () => {
			const games = await knexClient('games')
				.insert({
					gameTypeId,
					categoryId,
					score: 75,
					createdAt: new Date()
				})
				.returning('id');
			gameId = games[0].id;
		});

		it('should get game score successfully', async () => {
			const response = await request(app)
				.get(`/game/${gameTypeId}/category/${categoryId}/${gameId}/score`)
				.expect(200);

			expect(response.body).toMatchObject({
				success: true,
				data: {
					gameType: {
						id: gameTypeId,
						name: expect.any(String)
					},
					category: {
						id: categoryId,
						name: expect.any(String)
					},
					game: {
						id: gameId,
						gameTypeId: gameTypeId,
						categoryId: categoryId,
						score: 75
					},
					score: 75
				}
			});
		});

		it('should return 404 when game does not exist', async () => {
			const response = await request(app)
				.get(`/game/${gameTypeId}/category/${categoryId}/99999/score`)
				.expect(404);

			expect(response.body.error.name).toBe('GameNotFoundError');
		});

		it('should return 400 when game does not belong to specified game type', async () => {
			const otherGameType = await knexClient('game_types')
				.insert({
					name: 'Other Game Type',
					gameLength: 45,
					questionCount: 8,
					createdAt: new Date()
				})
				.returning('id');

			const otherCategory = await knexClient('categories')
				.insert({
					name: 'Other Category',
					description: 'Category for other game type',
					callout: 'Other!',
					gameTypeId: otherGameType[0].id,
					createdAt: new Date()
				})
				.returning('id');

			const otherGame = await knexClient('games')
				.insert({
					gameTypeId: otherGameType[0].id,
					categoryId: otherCategory[0].id,
					score: 50,
					createdAt: new Date()
				})
				.returning('id');

			const response = await request(app)
				.get(`/game/${gameTypeId}/category/${categoryId}/${otherGame[0].id}/score`)
				.expect(400);

			expect(response.body.error.message).toContain('does not belong to the specified game type or category');
			
			await knexClient('games').where('id', otherGame[0].id).del();
			await knexClient('categories').where('id', otherCategory[0].id).del();
			await knexClient('game_types').where('id', otherGameType[0].id).del();
		});
	});

	describe('PUT /game/:gameTypeId/category/:categoryId/:gameId/cards/:cardId', () => {
		let cardId: number;

		beforeEach(async () => {
			const games = await knexClient('games')
				.insert({
					gameTypeId,
					categoryId,
					score: 0,
					createdAt: new Date()
				})
				.returning('id');
			gameId = games[0].id;
			
			const cards = await knexClient('cards')
				.insert({
					cardTemplateId: cardTemplateIds[0],
					gameId,
					createdAt: new Date()
				})
				.returning('id');
			cardId = cards[0].id;
			
			await knexClient('card_scores')
				.insert({
					cardId,
					gameId,
					score: null,
					createdAt: new Date()
				});
		});

		it('should update card score successfully', async () => {
			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${gameId}/cards/${cardId}`)
				.send({ score: 1 })
				.expect(201);

			expect(response.body).toMatchObject({
				success: true,
				message: 'Card score updated successfully'
			});
			
			const cardScore = await knexClient('card_scores')
				.where('cardId', cardId)
				.first();
			expect(cardScore.score).toBe(1);
			
			const game = await knexClient('games')
				.where('id', gameId)
				.first();
			expect(game.score).toBeGreaterThan(0);
		});

		it('should return 400 for invalid score value', async () => {
			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${gameId}/cards/${cardId}`)
				.send({ score: 2 })
				.expect(400);

			expect(response.body.error.name).toBe('InvalidScoreError');
		});

		it('should return 404 when card does not exist', async () => {
			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${gameId}/cards/99999`)
				.send({ score: 1 })
				.expect(404);

			expect(response.body.error.name).toBe('CardNotFoundError');
		});

		it('should return 400 when card does not belong to game', async () => {
			const otherGame = await knexClient('games')
				.insert({
					gameTypeId,
					categoryId,
					score: 0,
					createdAt: new Date()
				})
				.returning('id');

			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${otherGame[0].id}/cards/${cardId}`)
				.send({ score: 1 })
				.expect(400);

			expect(response.body.error.name).toBe('CardGameMismatchError');
			
			await knexClient('games').where('id', otherGame[0].id).del();
		});

		it('should return 400 when trying to update completed game', async () => {
			await knexClient('games')
				.where('id', gameId)
				.update({ completedAt: new Date() });

			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${gameId}/cards/${cardId}`)
				.send({ score: 1 })
				.expect(400);

			expect(response.body.error.name).toBe('GameAlreadyCompletedError');
		});

		it('should handle missing request body', async () => {
			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/${gameId}/cards/${cardId}`)
				.expect(400);

			expect(response.body.error.statusCode).toBe(400);
		});
	});

	describe('Error Handling', () => {
		it('should handle database connection errors gracefully', async () => {
			await knexClient.destroy();

			const response = await request(app)
				.post(`/game/${gameTypeId}/category/${categoryId}`)
				.expect(500);

			expect(response.body).toMatchObject({
				success: false,
				error: {
					statusCode: 500
				}
			});
			
			knexClient = knex({
				client: 'pg',
				connection: {
					host: process.env.TEST_DB_HOST || 'localhost',
					port: parseInt(process.env.TEST_DB_PORT || '5432'),
					user: process.env.TEST_DB_USER || 'postgres',
					password: process.env.TEST_DB_PASSWORD || 'password',
					database: process.env.TEST_DB_NAME || 'cheza_test'
				},
				pool: { min: 1, max: 5 }
			});
		});

		it('should include correlation ID in error responses', async () => {
			const response = await request(app)
				.post(`/game/99999/category/${categoryId}`)
				.expect(404);

			expect(response.body.meta.requestId).toBeDefined();
			expect(typeof response.body.meta.requestId).toBe('string');
		});

		it('should handle malformed JSON in request body', async () => {
			const response = await request(app)
				.put(`/game/${gameTypeId}/category/${categoryId}/1/cards/1`)
				.set('Content-Type', 'application/json')
				.send('{"score": invalid}')
				.expect(400);

			expect(response.body.error.statusCode).toBe(400);
		});
	});

	describe('Performance Tests', () => {
		it('should handle concurrent game creation requests', async () => {
			const promises = Array.from({ length: 5 }, (_, i) =>
				request(app)
					.post(`/game/${gameTypeId}/category/${categoryId}`)
					.expect(200)
			);

			const responses = await Promise.all(promises);
			
			responses.forEach(response => {
				expect(response.body.success).toBe(true);
				expect(response.body.data.id).toBeDefined();
			});
			
			const gameIds = responses.map(r => r.body.data.id);
			const uniqueIds = new Set(gameIds);
			expect(uniqueIds.size).toBe(gameIds.length);
			
			await knexClient('games').whereIn('id', gameIds).del();
		});

		it('should respond within acceptable time limits', async () => {
			const startTime = Date.now();
			
			await request(app)
				.post(`/game/${gameTypeId}/category/${categoryId}`)
				.expect(200);
			
			const duration = Date.now() - startTime;
			expect(duration).toBeLessThan(5000);
		});
	});
	
	async function setupTestData() {
		const gameTypes = await knexClient('game_types')
			.insert({
				name: 'Integration Test Game',
				gameLength: 30,
				questionCount: 5,
				createdAt: new Date()
			})
			.returning('id');
		gameTypeId = gameTypes[0].id;
		
		const categories = await knexClient('categories')
			.insert({
				name: 'Integration Test Category',
				description: 'Category for integration testing',
				callout: 'Test!',
				gameTypeId,
				createdAt: new Date()
			})
			.returning('id');
		categoryId = categories[0].id;
		
		const cardTemplates = await knexClient('card_templates')
			.insert([
				{
					prompt: 'Integration Test Question 1',
					isActive: true,
					createdAt: new Date()
				},
				{
					prompt: 'Integration Test Question 2',
					isActive: true,
					createdAt: new Date()
				},
				{
					prompt: 'Integration Test Question 3',
					isActive: true,
					createdAt: new Date()
				},
				{
					prompt: 'Integration Test Question 4',
					isActive: true,
					createdAt: new Date()
				},
				{
					prompt: 'Integration Test Question 5',
					isActive: true,
					createdAt: new Date()
				}
			])
			.returning('id');
		cardTemplateIds = cardTemplates.map(ct => ct.id);
		
		await knexClient('card_template_categories')
			.insert(
				cardTemplateIds.map(ctId => ({
					cardTemplateId: ctId,
					categoryId,
					createdAt: new Date()
				}))
			);
	}

	async function cleanupTestData() {
		try {
			// Clean up in reverse order of dependencies
			if (gameId) {
				await knexClient('card_scores').where('gameId', gameId).del();
				await knexClient('cards').where('gameId', gameId).del();
				await knexClient('games').where('id', gameId).del();
			}

			if (cardTemplateIds && cardTemplateIds.length > 0) {
				await knexClient('card_template_categories')
					.whereIn('cardTemplateId', cardTemplateIds)
					.del();
				await knexClient('card_templates')
					.whereIn('id', cardTemplateIds)
					.del();
			}

			if (categoryId) {
				await knexClient('categories').where('id', categoryId).del();
			}

			if (gameTypeId) {
				await knexClient('game_types').where('id', gameTypeId).del();
			}
		} catch (error) {
			console.warn('Cleanup error (non-critical):', error);
		}
	}
}); 