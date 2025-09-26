import {BaseService, GameType, InternalServerError, BadRequestError} from '../model';
import {GameTypeRepository} from './repository';
import {GameTypeNotFoundError, NoGameTypesFoundError} from './errors';

export class GameTypeService extends BaseService {

	constructor(protected readonly repository: GameTypeRepository) {
		super(repository);
	}

	async getGameTypes(): Promise<ReadonlyArray<GameType>> {
		try {
			const gameTypes = await this.repository.find();
			
			if (gameTypes.length === 0) {
				throw new NoGameTypesFoundError();
			}
			
			return gameTypes;
		} catch (error) {
			if (error instanceof NoGameTypesFoundError) {
				throw error;
			}
			
			throw new InternalServerError(`Failed to retrieve game types: ${error.message}`);
		}
	}

	async getGameTypeById(gameTypeId: number): Promise<GameType> {
		this.validateNumericId(gameTypeId, 'gameTypeId');
		
		try {
			const gameType = await this.repository.findById(gameTypeId);
			
			if (!gameType) {
				throw new GameTypeNotFoundError(gameTypeId);
			}
			
			return gameType;
		} catch (error) {
			if (error instanceof GameTypeNotFoundError) {
				throw error;
			}
			
			throw new InternalServerError(`Failed to retrieve game type: ${error.message}`);
		}
	}

	private validateNumericId(id: number, fieldName: string): void {
		if (!Number.isInteger(id) || id <= 0) {
			throw new BadRequestError(`${fieldName} must be a positive integer`);
		}
	}
}
