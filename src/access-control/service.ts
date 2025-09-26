import { NextFunction, Request, Response } from 'express';
import { BaseService } from '../model';
import { AccessControlRepository } from './repository';
import { User } from '../model/user';
import {
	InvalidTokenError,
	MissingTokenError,
	UserNotFoundError,
	TokenVerificationError,
} from './errors';
import { TokenPayload, AuthenticationContext } from './model';
import {logger, logServiceCall} from '../middleware/logging';
import jwt from 'jsonwebtoken';

export class AccessControlService extends BaseService {

	constructor(protected readonly repository: AccessControlRepository) {
		super(repository);
	}

	/**
	 * Middleware to verify user authentication
	 */
	userIsAuthenticated = <P = any>(req: Request<P>, _: Response, next: NextFunction): void => {
		const requestId = req.requestId;
		const startTime = Date.now();

		try {
			logServiceCall('AccessControlService', 'userIsAuthenticated', {
				requestId,
				params: {
					userAgent: req.get('User-Agent'),
					ip: req.ip
				}
			});

			const authContext = this.extractAndValidateToken(req as Request);
			
			// Store authentication context for downstream use
			req.authContext = authContext;
			
			const duration = Date.now() - startTime;
			logServiceCall('AccessControlService', 'userIsAuthenticated', {
				requestId,
				params: {
					duration,
					success: true,
					username: authContext.payload.username
				}
			});

			next();
		} catch (error) {
			const duration = Date.now() - startTime;
			logger.error('Authentication failed:', {
				requestId,
				duration,
				error: error instanceof Error ? error.message : 'Unknown error',
				userAgent: req.get('User-Agent'),
				ip: req.ip
			});
			next(error);
		}
	};

	/**
	 * Middleware to get user details and attach to response locals
	 */
	getUser = async <P = any>(req: Request<P>, res: Response, next: NextFunction): Promise<void> => {
		const requestId = req.requestId;
		const startTime = Date.now();

		try {
			logServiceCall('AccessControlService', 'getUser', {
				requestId,
				params: {
					hasAuthContext: !!req.authContext
				}
			});

			// Use existing auth context if available, otherwise extract token
			let authContext: AuthenticationContext;
			if (req.authContext) {
				authContext = req.authContext;
			} else {
				authContext = this.extractAndValidateToken(req);
			}

			const user = await this.findUserByEmail(authContext.payload.username, requestId);
			
			// Attach user to response locals for downstream middleware/controllers
			res.locals.user = user;
			
			const duration = Date.now() - startTime;
			logServiceCall('AccessControlService', 'getUser', {
				requestId,
				params: {
					duration,
					success: true,
					userId: user.id,
					userEmail: user.email
				}
			});

			next();
		} catch (error) {
			const duration = Date.now() - startTime;
			logger.error('Get user failed:', {
				requestId,
				duration,
				error: error instanceof Error ? error.message : 'Unknown error'
			});
			next(error);
		}
	};

	/**
	 * Get user profile by email (for API endpoints)
	 */
	async getUserProfile(email: string, requestId?: string): Promise<User> {
		logServiceCall('AccessControlService', 'getUserProfile', {
			requestId,
			params: {
				email
			}
		});

		this.validateEmail(email);
		
		return await this.findUserByEmail(email, requestId);
	}

	/**
	 * Get user profile by ID (for API endpoints)
	 */
	async getUserById(userId: number, requestId?: string): Promise<User> {
		logServiceCall('AccessControlService', 'getUserById', {
			requestId,
			params: {
				userId
			}
		});

		this.validateUserId(userId);
		
		const user = await this.repository.findById(userId, requestId);
		if (!user) {
			throw new UserNotFoundError(`User with ID ${userId}`);
		}
		
		return user;
	}

	/**
	 * Verify token and decode payload
	 */
	verifyAndDecodeToken(token: string): TokenPayload {
		try {
			const payload = jwt.verify(token, this.getJwtSecret()) as TokenPayload;
			this.validateTokenPayload(payload);
			return payload;
		} catch (error) {
			if (error instanceof InvalidTokenError) {
				throw error; // Re-throw InvalidTokenError as-is
			}
			if (error instanceof jwt.JsonWebTokenError) {
				throw new InvalidTokenError();
			}
			if (error instanceof jwt.TokenExpiredError) {
				throw new TokenVerificationError('Token has expired');
			}
			if (error instanceof jwt.NotBeforeError) {
				throw new TokenVerificationError('Token not active yet');
			}
			throw new TokenVerificationError('Token verification failed');
		}
	}

	private extractAndValidateToken<P = any>(req: Request<P>): AuthenticationContext {
		const token = this.extractTokenFromHeader(req);
		const payload = this.verifyAndDecodeToken(token);
		
		return {
			token,
			payload
		};
	}

	private extractTokenFromHeader<P = any>(req: Request<P>): string {
		const bearerToken = req.get('Authorization');
		
		if (!bearerToken) {
			throw new MissingTokenError();
		}
		
		if (!bearerToken.startsWith('Bearer ')) {
			throw new InvalidTokenError();
		}
		
		const token = bearerToken.split(' ')[1];
		if (!token || token.trim() === '') {
			throw new InvalidTokenError();
		}
		
		return token;
	}

	private async findUserByEmail(email: string, requestId?: string): Promise<User> {
		const user = await this.repository.findByEmail(email, requestId);
		
		if (!user) {
			throw new UserNotFoundError(email);
		}
		
		return user;
	}

	private validateEmail(email: string): void {
		if (!email || typeof email !== 'string') {
			throw new UserNotFoundError('Invalid email provided');
		}
		
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(email)) {
			throw new UserNotFoundError('Invalid email format');
		}
	}

	private validateUserId(userId: number): void {
		if (!userId || !Number.isInteger(userId) || userId <= 0) {
			throw new UserNotFoundError('Invalid user ID provided');
		}
	}

	private validateTokenPayload(payload: TokenPayload): void {
		if (!payload.username || typeof payload.username !== 'string') {
			throw new InvalidTokenError();
		}
	}

	private getJwtSecret(): string {
		const secret = process.env.JWT_SECRET;
		if (!secret) {
			throw new TokenVerificationError('JWT secret not configured');
		}
		return secret;
	}
}

// Extend Request interface to include auth context
declare global {
	namespace Express {
		interface Request {
			authContext?: AuthenticationContext;
		}
	}
}
