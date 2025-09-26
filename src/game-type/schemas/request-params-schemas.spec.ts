import {gameTypeParamsSchema} from './request-params-schemas';

describe('gameTypeParamsSchema', () => {

	describe('when params are valid', () => {
		it('should pass validation with valid gameTypeId', async () => {
			const params = {
				gameTypeId: '123'
			};

			const result = await gameTypeParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});

		it('should pass validation with large numeric ID', async () => {
			const params = {
				gameTypeId: '999999'
			};

			const result = await gameTypeParamsSchema.validateAsync(params);

			expect(result).toEqual(params);
		});
	});

	describe('when params are invalid', () => {
		it('should fail validation when gameTypeId is missing', async () => {
			const params = {};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId is required');
		});

		it('should fail validation when gameTypeId is not numeric', async () => {
			const params = {
				gameTypeId: 'abc'
			};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});

		it('should fail validation when gameTypeId contains special characters', async () => {
			const params = {
				gameTypeId: '123-456'
			};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});

		it('should fail validation when gameTypeId contains decimals', async () => {
			const params = {
				gameTypeId: '123.45'
			};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});

		it('should fail validation when gameTypeId is negative', async () => {
			const params = {
				gameTypeId: '-123'
			};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow('gameTypeId must be a valid numeric string');
		});

		it('should fail validation with empty string gameTypeId', async () => {
			const params = {
				gameTypeId: ''
			};

			await expect(gameTypeParamsSchema.validateAsync(params))
				.rejects
				.toThrow();
		});
	});
}); 