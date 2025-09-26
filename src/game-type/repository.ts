import {Knex} from 'knex';
import {BaseRepository, GameType, InternalServerError} from '../model';
import {GameTypeDatabaseError} from './errors';
import {logger} from '../middleware';

export class GameTypeRepository extends BaseRepository {

	constructor(knexClient: Knex) {
		super(knexClient, 'game_types');
	}

	async find(): Promise<ReadonlyArray<GameType>> {
		try {
			return await this.knexClient(this.tableName)
				.where('deletedAt', null)
				.not.returning(['deletedAt']);
		} catch (error) {
			throw this.handleDatabaseError(error, 'find');
		}
	}

	async findById(gameTypeId: number): Promise<GameType | null> {
		try {
			const result = await this.knexClient(this.tableName)
				.where('id', gameTypeId)
				.where('deletedAt', null)
				.not.returning(['deletedAt'])
				.first();
			
			return result || null;
		} catch (error) {
			throw this.handleDatabaseError(error, 'findById', {gameTypeId});
		}
	}

	private handleDatabaseError(error: any, operation: string, context?: any): Error {
		if (this.isConnectionError(error)) {
			return new InternalServerError(`Database connection failed during ${operation}`);
		}
		
		if (this.isTimeoutError(error)) {
			return new InternalServerError(`Database operation timed out during ${operation}`);
		}
		
		logger.error('Unexpected database error', {
			operation,
			error: error.message,
			stack: error.stack,
			context
		});
		
		return new GameTypeDatabaseError(operation, error);
	}

	private isConnectionError(error: any): boolean {
		return error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT';
	}

	private isTimeoutError(error: any): boolean {
		return error.code === 'ETIMEOUT' || error.message?.includes('timeout');
	}
}
