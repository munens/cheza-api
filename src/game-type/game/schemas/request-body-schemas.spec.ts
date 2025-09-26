import {updateGameScoreRequestBodySchema} from './request-body-schemas';

describe('updateGameScoreRequestBodySchema', () => {

	describe('when the request body has a valid score', () => {
		it('should pass validation for score 0', async () => {
			const requestBody = {score: 0};

			const result = await updateGameScoreRequestBodySchema.validateAsync(requestBody);

			expect(result).toEqual(requestBody);
		});

		it('should pass validation for score 1', async () => {
			const requestBody = {score: 1};

			const result = await updateGameScoreRequestBodySchema.validateAsync(requestBody);

			expect(result).toEqual(requestBody);
		});
	});

	describe('when the request body has an invalid score', () => {
		it('should fail validation for score other than 0 or 1', async () => {
			const requestBody = {score: 2};

			await expect(updateGameScoreRequestBodySchema.validateAsync(requestBody))
				.rejects
				.toThrow();
		});

		it('should fail validation for missing score', async () => {
			const requestBody = {};

			await expect(updateGameScoreRequestBodySchema.validateAsync(requestBody))
				.rejects
				.toThrow();
		});

		it('should fail validation for non-numeric score', async () => {
			const requestBody = {score: 'invalid'};

			await expect(updateGameScoreRequestBodySchema.validateAsync(requestBody))
				.rejects
				.toThrow();
		});
	});
}); 