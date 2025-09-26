import { BaseRepository } from '../model';
import { Knex } from 'knex';
import { User } from '../model/user';
import { AccessControlDatabaseError } from './errors';
import {logDatabaseQuery, logger} from '../middleware';

export class AccessControlRepository extends BaseRepository {

	constructor(readonly knex: Knex) {
		super(knex, 'users');
	}

	async findByEmail(email: string, requestId?: string): Promise<User | null> {
		const startTime = Date.now();
		
		try {
			logDatabaseQuery('SELECT user by email', {
				requestId,
				table: this.tableName,
			});

			const result = await this.knexClient(this.tableName)
				.select(['id', 'email', 'createdAt'])
				.where('email', email)
				.where('deletedAt', null)
				.first();

			const duration = Date.now() - startTime;
			logDatabaseQuery('User query completed', {
				requestId,
				duration,
				table: this.tableName,
			});

			return result || null;
		} catch (error) {
			const duration = Date.now() - startTime;
			this.handleDatabaseError(error, 'findByEmail', { email, requestId, duration });
		}
	}

	async findById(userId: number, requestId?: string): Promise<User | null> {
		const startTime = Date.now();
		
		try {
			logDatabaseQuery('SELECT user by id', {
				requestId,
				table: this.tableName,
			});

			const result = await this.knexClient(this.tableName)
				.select(['id', 'email', 'createdAt'])
				.where('id', userId)
				.where('deletedAt', null)
				.first();

			const duration = Date.now() - startTime;
			logDatabaseQuery('User query completed', {
				requestId,
				duration,
				table: this.tableName,
			});

			return result || null;
		} catch (error) {
			const duration = Date.now() - startTime;
			this.handleDatabaseError(error, 'findById', { userId, requestId, duration });
		}
	}

	private handleDatabaseError(error: any, operation: string, context: Record<string, any>): never {
		logger.error(`Access control database error in ${operation}:`, {
			error: error.message,
			code: error.code,
			context
		});

		// Handle specific database errors
		if (this.isConnectionError(error)) {
			throw new AccessControlDatabaseError(`${operation} - database connection failed`, error);
		}
		
		if (this.isTimeoutError(error)) {
			throw new AccessControlDatabaseError(`${operation} - query timeout`, error);
		}

		// Generic database error
		throw new AccessControlDatabaseError(operation, error);
	}

	private isConnectionError(error: any): boolean {
		const connectionCodes = ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET'];
		return connectionCodes.includes(error.code) || (error.message && error.message.includes('connect'));
	}

	private isTimeoutError(error: any): boolean {
		return error.code === 'ETIMEOUT' || (error.message && error.message.toLowerCase().includes('timeout'));
	}
}
