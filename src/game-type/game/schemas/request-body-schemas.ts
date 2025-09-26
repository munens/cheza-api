import Joi from 'joi';

export const updateGameScoreRequestBodySchema = Joi.object({
	score: Joi.number()
		.valid(0, 1)
		.required()
}); 