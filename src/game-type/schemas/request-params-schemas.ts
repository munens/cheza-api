import Joi from 'joi';

export const gameTypeParamsSchema = Joi.object({
	gameTypeId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameTypeId must be a valid numeric string',
			'any.required': 'gameTypeId is required'
		})
}); 