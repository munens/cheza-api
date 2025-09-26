import Joi from 'joi';

export const createGameParamsSchema = Joi.object({
	gameTypeId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameTypeId must be a valid numeric string',
			'any.required': 'gameTypeId is required'
		}),
	categoryId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'categoryId must be a valid numeric string',
			'any.required': 'categoryId is required'
		})
});

export const getGameScoreParamsSchema = Joi.object({
	gameTypeId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameTypeId must be a valid numeric string',
			'any.required': 'gameTypeId is required'
		}),
	categoryId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'categoryId must be a valid numeric string',
			'any.required': 'categoryId is required'
		}),
	gameId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameId must be a valid numeric string',
			'any.required': 'gameId is required'
		})
});

export const updateGameScoreParamsSchema = Joi.object({
	gameTypeId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameTypeId must be a valid numeric string',
			'any.required': 'gameTypeId is required'
		}),
	categoryId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'categoryId must be a valid numeric string',
			'any.required': 'categoryId is required'
		}),
	gameId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'gameId must be a valid numeric string',
			'any.required': 'gameId is required'
		}),
	cardId: Joi.string()
		.pattern(/^\d+$/)
		.required()
		.messages({
			'string.pattern.base': 'cardId must be a valid numeric string',
			'any.required': 'cardId is required'
		})
}); 