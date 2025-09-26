import Joi from 'joi';

export const authenticateUserParamsSchema = Joi.object({
	// No path parameters for authentication
});

export const getUserParamsSchema = Joi.object({
	// No path parameters - user identified from token
});

// Header validation schema for Authorization token
export const authorizationHeaderSchema = Joi.object({
	authorization: Joi.string()
		.pattern(/^Bearer\s+[\w-]+\.[\w-]+\.[\w-]+$/)
		.required()
		.messages({
			'string.pattern.base': 'Authorization header must be a valid Bearer token',
			'any.required': 'Authorization header is required'
		})
}); 