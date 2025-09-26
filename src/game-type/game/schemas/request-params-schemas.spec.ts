import {
	createGameParamsSchema,
	getGameScoreParamsSchema,
	updateGameScoreParamsSchema
} from './request-params-schemas';

describe('createGameParamsSchema', () => {

	describe('when params are valid', () => {
		it('should pass validation with valid gameTypeId and categoryId', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2'
			};

			const result = await createGameParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});

		it('should pass validation with large numeric IDs', async () => {
			const params = {
				gameTypeId: '999999',
				categoryId: '888888'
			};

			const result = await createGameParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});
	});

	describe('when params are invalid', () => {
		it('should fail validation when gameTypeId is missing', async () => {
			const params = {
				categoryId: '2'
			};

			await expect(createGameParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId is required');
		});

		it('should fail validation when categoryId is missing', async () => {
			const params = {
				gameTypeId: '1'
			};

			await expect(createGameParamsSchema.validateAsync(params))
				.rejects
				.toThrow('categoryId is required');
		});

		it('should fail validation when gameTypeId is not numeric', async () => {
			const params = {
				gameTypeId: 'abc',
				categoryId: '2'
			};

			await expect(createGameParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});

		it('should fail validation when categoryId is not numeric', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: 'xyz'
			};

			await expect(createGameParamsSchema.validateAsync(params))
				.rejects
				.toThrow('categoryId must be a valid numeric string');
		});

		it('should fail validation when gameTypeId contains special characters', async () => {
			const params = {
				gameTypeId: '1-2',
				categoryId: '2'
			};

			await expect(createGameParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});
	});
});

describe('getGameScoreParamsSchema', () => {

	describe('when params are valid', () => {
		it('should pass validation with valid gameTypeId, categoryId, and gameId', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3'
			};

			const result = await getGameScoreParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});
	});

	describe('when params are invalid', () => {
		it('should fail validation when gameId is missing', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2'
			};

			await expect(getGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameId is required');
		});

		it('should fail validation when gameId is not numeric', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: 'invalid'
			};

			await expect(getGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameId must be a valid numeric string');
		});

		it('should fail validation when multiple params are invalid', async () => {
			const params = {
				gameTypeId: 'abc',
				categoryId: 'xyz',
				gameId: 'invalid'
			};

			await expect(getGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow();
		});
	});
});

describe('updateGameScoreParamsSchema', () => {

	describe('when params are valid', () => {
		it('should pass validation with all valid params', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: '4'
			};

			const result = await updateGameScoreParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});
	});

	describe('when params are invalid', () => {
		it('should fail validation when cardId is missing', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3'
			};

			await expect(updateGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('cardId is required');
		});

		it('should fail validation when cardId is not numeric', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: 'not-a-number'
			};

			await expect(updateGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('cardId must be a valid numeric string');
		});

		it('should fail validation when cardId contains decimals', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: '4.5'
			};

			await expect(updateGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('cardId must be a valid numeric string');
		});

		it('should fail validation when cardId is negative', async () => {
			const params = {
				gameTypeId: '1',
				categoryId: '2',
				gameId: '3',
				cardId: '-1'
			};

			await expect(updateGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow('cardId must be a valid numeric string');
		});

		it('should fail validation with empty string params', async () => {
			const params = {
				gameTypeId: '',
				categoryId: '',
				gameId: '',
				cardId: ''
			};

			await expect(updateGameScoreParamsSchema.validateAsync(params))
				.rejects
				.toThrow();
		});
	});
}); 